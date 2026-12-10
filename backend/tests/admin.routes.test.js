const { startServer, makeUser, cookieFor, json, chain } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const Review = require('../src/models/Review');
const Category = require('../src/models/Category');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());
test.afterEach(() => test.mock.restoreAll());

const oid = '64b7f0c2a1b2c3d4e5f60718';

async function login(role) {
  const user = await makeUser({ role });
  test.mock.method(User, 'findById', async () => user);
  return { user, cookie: cookieFor(user) };
}

test('every /admin route rejects anonymous (401) and non-admin (403)', async () => {
  const paths = ['/stats', '/users', '/services', '/reviews'];
  for (const p of paths) assert.strictEqual((await json(srv.baseUrl, `/api/v1/admin${p}`)).status, 401, p);
  for (const role of ['customer', 'provider']) {
    const { cookie } = await login(role);
    for (const p of paths) assert.strictEqual((await json(srv.baseUrl, `/api/v1/admin${p}`, { cookie })).status, 403, `${role} ${p}`);
    test.mock.restoreAll();
  }
});

test('GET /admin/stats aggregates counts and fills missing keys with 0', async () => {
  const { cookie } = await login('admin');
  test.mock.method(User, 'aggregate', async () => [{ _id: 'customer', count: 5 }, { _id: 'provider', count: 2 }]);
  test.mock.method(Request, 'aggregate', async () => [{ _id: 'pending', count: 3 }, { _id: 'completed', count: 1 }]);
  test.mock.method(Service, 'countDocuments', async (f) => (f.isActive ? 4 : 6));
  test.mock.method(Review, 'countDocuments', async () => 7);
  test.mock.method(Category, 'countDocuments', async () => 7);
  const r = await json(srv.baseUrl, '/api/v1/admin/stats', { cookie });
  assert.strictEqual(r.status, 200);
  const d = r.body.data;
  assert.deepStrictEqual(d.users, { customer: 5, provider: 2, admin: 0, total: 7 });
  assert.strictEqual(d.requests.pending, 3);
  assert.strictEqual(d.requests.cancelled, 0);
  assert.strictEqual(d.requests.total, 4);
  assert.deepStrictEqual(d.services, { total: 6, active: 4 });
});

test('GET /admin/users builds role/search/active filters', async () => {
  const { cookie } = await login('admin');
  const find = test.mock.method(User, 'find', () => chain([]));
  test.mock.method(User, 'countDocuments', async () => 0);
  const r = await json(srv.baseUrl, '/api/v1/admin/users?role=provider&isActive=false&q=a.b', { cookie });
  assert.strictEqual(r.status, 200);
  const f = find.mock.calls[0].arguments[0];
  assert.strictEqual(f.role, 'provider');
  assert.strictEqual(f.isActive, false);
  assert.strictEqual(f.$or[0].name.source, 'a\\.b');
});

test('PATCH /admin/users/:id/status: deactivating a provider hides their services', async () => {
  const { cookie } = await login('admin');
  const target = await makeUser({ role: 'provider' });
  target.save = async () => target;
  test.mock.restoreAll();
  const admin = await makeUser({ role: 'admin' });
  test.mock.method(User, 'findById', async (id) => (String(id) === oid ? target : admin));
  const upd = test.mock.method(Service, 'updateMany', async () => ({}));
  const r = await json(srv.baseUrl, `/api/v1/admin/users/${oid}/status`, { method: 'PATCH', body: { isActive: false }, cookie: cookieFor(admin) });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.data.user.isActive, false);
  assert.deepStrictEqual(upd.mock.calls[0].arguments[1], { isActive: false });
  void cookie;
});

test('PATCH /admin/users/:id/status refuses to deactivate an admin', async () => {
  const admin = await makeUser({ role: 'admin' });
  const otherAdmin = await makeUser({ role: 'admin', email: 'a2@example.com' });
  test.mock.method(User, 'findById', async (id) => (String(id) === oid ? otherAdmin : admin));
  const r = await json(srv.baseUrl, `/api/v1/admin/users/${oid}/status`, { method: 'PATCH', body: { isActive: false }, cookie: cookieFor(admin) });
  assert.strictEqual(r.status, 403);
});

test('PATCH /admin/users/:id/status validates body', async () => {
  const { cookie } = await login('admin');
  const r = await json(srv.baseUrl, `/api/v1/admin/users/${oid}/status`, { method: 'PATCH', body: { isActive: 'no' }, cookie });
  assert.strictEqual(r.status, 400);
});

test('DELETE /admin/reviews/:id deletes and recalculates the service rating', async () => {
  const { cookie } = await login('admin');
  const deleted = [];
  test.mock.method(Review, 'findById', async () => ({ service: oid, deleteOne: async () => deleted.push(1) }));
  test.mock.method(Review, 'aggregate', async () => []);
  const upd = test.mock.method(Service, 'updateOne', async () => ({}));
  const r = await json(srv.baseUrl, `/api/v1/admin/reviews/${oid}`, { method: 'DELETE', cookie });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(deleted.length, 1);
  assert.deepStrictEqual(upd.mock.calls[0].arguments[1], { avgRating: 0, reviewCount: 0 });
});

test('PATCH /admin/services/:id/status toggles isActive', async () => {
  const { cookie } = await login('admin');
  const svc = { isActive: true, save: async () => {} };
  test.mock.method(Service, 'findById', async () => svc);
  const r = await json(srv.baseUrl, `/api/v1/admin/services/${oid}/status`, { method: 'PATCH', body: { isActive: false }, cookie });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(svc.isActive, false);
});
