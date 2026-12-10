const User = require('../models/User');
const Service = require('../models/Service');
const Request = require('../models/Request');
const Review = require('../models/Review');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const { escapeRegex, paginate, pageMeta } = require('../utils/helpers');
const { recalcServiceRating } = require('../services/review.service');
const { ROLES } = require('../models/User');
const { STATUSES } = require('../utils/requestStatus');

// Turns [{ _id: 'pending', count: 3 }] into { pending: 3, ...zeros for missing keys }.
const toCounts = (rows, keys) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const row of rows) out[row._id] = row.count;
  return out;
};
const groupCount = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

exports.stats = async (req, res) => {
  const [usersByRole, requestsByStatus, servicesTotal, servicesActive, reviews, categories] = await Promise.all([
    User.aggregate(groupCount('role')),
    Request.aggregate(groupCount('status')),
    Service.countDocuments({}),
    Service.countDocuments({ isActive: true }),
    Review.countDocuments({}),
    Category.countDocuments({}),
  ]);
  const users = toCounts(usersByRole, ROLES);
  const requests = toCounts(requestsByStatus, STATUSES);
  res.json({
    success: true,
    data: {
      users: { ...users, total: Object.values(users).reduce((a, b) => a + b, 0) },
      services: { total: servicesTotal, active: servicesActive },
      requests: { ...requests, total: Object.values(requests).reduce((a, b) => a + b, 0) },
      reviews,
      categories,
    },
  });
};

exports.listUsers = async (req, res) => {
  const { q, role, isActive, page, limit } = req.validated.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const { skip } = paginate({ page, limit });
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { users }, pagination: pageMeta(page, limit, total) });
};

exports.setUserStatus = async (req, res) => {
  const user = await User.findById(req.validated.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Administrator accounts cannot be deactivated here', 403);

  user.isActive = req.validated.body.isActive;
  await user.save();
  // Deactivating a provider takes their listings off the marketplace.
  // (Reactivating the user does not automatically re-list services; the provider does that.)
  if (!user.isActive && user.role === 'provider') {
    await Service.updateMany({ provider: user._id }, { isActive: false });
  }
  res.json({ success: true, data: { user } });
};

exports.listServices = async (req, res) => {
  const { q, isActive, page, limit } = req.validated.query;
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive;
  if (q) filter.title = new RegExp(escapeRegex(q), 'i');
  const { skip } = paginate({ page, limit });
  const [services, total] = await Promise.all([
    Service.find(filter).populate('provider', 'name email').populate('category', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Service.countDocuments(filter),
  ]);
  res.json({ success: true, data: { services }, pagination: pageMeta(page, limit, total) });
};

exports.setServiceStatus = async (req, res) => {
  const service = await Service.findById(req.validated.params.id);
  if (!service) throw new AppError('Service not found', 404);
  service.isActive = req.validated.body.isActive;
  await service.save();
  res.json({ success: true, data: { service } });
};

exports.listReviews = async (req, res) => {
  const { page, limit } = req.validated.query;
  const { skip } = paginate({ page, limit });
  const [reviews, total] = await Promise.all([
    Review.find({}).populate('customer', 'name').populate('service', 'title').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments({}),
  ]);
  res.json({ success: true, data: { reviews }, pagination: pageMeta(page, limit, total) });
};

exports.deleteReview = async (req, res) => {
  const review = await Review.findById(req.validated.params.id);
  if (!review) throw new AppError('Review not found', 404);
  await review.deleteOne();
  await recalcServiceRating(review.service);
  res.json({ success: true, message: 'Review deleted' });
};
