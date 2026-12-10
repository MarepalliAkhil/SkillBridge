const { startServer, makeUser, cookieFor, json, chain } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const v = require('../src/validators/request.validators');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());
test.afterEach(() => test.mock.restoreAll());

const sid = '64b7f0c2a1b2c3d4e5f60718';
const rid = '64b7f0c2a1b2c3d4e5f60999';

async function login(role) {
  const user = await makeUser({ role });
  test.mock.method(User, 'findById', async () => user);
  return { user, cookie: cookieFor(user) };
}
const makeRequest = (customer, provider, status = 'pending') =>
  new Request({
    service: sid, customer, provider, status, message: 'Need a landing page built soon',
    serviceSnapshot: { title: 'T', price: 10, priceUnit: 'fixed' },
  });

test('validator: preferredDate rejects the past, accepts future and empty', () => {
  const body = { service: sid, message: 'Need a landing page please' };
  assert.ok(!v.create.body.safeParse({ ...body, preferredDate: '2000-01-01' }).success);
  assert.ok(v.create.body.safeParse({ ...body, preferredDate: '2999-01-01' }).success);
  assert.ok(v.create.body.safeParse({ ...body, preferredDate: '' }).success);
  assert.ok(v.create.body.safeParse(body).success);
});

test('POST /requests (customer) creates a pending request with snapshot and history', async () => {
  const { user, cookie } = await login('customer');
  const providerId = '64b7f0c2a1b2c3d4e5f6bbbb';
  test.mock.method(Service, 'findById', async () => ({ _id: sid, isActive: true, provider: providerId, title: 'Logo', price: 50, priceUnit: 'fixed' }));
  test.mock.method(Request, 'exists', async () => null);
  const create = test.mock.method(Request, 'create', async (d) => new Request(d));
  const r = await json(srv.baseUrl, '/api/v1/requests', { method: 'POST', body: { service: sid, message: 'I need a logo for my cafe' }, cookie });
  assert.strictEqual(r.status, 201);
  const arg = create.mock.calls[0].arguments[0];
  assert.strictEqual(String(arg.customer), String(user._id));
  assert.strictEqual(String(arg.provider), providerId);
  assert.strictEqual(arg.serviceSnapshot.title, 'Logo');
  assert.strictEqual(arg.statusHistory[0].status, 'pending');
});

test('POST /requests: providers 403; inactive service 404; duplicate open request 409', async () => {
  let { cookie } = await login('provider');
  const body = { service: sid, message: 'I need a logo for my cafe' };
  assert.strictEqual((await json(srv.baseUrl, '/api/v1/requests', { method: 'POST', body, cookie })).status, 403);
  test.mock.restoreAll();

  ({ cookie } = await login('customer'));
  test.mock.method(Service, 'findById', async () => ({ _id: sid, isActive: false }));
  assert.strictEqual((await json(srv.baseUrl, '/api/v1/requests', { method: 'POST', body, cookie })).status, 404);
  test.mock.restoreAll();

  ({ cookie } = await login('customer'));
  test.mock.method(Service, 'findById', async () => ({ _id: sid, isActive: true, provider: 'p', title: 't', price: 1, priceUnit: 'fixed' }));
  test.mock.method(Request, 'exists', async () => ({ _id: 'x' }));
  assert.strictEqual((await json(srv.baseUrl, '/api/v1/requests', { method: 'POST', body, cookie })).status, 409);
});

test('POST /requests: duplicate-key race on create returns the same 409 as the pre-check', async () => {
  const { cookie } = await login('customer');
  test.mock.method(Service, 'findById', async () => ({ _id: sid, isActive: true, provider: 'p', title: 't', price: 1, priceUnit: 'fixed' }));
  test.mock.method(Request, 'exists', async () => null);
  test.mock.method(Request, 'create', async () => { throw Object.assign(new Error('E11000 duplicate key error'), { code: 11000 }); });
  const r = await json(srv.baseUrl, '/api/v1/requests', { method: 'POST', body: { service: sid, message: 'I need a logo for my cafe' }, cookie });
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.body.success, false);
  assert.strictEqual(r.body.message, 'You already have an open request for this service');
});

