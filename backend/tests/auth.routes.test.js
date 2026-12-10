// HTTP-level tests of the auth routes with the User model stubbed (no database needed).
const { startServer, makeUser, cookieFor, json } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');
const { restrictTo } = require('../src/middleware/auth');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());
test.afterEach(() => test.mock.restoreAll());

const validRegister = { name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rdX', role: 'provider' };

test('POST /auth/register creates a user, sets httpOnly cookie, hides passwordHash', async () => {
  test.mock.method(User, 'findOne', async () => null);
  test.mock.method(User, 'create', async (data) => new User(data));
  const r = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: validRegister });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.body.data.user.role, 'provider');
  assert.strictEqual('passwordHash' in r.body.data.user, false);
  const cookie = r.headers.getSetCookie().join(';');
  assert.match(cookie, /token=/);
  assert.match(cookie, /HttpOnly/i);
});

test('POST /auth/register rejects role admin with 400', async () => {
  const r = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: { ...validRegister, role: 'admin' } });
  assert.strictEqual(r.status, 400);
  assert.ok(Array.isArray(r.body.details));
});

test('POST /auth/register returns 409 for an existing email', async () => {
  test.mock.method(User, 'findOne', async () => makeUser());
  const r = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: validRegister });
  assert.strictEqual(r.status, 409);
});

test('POST /auth/login succeeds with the correct password', async () => {
  const user = await makeUser();
  test.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const r = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'Password1' } });
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.getSetCookie().join(';'), /token=/);
});

test('POST /auth/login gives the same 401 for wrong password and unknown email', async () => {
  const user = await makeUser();
  test.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const wrong = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'WrongPass9' } });
  test.mock.restoreAll();
  test.mock.method(User, 'findOne', () => ({ select: async () => null }));
  const unknown = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: 'who@example.com', password: 'Password1' } });
  assert.strictEqual(wrong.status, 401);
  assert.strictEqual(unknown.status, 401);
  assert.strictEqual(wrong.body.message, unknown.body.message);
});

test('POST /auth/login blocks deactivated accounts with 403', async () => {
  const user = await makeUser({ isActive: false });
  test.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const r = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: 'test@example.com', password: 'Password1' } });
  assert.strictEqual(r.status, 403);
});

test('GET /auth/me requires a session', async () => {
  const r = await json(srv.baseUrl, '/api/v1/auth/me');
  assert.strictEqual(r.status, 401);
});

test('GET /auth/me rejects a tampered token', async () => {
  const r = await json(srv.baseUrl, '/api/v1/auth/me', { cookie: 'token=not.a.jwt' });
  assert.strictEqual(r.status, 401);
});

test('GET /auth/me returns the user for a valid session', async () => {
  const user = await makeUser();
  test.mock.method(User, 'findById', async () => user);
  const r = await json(srv.baseUrl, '/api/v1/auth/me', { cookie: cookieFor(user) });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.data.user.email, 'test@example.com');
});

test('GET /auth/me rejects a session for a deactivated user', async () => {
  const user = await makeUser({ isActive: false });
  test.mock.method(User, 'findById', async () => user);
  const r = await json(srv.baseUrl, '/api/v1/auth/me', { cookie: cookieFor(user) });
  assert.strictEqual(r.status, 401);
});

test('POST /auth/logout clears the cookie', async () => {
  const r = await json(srv.baseUrl, '/api/v1/auth/logout', { method: 'POST' });
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.getSetCookie().join(';'), /token=;/);
});

test('restrictTo: allows listed roles, 403 otherwise, 401 without user', async () => {
  const run = (user) => {
    let err;
    restrictTo('admin', 'provider')({ user }, {}, (e) => (err = e));
    return err;
  };
  assert.strictEqual(run({ role: 'admin' }), undefined);
  assert.strictEqual(run({ role: 'provider' }), undefined);
  assert.strictEqual(run({ role: 'customer' }).statusCode, 403);
  assert.strictEqual(run(undefined).statusCode, 401);
});
