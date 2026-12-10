const mongoose = require('mongoose');

const PRICE_UNITS = ['fixed', 'hour', 'project'];

const serviceSchema = new mongoose.Schema(
  {
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 10, maxlength: 2000 },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    priceUnit: { type: String, enum: PRICE_UNITS, default: 'fixed' },
    location: { type: String, required: [true, 'Location is required'], trim: true, minlength: 2, maxlength: 100 },
    imageUrl: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true },
    // Maintained by the review module whenever a review is added or removed.
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

serviceSchema.index({ category: 1, isActive: 1 });
serviceSchema.index({ isActive: 1, createdAt: -1 });

module.exports = mongoose.model('Service', serviceSchema);
module.exports.PRICE_UNITS = PRICE_UNITS;
