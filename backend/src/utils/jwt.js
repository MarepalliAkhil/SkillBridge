const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

const COOKIE_NAME = 'token';

const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const verifyToken = (token) => jwt.verify(token, config.jwtSecret);

// httpOnly: JavaScript in the browser cannot read the token (XSS protection).
// sameSite 'lax': cookie is not sent on cross-site POSTs (CSRF protection). Because the
// frontend proxies /api, requests are same-origin so 'lax' is sufficient.
const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProduction,
  sameSite: 'lax',
  path: '/',
});

const setAuthCookie = (res, token) =>
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: config.cookieMaxAgeMs });

const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, signToken, verifyToken, setAuthCookie, clearAuthCookie };
