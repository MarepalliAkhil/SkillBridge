const Request = require('../models/Request');
const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const { OPEN_STATUSES, allowedTransitions, canTransition } = require('../utils/requestStatus');
const { idOf, paginate, pageMeta } = require('../utils/helpers');

// Customer submits a request for a service.
exports.create = async (req, res) => {
  const { service: serviceId, message, preferredDate } = req.validated.body;

  const service = await Service.findById(serviceId);
  if (!service || !service.isActive) throw new AppError('Service not found or no longer available', 404);

  const duplicate = await Request.exists({
    service: service._id,
    customer: req.user._id,
    status: { $in: OPEN_STATUSES },
  });
  if (duplicate) throw new AppError('You already have an open request for this service', 409);

  let request;
  try {
    request = await Request.create({
      service: service._id,
      customer: req.user._id,
      provider: service.provider,
      serviceSnapshot: { title: service.title, price: service.price, priceUnit: service.priceUnit },
      message,
      preferredDate,
      statusHistory: [{ status: 'pending', changedBy: req.user._id }],
    });
  } catch (err) {
    // A simultaneous request won the race and hit the partial unique index.
    if (err.code === 11000) throw new AppError('You already have an open request for this service', 409);
    throw err;
  }
  res.status(201).json({ success: true, data: { request } });
};

// Shared by "my requests" (customer) and "incoming requests" (provider).
const listFor = (ownerField, populateField, populateSelect) => async (req, res) => {
  const { status, page, limit } = req.validated.query;
  const filter = { [ownerField]: req.user._id };
  if (status) filter.status = status;
  const { skip } = paginate({ page, limit });

  const [requests, total] = await Promise.all([
    Request.find(filter).populate(populateField, populateSelect).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Request.countDocuments(filter),
  ]);
  res.json({ success: true, data: { requests }, pagination: pageMeta(page, limit, total) });
};

exports.mine = listFor('customer', 'provider', 'name providerProfile.location');
exports.incoming = listFor('provider', 'customer', 'name email');

// Which side of the request is this user? (null = not a participant)
function sideOf(request, user) {
  if (idOf(request.customer) === String(user._id)) return 'customer';
  if (idOf(request.provider) === String(user._id)) return 'provider';
  return null;
}

exports.getOne = async (req, res) => {
  const request = await Request.findById(req.validated.params.id)
    .populate('provider', 'name providerProfile')
    .populate('customer', 'name email')
    .populate('service', 'title isActive');
  if (!request) throw new AppError('Request not found', 404);

  const side = sideOf(request, req.user);
  if (!side && req.user.role !== 'admin') throw new AppError('Request not found', 404);

  res.json({
    success: true,
    data: { request, allowedActions: side ? allowedTransitions(side, request.status) : [] },
  });
};

exports.updateStatus = async (req, res) => {
  const { status: nextStatus, note } = req.validated.body;
  const request = await Request.findById(req.validated.params.id);
  if (!request) throw new AppError('Request not found', 404);

  if (req.user.role === 'admin') throw new AppError('Administrators cannot change request status', 403);
  const side = sideOf(request, req.user);
  if (!side) throw new AppError('You are not a participant in this request', 403);

  if (!canTransition(side, request.status, nextStatus)) {
    throw new AppError(`A ${side} cannot change a request from "${request.status}" to "${nextStatus}"`, 409);
  }

  // Atomic compare-and-set: only applies if the status is still what we just read,
  // so two simultaneous updates cannot both succeed.
  const updated = await Request.findOneAndUpdate(
    { _id: request._id, status: request.status },
    {
      $set: { status: nextStatus },
      $push: { statusHistory: { status: nextStatus, changedBy: req.user._id, changedAt: new Date(), note } },
    },
    { new: true }
  );
  if (!updated) throw new AppError('This request was just updated. Please refresh and try again.', 409);

  res.json({ success: true, data: { request: updated, allowedActions: allowedTransitions(side, nextStatus) } });
};
