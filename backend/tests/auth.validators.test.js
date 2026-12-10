require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const v = require('../src/validators/auth.validators');

const good = { name: 'Asha Rao', email: '  ASHA@Example.com ', password: 'Passw0rdX', role: 'customer' };

test('register: trims/lowercases email and accepts valid input', () => {
  const r = v.register.body.safeParse(good);
  assert.ok(r.success);
  assert.strictEqual(r.data.email, 'asha@example.com');
});

test('register: rejects admin role (no self-registration as admin)', () => {
  assert.ok(!v.register.body.safeParse({ ...good, role: 'admin' }).success);
});

test('register: rejects weak passwords', () => {
  for (const password of ['short1', 'allletters', '12345678']) {
    assert.ok(!v.register.body.safeParse({ ...good, password }).success, password);
  }
});

test('register: rejects bad email and short name', () => {
  assert.ok(!v.register.body.safeParse({ ...good, email: 'nope' }).success);
  assert.ok(!v.register.body.safeParse({ ...good, name: 'A' }).success);
});

test('register: strips unknown fields (mass-assignment protection)', () => {
  const r = v.register.body.safeParse({ ...good, isActive: false, _id: 'x' });
  assert.ok(r.success);
  assert.strictEqual('isActive' in r.data, false);
});
