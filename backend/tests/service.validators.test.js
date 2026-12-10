require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const v = require('../src/validators/service.validators');
const cat = require('../src/validators/category.validators');

const id = '64b7f0c2a1b2c3d4e5f60718';
const good = { category: id, title: 'Landing page design', description: 'I will build a responsive landing page.', price: 150, location: 'Remote' };

test('create: accepts valid service and defaults priceUnit to fixed', () => {
  const r = v.create.body.safeParse(good);
  assert.ok(r.success);
  assert.strictEqual(r.data.priceUnit, 'fixed');
});

test('create: rejects negative/non-numeric price, bad category id, bad image url', () => {
  assert.ok(!v.create.body.safeParse({ ...good, price: -5 }).success);
  assert.ok(!v.create.body.safeParse({ ...good, price: '150' }).success);
  assert.ok(!v.create.body.safeParse({ ...good, category: 'nope' }).success);
  assert.ok(!v.create.body.safeParse({ ...good, imageUrl: 'javascript:alert(1)' }).success);
});

test('create: ignores a client-supplied provider (mass assignment)', () => {
  const r = v.create.body.safeParse({ ...good, provider: id });
  assert.ok(r.success);
  assert.strictEqual('provider' in r.data, false);
});

test('update: all fields optional and priceUnit is NOT defaulted', () => {
  const r = v.update.body.safeParse({ price: 99 });
  assert.ok(r.success);
  assert.deepStrictEqual(r.data, { price: 99 });
  assert.ok(v.update.body.safeParse({ isActive: false }).success);
});

test('list query: defaults and coercion', () => {
  const r = v.list.query.safeParse({ minPrice: '10', page: '2' });
  assert.ok(r.success);
  assert.strictEqual(r.data.minPrice, 10);
  assert.strictEqual(r.data.page, 2);
  assert.strictEqual(r.data.limit, 12);
  assert.strictEqual(r.data.sort, 'newest');
});

test('list query: rejects limit > 50, bad sort, bad category', () => {
  assert.ok(!v.list.query.safeParse({ limit: '500' }).success);
  assert.ok(!v.list.query.safeParse({ sort: 'random' }).success);
  assert.ok(!v.list.query.safeParse({ category: 'x' }).success);
});

test('category: create requires name; update accepts isActive', () => {
  assert.ok(!cat.create.body.safeParse({ name: 'A' }).success);
  assert.ok(cat.update.body.safeParse({ isActive: false }).success);
});
