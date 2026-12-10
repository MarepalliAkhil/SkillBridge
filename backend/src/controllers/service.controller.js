const Service = require('../models/Service');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const { escapeRegex, idOf, paginate, pageMeta } = require('../utils/helpers');

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { avgRating: -1, reviewCount: -1 },
};

const populateService = (query) =>
  // Public pages must NOT expose the provider's phone number: only name, bio and location.
  query.populate('provider', 'name providerProfile.bio providerProfile.location').populate('category', 'name slug');

async function assertActiveCategory(categoryId) {
  const category = await Category.findById(categoryId);
  if (!category || !category.isActive) throw new AppError('Selected category does not exist', 400);
}

// Public marketplace listing: only active services, with search, filters, sorting and pagination.
exports.list = async (req, res) => {
  const { q, category, location, minPrice, maxPrice, sort, page, limit } = req.validated.query;

  const filter = { isActive: true };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (category) filter.category = category;
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const { skip } = paginate({ page, limit });
  const [services, total] = await Promise.all([
    populateService(Service.find(filter)).sort(SORTS[sort]).skip(skip).limit(limit),
    Service.countDocuments(filter),
  ]);

  res.json({ success: true, data: { services }, pagination: pageMeta(page, limit, total) });
};

// The logged-in provider's own services, including deactivated ones.
exports.mine = async (req, res) => {
  const services = await Service.find({ provider: req.user._id }).populate('category', 'name slug').sort({ createdAt: -1 });
  res.json({ success: true, data: { services } });
};

exports.getOne = async (req, res) => {
  const service = await populateService(Service.findById(req.validated.params.id));
  if (!service) throw new AppError('Service not found', 404);
  const isOwner = req.user && idOf(service.provider) === String(req.user._id);
  const isAdmin = req.user?.role === 'admin';
  // Deactivated services are invisible to everyone except their owner and admins.
  if (!service.isActive && !isOwner && !isAdmin) throw new AppError('Service not found', 404);
  res.json({ success: true, data: { service } });
};

exports.create = async (req, res) => {
  await assertActiveCategory(req.validated.body.category);
  // provider always comes from the session, never from the request body.
  const service = await Service.create({ ...req.validated.body, provider: req.user._id });
  res.status(201).json({ success: true, data: { service } });
};

exports.update = async (req, res) => {
  const service = await Service.findById(req.validated.params.id);
  if (!service) throw new AppError('Service not found', 404);
  if (idOf(service.provider) !== String(req.user._id)) {
    throw new AppError('You can only edit your own services', 403);
  }
  const updates = req.validated.body;
  if (updates.category && String(updates.category) !== idOf(service.category)) {
    await assertActiveCategory(updates.category);
  }
  service.set(updates);
  await service.save();
  res.json({ success: true, data: { service } });
};
