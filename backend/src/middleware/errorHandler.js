const { config } = require('../config/env');

// Single place where every error becomes a JSON response with the shape:
// { success: false, message, details? , stack? (dev only) }
// Express 5 forwards errors from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details;

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }
  // Mongoose: schema validation failure
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }
  // Mongoose: bad ObjectId, e.g. /services/not-an-id
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }
  // MongoDB: unique index violation (e.g. duplicate email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with that ${field} already exists`;
  }

  // Never leak internals for unexpected (non-operational) errors in production.
  const isUnexpected = statusCode >= 500 && !err.isOperational;
  if (isUnexpected) {
    console.error(err);
    if (config.isProduction) message = 'Internal Server Error';
  }

  const body = { success: false, message };
  if (details) body.details = details;
  if (!config.isProduction && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
};
