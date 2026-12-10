const AppError = require('../utils/AppError');
const User = require('../models/User');
const { COOKIE_NAME, verifyToken } = require('../utils/jwt');

async function loadUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return null;
  }
  const user = await User.findById(payload.sub);
  return user && user.isActive ? user : null;
}

// Requires a valid session; sets req.user.
exports.protect = async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new AppError('Authentication required. Please log in.', 401);
  req.user = user;
  next();
};

// Sets req.user when a valid session exists, but never rejects (public pages with extra info for owners).
exports.optionalAuth = async (req, res, next) => {
  req.user = (await loadUser(req)) || undefined;
  next();
};

// Role-based access control. Use after protect: restrictTo('provider', 'admin').
exports.restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required. Please log in.', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };
