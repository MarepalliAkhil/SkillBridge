const rateLimit = require('express-rate-limit');
const { config } = require('../config/env');

// Strict limiter for credential endpoints (brute-force protection).
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.env === 'test',
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes.' },
});
