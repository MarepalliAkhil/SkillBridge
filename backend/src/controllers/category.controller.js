const Category = require('../models/Category');
const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const slugify = require('../utils/slugify');

exports.list = async (req, res) => {
  const includeInactive = req.validated.query.includeInactive === 'true' && req.user?.role === 'admin';
  const categories = await Category.find(includeInactive ? {} : { isActive: true }).sort('name');
  res.json({ success: true, data: { categories } });
};

exports.create = async (req, res) => {
  const { name, description } = req.validated.body;
  const category = await Category.create({ name, description, slug: slugify(name) });
  res.status(201).json({ success: true, data: { category } });
};

exports.update = async (req, res) => {
  const category = await Category.findById(req.validated.params.id);
  if (!category) throw new AppError('Category not found', 404);
  const { name, description, isActive } = req.validated.body;
  if (name !== undefined) {
    category.name = name;
    category.slug = slugify(name);
  }
  if (description !== undefined) category.description = description;
  if (isActive !== undefined) category.isActive = isActive;
  await category.save();
  res.json({ success: true, data: { category } });
};

exports.remove = async (req, res) => {
  const { id } = req.validated.params;
  const category = await Category.findById(id);
  if (!category) throw new AppError('Category not found', 404);
  if (await Service.exists({ category: id })) {
    throw new AppError('This category has services. Deactivate it instead of deleting.', 409);
  }
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
};
