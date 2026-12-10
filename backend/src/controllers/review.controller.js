const Review = require('../models/Review');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const { recalcServiceRating } = require('../services/review.service');
const { idOf, paginate, pageMeta } = require('../utils/helpers');

// POST /requests/:id/review - only the customer of a COMPLETED request, once.
exports.create = async (req, res) => {
  const request = await Request.findById(req.validated.params.id);
  if (!request || idOf(request.customer) !== String(req.user._id)) throw new AppError('Request not found', 404);
  if (request.status !== 'completed') throw new AppError('You can only review a completed request', 409);
  if (request.reviewed) throw new AppError('You have already reviewed this request', 409);

  const { rating, comment } = req.validated.body;
  let review;
  try {
    review = await Review.create({
      request: request._id,
      service: request.service,
      customer: request.customer,
      provider: request.provider,
      rating,
      comment,
    });
  } catch (err) {
    // The unique index on `request` catches two simultaneous submissions.
    if (err.code === 11000) throw new AppError('You have already reviewed this request', 409);
    throw err;
  }

  await Request.updateOne({ _id: request._id }, { reviewed: true });
  const stats = await recalcServiceRating(request.service);
  res.status(201).json({ success: true, data: { review, service: stats } });
};

// GET /services/:id/reviews - public.
exports.listForService = async (req, res) => {
  const { page, limit } = req.validated.query;
  const filter = { service: req.validated.params.id };
  const { skip } = paginate({ page, limit });
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('customer', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  res.json({ success: true, data: { reviews }, pagination: pageMeta(page, limit, total) });
};
