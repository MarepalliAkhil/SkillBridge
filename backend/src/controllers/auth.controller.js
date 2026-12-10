const authService = require('../services/auth.service');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');

exports.register = async (req, res) => {
  const user = await authService.register(req.validated.body);
  setAuthCookie(res, signToken(user._id));
  res.status(201).json({ success: true, data: { user } });
};

exports.login = async (req, res) => {
  const user = await authService.login(req.validated.body);
  setAuthCookie(res, signToken(user._id));
  res.json({ success: true, data: { user } });
};

exports.logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out' });
};

exports.me = (req, res) => {
  res.json({ success: true, data: { user: req.user } });
};

exports.updateMe = async (req, res) => {
  const { name, providerProfile } = req.validated.body;
  const user = req.user;
  if (name) user.name = name;
  if (providerProfile && user.role === 'provider') {
    for (const [key, value] of Object.entries(providerProfile)) user.set(`providerProfile.${key}`, value);
  }
  await user.save();
  res.json({ success: true, data: { user } });
};
