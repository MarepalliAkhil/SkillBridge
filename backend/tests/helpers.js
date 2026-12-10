// Shared test helpers. Importing this file sets the test environment BEFORE the app loads.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-do-not-use-in-production';

const bcrypt = require('bcryptjs');
const app = require('../src/app');
const User = require('../src/models/User');
const { signToken, COOKIE_NAME } = require('../src/utils/jwt');

function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      resolve({
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

// Builds an in-memory User document (not saved; no database needed).
async function makeUser(overrides = {}) {
  return new User({
    name: 'Test User',
    email: 'test@example.com',
    passwordHash: await bcrypt.hash('Password1', 4),
    role: 'customer',
    ...overrides,
  });
}

const cookieFor = (user) => `${COOKIE_NAME}=${signToken(user._id)}`;

async function json(baseUrl, path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, body: data, headers: res.headers };
}

module.exports = { startServer, makeUser, cookieFor, json };

// Fake Mongoose query: supports chaining (.populate/.sort/...) and `await`.
function chain(result) {
  const c = { populateCalls: [] };
  c.populate = (...args) => (c.populateCalls.push(args), c);
  for (const m of ['sort', 'skip', 'limit', 'select', 'lean']) c[m] = () => c;
  c.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return c;
}
module.exports.chain = chain;
