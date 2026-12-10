// END-TO-END test against a REAL MongoDB. It is skipped unless TEST_MONGODB_URI is set, so
// `npm test` stays fast and database-free by default.
//
//   PowerShell:  $env:TEST_MONGODB_URI="mongodb+srv://..."; npm test
//
// Safety: it uses its own random-suffixed emails/names and deletes ONLY the documents it created.
// It never drops collections. Use a dev/test database anyway - never production.
const { startServer, json } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const Review = require('../src/models/Review');

const URI = process.env.TEST_MONGODB_URI;

describe('full marketplace flow (real MongoDB)', { skip: !URI && 'set TEST_MONGODB_URI to run' }, () => {
  const run = Math.random().toString(36).slice(2, 8);
  const email = (who) => `${who}.${run}@skillbridge-test.example`;
  const password = 'Passw0rdX1';
  let srv;
  const cookies = {};
  const ids = {};

  const cookieFrom = (res) => res.headers.getSetCookie()[0].split(';')[0];
  const call = (who, path, opts = {}) => json(srv.baseUrl, `/api/v1${path}`, { ...opts, cookie: cookies[who] });

  before(async () => {
    await mongoose.connect(URI, { serverSelectionTimeoutMS: 15000 });
    // Make sure unique indexes exist before relying on them (duplicate-key behaviour).
    await Promise.all([User, Category, Service, Request, Review].map((m) => m.init()));
    srv = await startServer();
  });

  after(async () => {
    if (srv) await srv.close();
    // Remove only what this run created.
    const users = await User.find({ email: new RegExp(`\\.${run}@skillbridge-test\\.example$`) });
    const userIds = users.map((u) => u._id);
    await Review.deleteMany({ customer: { $in: userIds } });
    await Request.deleteMany({ customer: { $in: userIds } });
    await Service.deleteMany({ provider: { $in: userIds } });
    await Category.deleteMany({ name: `Test Category ${run}` });
    await User.deleteMany({ _id: { $in: userIds } });
    await mongoose.disconnect();
  });

  it('registers customer and provider; admin cannot self-register', async () => {
    const c = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: { name: 'Cust Omer', email: email('cust'), password, role: 'customer' } });
    assert.strictEqual(c.status, 201, JSON.stringify(c.body));
    cookies.customer = cookieFrom(c);
    ids.customer = c.body.data.user._id;

    const p = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: { name: 'Pro Vider', email: email('prov'), password, role: 'provider' } });
    assert.strictEqual(p.status, 201);
    cookies.provider = cookieFrom(p);
    ids.provider = p.body.data.user._id;

    const a = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: { name: 'Eve Il', email: email('evil'), password, role: 'admin' } });
    assert.strictEqual(a.status, 400);

    const dup = await json(srv.baseUrl, '/api/v1/auth/register', { method: 'POST', body: { name: 'Cust Omer', email: email('cust'), password, role: 'customer' } });
    assert.strictEqual(dup.status, 409, 'duplicate email should be 409');
  });

  it('admin (seeded directly) logs in and creates a category', async () => {
    await User.create({ name: 'Ad Min', email: email('admin'), passwordHash: await bcrypt.hash(password, 4), role: 'admin' });
    const login = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: email('admin'), password } });
    assert.strictEqual(login.status, 200, JSON.stringify(login.body));
    cookies.admin = cookieFrom(login);

    const cat = await call('admin', '/categories', { method: 'POST', body: { name: `Test Category ${run}` } });
    assert.strictEqual(cat.status, 201, JSON.stringify(cat.body));
    ids.category = cat.body.data.category._id;
    const dupCat = await call('admin', '/categories', { method: 'POST', body: { name: `Test Category ${run}` } });
    assert.strictEqual(dupCat.status, 409, 'duplicate category name should be 409');
  });

  it('provider creates a service that appears in search; customer cannot create one', async () => {
    const body = { category: ids.category, title: `Logo design ${run}`, description: 'Professional logo design with revisions.', price: 5000, priceUnit: 'project', location: 'Remote' };
    const denied = await call('customer', '/services', { method: 'POST', body });
    assert.strictEqual(denied.status, 403);

    const created = await call('provider', '/services', { method: 'POST', body });
    assert.strictEqual(created.status, 201, JSON.stringify(created.body));
    ids.service = created.body.data.service._id;

    const search = await json(srv.baseUrl, `/api/v1/services?q=${encodeURIComponent(`Logo design ${run}`)}&category=${ids.category}`);
    assert.strictEqual(search.status, 200);
    assert.strictEqual(search.body.data.services.length, 1, 'search should find the new service');
    assert.strictEqual(search.body.data.services[0].provider.phone, undefined, 'phone must not be public');
  });

  it('customer requests; duplicate is blocked; provider drives the lifecycle', async () => {
    const make = await call('customer', '/requests', { method: 'POST', body: { service: ids.service, message: 'I need a logo for my new cafe.' } });
    assert.strictEqual(make.status, 201, JSON.stringify(make.body));
    ids.request = make.body.data.request._id;

    const dup = await call('customer', '/requests', { method: 'POST', body: { service: ids.service, message: 'Same service again please.' } });
    assert.strictEqual(dup.status, 409, 'second open request should be 409');

    const bad = await call('customer', `/requests/${ids.request}/status`, { method: 'PATCH', body: { status: 'accepted' } });
    assert.strictEqual(bad.status, 409, 'customer must not accept');
    const skip = await call('provider', `/requests/${ids.request}/status`, { method: 'PATCH', body: { status: 'completed' } });
    assert.strictEqual(skip.status, 409, 'cannot skip steps');

    for (const status of ['accepted', 'in_progress', 'completed']) {
      const r = await call('provider', `/requests/${ids.request}/status`, { method: 'PATCH', body: { status } });
      assert.strictEqual(r.status, 200, `-> ${status}: ${JSON.stringify(r.body)}`);
      assert.strictEqual(r.body.data.request.status, status);
    }
    const after = await call('provider', `/requests/${ids.request}`);
    assert.strictEqual(after.body.data.request.statusHistory.length, 4);
  });

  it('customer reviews once; rating is aggregated; admin deletion resets it', async () => {
    const rev = await call('customer', `/requests/${ids.request}/review`, { method: 'POST', body: { rating: 5, comment: 'Great work' } });
    assert.strictEqual(rev.status, 201, JSON.stringify(rev.body));
    ids.review = rev.body.data.review._id;

    const again = await call('customer', `/requests/${ids.request}/review`, { method: 'POST', body: { rating: 1 } });
    assert.strictEqual(again.status, 409, 'second review should be 409');

    const svc = await json(srv.baseUrl, `/api/v1/services/${ids.service}`);
    assert.strictEqual(svc.body.data.service.avgRating, 5);
    assert.strictEqual(svc.body.data.service.reviewCount, 1);

    const stats = await call('admin', '/admin/stats');
    assert.strictEqual(stats.status, 200);
    assert.ok(stats.body.data.requests.completed >= 1);

    const del = await call('admin', `/admin/reviews/${ids.review}`, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
    const svc2 = await json(srv.baseUrl, `/api/v1/services/${ids.service}`);
    assert.strictEqual(svc2.body.data.service.reviewCount, 0);
  });

  it('deactivating a provider hides their service and blocks login', async () => {
    const off = await call('admin', `/admin/users/${ids.provider}/status`, { method: 'PATCH', body: { isActive: false } });
    assert.strictEqual(off.status, 200);
    const search = await json(srv.baseUrl, `/api/v1/services?category=${ids.category}`);
    assert.strictEqual(search.body.data.services.length, 0, 'service should be hidden');
    const login = await json(srv.baseUrl, '/api/v1/auth/login', { method: 'POST', body: { email: email('prov'), password } });
    assert.strictEqual(login.status, 403);
    const stillIn = await call('provider', '/auth/me');
    assert.strictEqual(stillIn.status, 401, 'existing session must stop working');
  });
});
