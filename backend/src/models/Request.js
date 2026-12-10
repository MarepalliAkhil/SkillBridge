const mongoose = require('mongoose');
const { STATUSES, OPEN_STATUSES } = require('../utils/requestStatus');

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Copy of the service details at request time, so history stays correct if the listing is edited later.
    serviceSnapshot: {
      title: { type: String, required: true },
      price: { type: Number, required: true },
      priceUnit: { type: String, required: true },
    },
    message: { type: String, required: [true, 'Message is required'], trim: true, minlength: 10, maxlength: 1000 },
    preferredDate: { type: Date },
    status: { type: String, enum: STATUSES, default: 'pending' },
    statusHistory: { type: [historySchema], default: [] },
    // Set to true once the customer has reviewed this (completed) request.
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

requestSchema.index({ customer: 1, createdAt: -1 });
requestSchema.index({ provider: 1, status: 1, createdAt: -1 });
requestSchema.index({ service: 1, customer: 1, status: 1 });
requestSchema.index(
  { service: 1, customer: 1 },
  { unique: true, partialFilterExpression: { status: { $in: OPEN_STATUSES } } }
);

module.exports = mongoose.model('Request', requestSchema);