test('GET /requests/mine only queries the logged-in customer; /incoming the provider', async () => {
  const c = await login('customer');
  const find = test.mock.method(Request, 'find', () => chain([]));
  test.mock.method(Request, 'countDocuments', async () => 0);
  const r = await json(srv.baseUrl, '/api/v1/requests/mine?status=pending', { cookie: c.cookie });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(String(find.mock.calls[0].arguments[0].customer), String(c.user._id));
  assert.strictEqual(find.mock.calls[0].arguments[0].status, 'pending');
  assert.strictEqual((await json(srv.baseUrl, '/api/v1/requests/incoming', { cookie: c.cookie })).status, 403);
});

test('PATCH status: provider accepts a pending request using an atomic conditional update', async () => {
  const { user, cookie } = await login('provider');
  const doc = makeRequest('64b7f0c2a1b2c3d4e5f6aaaa', user._id);
  test.mock.method(Request, 'findById', async () => doc);
  const upd = test.mock.method(Request, 'findOneAndUpdate', async () => makeRequest(doc.customer, user._id, 'accepted'));
  const r = await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'accepted' }, cookie });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.data.request.status, 'accepted');
  assert.deepStrictEqual(r.body.data.allowedActions, ['in_progress']);
  const [filter, update] = upd.mock.calls[0].arguments;
  assert.strictEqual(filter.status, 'pending'); // compare-and-set guard
  assert.strictEqual(update.$set.status, 'accepted');
  assert.strictEqual(update.$push.statusHistory.status, 'accepted');
});

test('PATCH status: customer can cancel but cannot accept (409)', async () => {
  const { user, cookie } = await login('customer');
  const doc = makeRequest(user._id, '64b7f0c2a1b2c3d4e5f6bbbb');
  test.mock.method(Request, 'findById', async () => doc);
  test.mock.method(Request, 'findOneAndUpdate', async () => makeRequest(user._id, doc.provider, 'cancelled'));
  const bad = await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'accepted' }, cookie });
  assert.strictEqual(bad.status, 409);
  const ok = await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'cancelled' }, cookie });
  assert.strictEqual(ok.status, 200);
});

test('PATCH status: a provider who does not own the request gets 403; admin gets 403', async () => {
  let { cookie } = await login('provider');
  test.mock.method(Request, 'findById', async () => makeRequest('64b7f0c2a1b2c3d4e5f6aaaa', '64b7f0c2a1b2c3d4e5f6bbbb'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'accepted' }, cookie })).status, 403);
  test.mock.restoreAll();
  ({ cookie } = await login('admin'));
  test.mock.method(Request, 'findById', async () => makeRequest('a', 'b'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'accepted' }, cookie })).status, 403);
});

test('PATCH status: terminal status cannot change; lost race returns 409', async () => {
  const { user, cookie } = await login('provider');
  test.mock.method(Request, 'findById', async () => makeRequest('64b7f0c2a1b2c3d4e5f6aaaa', user._id, 'completed'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'in_progress' }, cookie })).status, 409);
  test.mock.restoreAll();

  const p = await login('provider');
  test.mock.method(Request, 'findById', async () => makeRequest('64b7f0c2a1b2c3d4e5f6aaaa', p.user._id));
  test.mock.method(Request, 'findOneAndUpdate', async () => null); // someone else changed it first
  const r = await json(srv.baseUrl, `/api/v1/requests/${rid}/status`, { method: 'PATCH', body: { status: 'accepted' }, cookie: p.cookie });
  assert.strictEqual(r.status, 409);
});

test('GET /requests/:id: non-participant gets 404, participant gets allowedActions', async () => {
  const other = await login('customer');
  const doc = makeRequest('64b7f0c2a1b2c3d4e5f6aaaa', '64b7f0c2a1b2c3d4e5f6bbbb');
  test.mock.method(Request, 'findById', () => chain(doc));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}`, { cookie: other.cookie })).status, 404);
  test.mock.restoreAll();

  const mine = await login('customer');
  test.mock.method(Request, 'findById', () => chain(makeRequest(mine.user._id, '64b7f0c2a1b2c3d4e5f6bbbb')));
  const r = await json(srv.baseUrl, `/api/v1/requests/${rid}`, { cookie: mine.cookie });
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.body.data.allowedActions, ['cancelled']);
});
