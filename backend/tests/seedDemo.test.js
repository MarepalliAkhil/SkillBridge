// Tests for scripts/seedDemo.js. Models are replaced by an in-memory store, so the real seed logic
// (lookups, idempotency, history building, rating recalculation) runs without a database.
require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Service = require('../src/models/Service');
const Request = require('../src/models/Request');
const Review = require('../src/models/Review');
const authV = require('../src/validators/auth.validators');
const serviceV = require('../src/validators/service.validators');
const { canTransition } = require('../src/utils/requestStatus');
const seed = require('../scripts/seedDemo');

const { ObjectId } = mongoose.Types;
const PASSWORD = 'DemoPass123';
const DEFAULT_SLUGS = ['web-development', 'graphic-design', 'video-editing', 'photography', 'digital-marketing', 'content-writing', 'ui-ux-design'];

test.afterEach(() => test.mock.restoreAll());

// ---- in-memory fake of the collections the seed touches ----
function installFakeDb({ withCategories = true } = {}) {
  const db = {
    categories: withCategories ? DEFAULT_SLUGS.map((slug) => ({ _id: new ObjectId(), slug })) : [],
    users: [], services: [], requests: [], reviews: [], ratingWrites: [],
  };
  const same = (a, b) => String(a) === String(b);
  const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => same(doc[k], v));
  const find = (list, filter) => list.find((d) => matches(d, filter)) || null;
  const insert = (list, data) => { const doc = { _id: new ObjectId(), ...data }; list.push(doc); return doc; };

  test.mock.method(Category, 'find', async (f) => db.categories.filter((c) => f.slug.$in.includes(c.slug)));
  test.mock.method(User, 'findOne', async (f) => find(db.users, f));
  test.mock.method(User, 'create', async (d) => insert(db.users, d));
  test.mock.method(Service, 'findOne', async (f) => find(db.services, f));
  test.mock.method(Service, 'create', async (d) => insert(db.services, d));
  test.mock.method(Request, 'findOne', async (f) => find(db.requests, f));
  test.mock.method(Request, 'create', async (d) => insert(db.requests, d));
  test.mock.method(Request, 'updateOne', async (f, u) => { Object.assign(find(db.requests, f), u); return {}; });
  test.mock.method(Review, 'findOne', async (f) => find(db.reviews, f));
  test.mock.method(Review, 'create', async (d) => insert(db.reviews, d));
  // recalcServiceRating (the real one) aggregates reviews and writes via Service.updateOne:
  test.mock.method(Review, 'aggregate', async (pipeline) => {
    const id = pipeline[0].$match.service;
    const rs = db.reviews.filter((r) => same(r.service, id));
    return rs.length ? [{ avg: rs.reduce((a, r) => a + r.rating, 0) / rs.length, count: rs.length }] : [];
  });
  test.mock.method(Service, 'updateOne', async (f, u) => { db.ratingWrites.push({ id: String(f._id), ...u }); Object.assign(find(db.services, f), u); return {}; });
  return db;
}

// ---- data integrity ----
test('demo data: 3 providers, 2 customers, 10 services, 2 reviews, unique keys and emails', () => {
  const { DEMO_USERS, DEMO_SERVICES, DEMO_REQUESTS } = seed;
  assert.strictEqual(DEMO_USERS.filter((u) => u.role === 'provider').length, 3);
  assert.strictEqual(DEMO_USERS.filter((u) => u.role === 'customer').length, 2);
  assert.strictEqual(DEMO_SERVICES.length, 10);
  assert.strictEqual(DEMO_REQUESTS.filter((r) => r.review).length, 2);
  for (const list of [DEMO_USERS.map((u) => u.email), DEMO_USERS.map((u) => u.key), DEMO_SERVICES.map((s) => s.key), DEMO_REQUESTS.map((r) => r.key)]) {
    assert.strictEqual(new Set(list).size, list.length, 'duplicate key/email');
  }
  assert.ok(DEMO_USERS.every((u) => u.email.endsWith('@skillbridge-demo.example')));
});

test('demo data passes the same validators the API uses', () => {
  for (const u of seed.DEMO_USERS) {
    assert.ok(authV.register.body.safeParse({ name: u.name, email: u.email, password: PASSWORD, role: u.role }).success, u.email);
  }
  const anyId = new ObjectId().toString();
  for (const s of seed.DEMO_SERVICES) {
    const { key, provider, category, ...fields } = s;
    assert.ok(serviceV.create.body.safeParse({ ...fields, category: anyId }).success, s.title);
    assert.ok(DEFAULT_SLUGS.includes(category), `unknown category ${category}`);
    assert.ok(seed.DEMO_USERS.some((u) => u.key === provider && u.role === 'provider'));
  }
  // every status is covered
  assert.deepStrictEqual([...new Set(seed.DEMO_REQUESTS.map((r) => r.status))].sort(), ['accepted', 'cancelled', 'completed', 'in_progress', 'pending', 'rejected']);
});

test('request payloads are valid Request documents (schema validation)', async () => {
  for (const def of seed.DEMO_REQUESTS) {
    const svc = seed.DEMO_SERVICES.find((s) => s.key === def.service);
    const payload = seed.buildRequestPayload({
      def,
      service: { _id: new ObjectId(), title: svc.title, price: svc.price, priceUnit: svc.priceUnit },
      customer: { _id: new ObjectId() },
      provider: { _id: new ObjectId() },
    });
    assert.strictEqual(await new Request(payload).validate(), undefined, def.key);
  }
});

