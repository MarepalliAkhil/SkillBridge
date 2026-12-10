require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const User = require('../src/models/User');

test('User defaults: role customer, active', async () => {
  const u = new User({ name: 'Ann Lee', email: 'ann@example.com', passwordHash: 'x' });
  assert.strictEqual(u.role, 'customer');
  assert.strictEqual(u.isActive, true);
  assert.strictEqual(await u.validate(), undefined);
});

test('User rejects invalid role and email', async () => {
  const u = new User({ name: 'Ann Lee', email: 'bad', passwordHash: 'x', role: 'superuser' });
  let err;
  try {
    await u.validate();
  } catch (e) {
    err = e;
  }
  assert.ok(err.errors.role);
  assert.ok(err.errors.email);
});

test('toJSON never exposes passwordHash', () => {
  const u = new User({ name: 'Ann Lee', email: 'ann@example.com', passwordHash: 'secret-hash' });
  const json = u.toJSON();
  assert.strictEqual('passwordHash' in json, false);
  assert.strictEqual(json.email, 'ann@example.com');
});
