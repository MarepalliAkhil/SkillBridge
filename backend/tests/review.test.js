const { startServer, makeUser, cookieFor, json, chain } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const Review = require('../src/models/Review');
const v = require('../src/validators/review.validators');
const { recalcServiceRating } = require('../src/services/review.service');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());
test.afterEach(() => test.mock.restoreAll());

const sid = '64b7f0c2a1b2c3d4e5f60718';
const rid = '64b7f0c2a1b2c3d4e5f60999';
const providerId = '64b7f0c2a1b2c3d4e5f6bbbb';

async function login(role) {
  const user = await makeUser({ role });
  test.mock.method(User, 'findById', async () => user);
  return { user, cookie: cookieFor(user) };
}
const reqDoc = (customer, status = 'completed', reviewed = false) =>
  new Request({ service: sid, customer, provider: providerId, status, reviewed, message: 'Need a landing page built soon', serviceSnapshot: { title: 'T', price: 1, priceUnit: 'fixed' } });

test('validator: rating must be an integer 1-5', () => {
  const p = { id: rid };
  for (const rating of [0, 6, 3.5, '4']) assert.ok(!v.create.body.safeParse({ rating }).success, String(rating));
  assert.ok(v.create.body.safeParse({ rating: 5, comment: ' great ' }).success);
  assert.ok(v.create.params.safeParse(p).success);
});

test('Review model validates rating bounds', async () => {
  const base = { request: rid, service: sid, customer: rid, provider: providerId };
  for (const rating of [0, 2.5]) {
    let err;
    try { await new Review({ ...base, rating }).validate(); } catch (e) { err = e; }
    assert.ok(err.errors.rating);
  }
  assert.strictEqual(await new Review({ ...base, rating: 4 }).validate(), undefined);
});

test('recalcServiceRating rounds the average to 1 decimal and writes count', async () => {
  test.mock.method(Review, 'aggregate', async () => [{ avg: 4.333333, count: 3 }]);
  const upd = test.mock.method(Service, 'updateOne', async () => ({}));
  const out = await recalcServiceRating(sid);
  assert.deepStrictEqual(out, { avgRating: 4.3, reviewCount: 3 });
  assert.deepStrictEqual(upd.mock.calls[0].arguments[1], { avgRating: 4.3, reviewCount: 3 });
});

test('recalcServiceRating resets to 0 when no reviews remain', async () => {
  test.mock.method(Review, 'aggregate', async () => []);
  test.mock.method(Service, 'updateOne', async () => ({}));
  assert.deepStrictEqual(await recalcServiceRating(sid), { avgRating: 0, reviewCount: 0 });
});

test('POST /requests/:id/review: completed request -> 201, marks reviewed, updates rating', async () => {
  const { user, cookie } = await login('customer');
  test.mock.method(Request, 'findById', async () => reqDoc(user._id));
  const create = test.mock.method(Review, 'create', async (d) => new Review(d));
  const reqUpd = test.mock.method(Request, 'updateOne', async () => ({}));
  test.mock.method(Review, 'aggregate', async () => [{ avg: 5, count: 1 }]);
  test.mock.method(Service, 'updateOne', async () => ({}));
  const r = await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 5, comment: 'Excellent' }, cookie });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(String(create.mock.calls[0].arguments[0].customer), String(user._id));
  assert.deepStrictEqual(reqUpd.mock.calls[0].arguments[1], { reviewed: true });
  assert.deepStrictEqual(r.body.data.service, { avgRating: 5, reviewCount: 1 });
});

test('review: not completed -> 409; already reviewed -> 409; someone else\'s request -> 404; provider -> 403', async () => {
  let { user, cookie } = await login('customer');
  test.mock.method(Request, 'findById', async () => reqDoc(user._id, 'accepted'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 4 }, cookie })).status, 409);
  test.mock.restoreAll();

  ({ user, cookie } = await login('customer'));
  test.mock.method(Request, 'findById', async () => reqDoc(user._id, 'completed', true));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 4 }, cookie })).status, 409);
  test.mock.restoreAll();

  ({ cookie } = await login('customer'));
  test.mock.method(Request, 'findById', async () => reqDoc('64b7f0c2a1b2c3d4e5f6aaaa'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 4 }, cookie })).status, 404);
  test.mock.restoreAll();

  ({ cookie } = await login('provider'));
  assert.strictEqual((await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 4 }, cookie })).status, 403);
});

test('review: unique-index race (E11000) becomes 409, not 500', async () => {
  const { user, cookie } = await login('customer');
  test.mock.method(Request, 'findById', async () => reqDoc(user._id));
  test.mock.method(Review, 'create', async () => { throw Object.assign(new Error('dup'), { code: 11000 }); });
  const r = await json(srv.baseUrl, `/api/v1/requests/${rid}/review`, { method: 'POST', body: { rating: 4 }, cookie });
  assert.strictEqual(r.status, 409);
});

test('GET /services/:id/reviews is public and paginated', async () => {
  const find = test.mock.method(Review, 'find', () => chain([{ rating: 5 }]));
  test.mock.method(Review, 'countDocuments', async () => 1);
  const r = await json(srv.baseUrl, `/api/v1/services/${sid}/reviews`);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(String(find.mock.calls[0].arguments[0].service), sid);
  assert.strictEqual(r.body.pagination.total, 1);
});