test('buildHistory follows the real lifecycle rules and ends in the requested status', () => {
  const c = new ObjectId();
  const p = new ObjectId();
  for (const status of ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled']) {
    const h = seed.buildHistory({ status, customerId: c, providerId: p });
    assert.strictEqual(h[0].status, 'pending');
    assert.strictEqual(h[h.length - 1].status, status);
    for (let i = 1; i < h.length; i++) {
      const actor = String(h[i].changedBy) === String(c) ? 'customer' : 'provider';
      assert.ok(canTransition(actor, h[i - 1].status, h[i].status), `${h[i - 1].status} -> ${h[i].status} by ${actor}`);
      assert.ok(h[i].changedAt > h[i - 1].changedAt, 'timestamps must increase');
    }
  }
  assert.strictEqual(seed.buildHistory({ status: 'rejected', customerId: c, providerId: p, finalNote: 'Busy' }).at(-1).note, 'Busy');
  assert.throws(() => seed.buildHistory({ status: 'nonsense', customerId: c, providerId: p }), /Unknown demo request status/);
});

// ---- guards ----
test('refuses to run in production', () => {
  assert.throws(() => seed.assertSafeEnvironment({ isProduction: true, env: 'production' }), /production/);
  assert.doesNotThrow(() => seed.assertSafeEnvironment({ isProduction: false, env: 'development' }));
});

test('DEMO_PASSWORD must meet the registration password rules', () => {
  for (const bad of [undefined, '', 'short1', 'onlyletters', '12345678', 'a1'.repeat(40)]) {
    assert.throws(() => seed.validateDemoPassword(bad), /DEMO_PASSWORD/, String(bad));
  }
  assert.doesNotThrow(() => seed.validateDemoPassword(PASSWORD));
});

test('runSeed rejects a weak password before touching the database', async () => {
  const db = installFakeDb();
  await assert.rejects(seed.runSeed({ password: 'weak' }), /DEMO_PASSWORD/);
  assert.strictEqual(db.users.length, 0);
});

test('runSeed tells you to run "npm run seed" when categories are missing', async () => {
  const db = installFakeDb({ withCategories: false });
  await assert.rejects(seed.runSeed({ password: PASSWORD }), /npm run seed/);
  assert.strictEqual(db.users.length, 0);
});

// ---- behaviour ----
test('first run creates everything; users get hashed passwords and the right roles', async () => {
  const db = installFakeDb();
  const summary = await seed.runSeed({ password: PASSWORD });
  assert.deepStrictEqual(summary, {
    users: { created: 5, existing: 0 }, services: { created: 10, existing: 0 },
    requests: { created: 8, existing: 0 }, reviews: { created: 2, existing: 0 },
  });
  assert.strictEqual(db.users.length, 5);
  assert.ok(db.users.every((u) => u.passwordHash && u.passwordHash !== PASSWORD));
  assert.ok(await bcrypt.compare(PASSWORD, db.users[0].passwordHash));
  assert.strictEqual(db.users.filter((u) => u.role === 'provider').length, 3);
});

test('ratings are recalculated through the review service (avgRating / reviewCount)', async () => {
  const db = installFakeDb();
  await seed.runSeed({ password: PASSWORD });
  const byTitle = (t) => db.services.find((s) => s.title === t);
  assert.strictEqual(byTitle('Responsive business website').avgRating, 5);
  assert.strictEqual(byTitle('Responsive business website').reviewCount, 1);
  assert.strictEqual(byTitle('Logo and brand identity pack').avgRating, 4);
  assert.strictEqual(db.ratingWrites.length, 2, 'only reviewed services are recalculated');
  // reviewed flag is set on exactly the reviewed requests, and only completed ones
  const reviewed = db.requests.filter((r) => r.reviewed);
  assert.strictEqual(reviewed.length, 2);
  assert.ok(reviewed.every((r) => r.status === 'completed'));
  // one completed request is left unreviewed so the "leave a review" flow can be demonstrated
  assert.strictEqual(db.requests.filter((r) => r.status === 'completed' && !r.reviewed).length, 1);
});

test('is idempotent: a second run creates nothing and changes nothing', async () => {
  const db = installFakeDb();
  await seed.runSeed({ password: PASSWORD });
  const counts = () => [db.users, db.services, db.requests, db.reviews].map((l) => l.length);
  const before = counts();
  const second = await seed.runSeed({ password: PASSWORD });
  assert.deepStrictEqual(second, {
    users: { created: 0, existing: 5 }, services: { created: 0, existing: 10 },
    requests: { created: 0, existing: 8 }, reviews: { created: 0, existing: 2 },
  });
  assert.deepStrictEqual(counts(), before);
  assert.strictEqual(db.reviews.length, 2);
});

test('a half-seeded database is completed, not duplicated', async () => {
  const db = installFakeDb();
  await seed.runSeed({ password: PASSWORD });
  db.reviews.length = 0; // simulate an interrupted earlier run that never wrote the reviews
  db.requests.forEach((r) => { r.reviewed = false; });
  const summary = await seed.runSeed({ password: PASSWORD });
  assert.strictEqual(summary.reviews.created, 2);
  assert.strictEqual(summary.users.created + summary.services.created + summary.requests.created, 0);
});

test('an existing demo email with a different role is reported, not overwritten', async () => {
  const db = installFakeDb();
  db.users.push({ _id: new ObjectId(), email: seed.DEMO_USERS[0].email, role: 'customer' });
  await assert.rejects(seed.runSeed({ password: PASSWORD }), /already exists with role/);
});
