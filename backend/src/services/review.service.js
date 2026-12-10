const mongoose = require('mongoose');
const Review = require('../models/Review');
const Service = require('../models/Service');

// Recomputes a service's avgRating / reviewCount from its reviews.
// Called after a review is added or removed, so listing pages never need to aggregate.
async function recalcServiceRating(serviceId) {
  const id = new mongoose.Types.ObjectId(String(serviceId));
  const [agg] = await Review.aggregate([
    { $match: { service: id } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avgRating = agg ? Math.round(agg.avg * 10) / 10 : 0;
  const reviewCount = agg ? agg.count : 0;
  await Service.updateOne({ _id: id }, { avgRating, reviewCount });
  return { avgRating, reviewCount };
}

module.exports = { recalcServiceRating };
