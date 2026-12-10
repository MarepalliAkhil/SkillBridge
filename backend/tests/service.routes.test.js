// HTTP tests for categories + services with Mongoose models stubbed (no database).
const { startServer, makeUser, cookieFor, json, chain } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Category = require('../src/models/Category');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());
test.afterEach(() => test.mock.restoreAll());

const catId = '64b7f0c2a1b2c3d4e5f60718';
const body = { category: catId, title: 'Landing page design', description: 'I will build a responsive landing page.', price: 150, location: 'Remote' };

async function login(role, extra = {}) {
  const user = await makeUser({ role, ...extra });
  test.mock.method(User, 'findById', async () => user);
  return { user, cookie: cookieFor(user) };
}

test('GET /categories returns active categories only', async () => {
  const find = test.mock.method(Category, 'find', () => chain([{ name: 'Photography' }]));
  const r = await json(srv.baseUrl, '/api/v1/categories');
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(find.mock.calls[0].arguments[0], { isActive: true });
  assert.strictEqual(r.body.data.categories.length, 1);
});

test('POST /categories is admin only', async () => {
  const { cookie } = await login('customer');
  const r = await json(srv.baseUrl, '/api/v1/categories', { method: 'POST', body: { name: 'Voice Over' }, cookie });
  assert.strictEqual(r.status, 403);
  const anon = await json(srv.baseUrl, '/api/v1/categories', { method: 'POST', body: { name: 'Voice Over' } });
  assert.strictEqual(anon.status, 401);
});

test('POST /categories (admin) creates with a generated slug', async () => {
  const { cookie } = await login('admin');
  const create = test.mock.method(Category, 'create', async (d) => d);
  const r = await json(srv.baseUrl, '/api/v1/categories', { method: 'POST', body: { name: 'Voice Over' }, cookie });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(create.mock.calls[0].arguments[0].slug, 'voice-over');
});

test('DELETE /categories/:id refuses when services use it (409)', async () => {
  const { cookie } = await login('admin');
  test.mock.method(Category, 'findById', async () => ({ deleteOne: async () => {} }));
  test.mock.method(Service, 'exists', async () => ({ _id: 'x' }));
  const r = await json(srv.baseUrl, `/api/v1/categories/${catId}`, { method: 'DELETE', cookie });
  assert.strictEqual(r.status, 409);
});

test('GET /services builds the expected filter, sort and pagination', async () => {
  const find = test.mock.method(Service, 'find', () => chain([{ title: 'A' }]));
  test.mock.method(Service, 'countDocuments', async () => 25);
  const r = await json(srv.baseUrl, `/api/v1/services?q=logo.design&category=${catId}&minPrice=10&maxPrice=200&page=2&limit=10`);
  assert.strictEqual(r.status, 200);
  const filter = find.mock.calls[0].arguments[0];
  assert.strictEqual(filter.isActive, true);
  assert.strictEqual(String(filter.category), catId);
  assert.deepStrictEqual(filter.price, { $gte: 10, $lte: 200 });
  // regex special char "." in the query must be escaped
  assert.strictEqual(filter.$or[0].title.source, 'logo\\.design');
  assert.deepStrictEqual(r.body.pagination, { page: 2, limit: 10, total: 25, pages: 3 });
});

test('GET /services rejects invalid query params with 400', async () => {
  const r = await json(srv.baseUrl, '/api/v1/services?limit=9999');
  assert.strictEqual(r.status, 400);
});

test('POST /services: customers get 403, anonymous get 401', async () => {
  const { cookie } = await login('customer');
  const r = await json(srv.baseUrl, '/api/v1/services', { method: 'POST', body, cookie });
  assert.strictEqual(r.status, 403);
  const anon = await json(srv.baseUrl, '/api/v1/services', { method: 'POST', body });
  assert.strictEqual(anon.status, 401);
});

test('POST /services (provider) takes provider from the session, not the body', async () => {
  const { user, cookie } = await login('provider');
  test.mock.method(Category, 'findById', async () => ({ isActive: true }));
  const create = test.mock.method(Service, 'create', async (d) => new Service(d));
  const r = await json(srv.baseUrl, '/api/v1/services', { method: 'POST', body: { ...body, provider: '64b7f0c2a1b2c3d4e5f6aaaa' }, cookie });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(String(create.mock.calls[0].arguments[0].provider), String(user._id));
});

test('POST /services rejects an unknown/inactive category with 400', async () => {
  const { cookie } = await login('provider');
  test.mock.method(Category, 'findById', async () => null);
  const r = await json(srv.baseUrl, '/api/v1/services', { method: 'POST', body, cookie });
  assert.strictEqual(r.status, 400);
});

test('PATCH /services/:id: another provider gets 403; owner gets 200', async () => {
  const { user, cookie } = await login('provider');
  const other = new Service({ ...body, provider: '64b7f0c2a1b2c3d4e5f6bbbb' });
  test.mock.method(Service, 'findById', async () => other);
  const denied = await json(srv.baseUrl, `/api/v1/services/${catId}`, { method: 'PATCH', body: { price: 5 }, cookie });
  assert.strictEqual(denied.status, 403);

  const mine = new Service({ ...body, provider: user._id });
  mine.save = async () => mine;
  test.mock.restoreAll();
  test.mock.method(User, 'findById', async () => user);
  test.mock.method(Service, 'findById', async () => mine);
  const ok = await json(srv.baseUrl, `/api/v1/services/${catId}`, { method: 'PATCH', body: { price: 5 }, cookie });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.body.data.service.price, 5);
});

test('GET /services/:id hides deactivated services from the public but not the owner', async () => {
  const owner = await makeUser({ role: 'provider' });
  const inactive = new Service({ ...body, provider: owner._id, isActive: false });
  test.mock.method(Service, 'findById', () => chain(inactive));
  const anon = await json(srv.baseUrl, `/api/v1/services/${catId}`);
  assert.strictEqual(anon.status, 404);

  test.mock.method(User, 'findById', async () => owner);
  const asOwner = await json(srv.baseUrl, `/api/v1/services/${catId}`, { cookie: cookieFor(owner) });
  assert.strictEqual(asOwner.status, 200);
});

test('GET /services/:id with a malformed id returns 400', async () => {
  const r = await json(srv.baseUrl, '/api/v1/services/not-an-id');
  assert.strictEqual(r.status, 400);
});

test('GET /services/mine is provider-only', async () => {
  const { cookie } = await login('customer');
  const r = await json(srv.baseUrl, '/api/v1/services/mine', { cookie });
  assert.strictEqual(r.status, 403);
});

test('public service endpoints never populate the provider phone number', async () => {
  const q = chain([]);
  test.mock.method(Service, 'find', () => q);
  test.mock.method(Service, 'countDocuments', async () => 0);
  await json(srv.baseUrl, '/api/v1/services');
  const providerSelect = q.populateCalls.find(([path]) => path === 'provider')[1];
  assert.ok(!/providerProfile(\s|$)/.test(providerSelect), providerSelect); // not the whole sub-document
  assert.ok(!providerSelect.includes('phone'));
  assert.ok(providerSelect.includes('providerProfile.bio'));
});
