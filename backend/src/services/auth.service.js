const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;
// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

async function register({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) throw new AppError('An account with this email already exists', 409);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  return User.create({ name, email, passwordHash, role });
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  // Same message for "no such user" and "wrong password".
  if (!user || !passwordOk) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated', 403);
  return user;
}

module.exports = { register, login, SALT_ROUNDS };
