require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const { STATUSES, allowedTransitions, canTransition } = require('../src/utils/requestStatus');

test('provider happy path: pending -> accepted -> in_progress -> completed', () => {
  assert.ok(canTransition('provider', 'pending', 'accepted'));
  assert.ok(canTransition('provider', 'accepted', 'in_progress'));
  assert.ok(canTransition('provider', 'in_progress', 'completed'));
});

test('provider can reject only a pending request', () => {
  assert.ok(canTransition('provider', 'pending', 'rejected'));
  assert.ok(!canTransition('provider', 'accepted', 'rejected'));
});

test('customer may cancel while pending or accepted, not once in progress', () => {
  assert.ok(canTransition('customer', 'pending', 'cancelled'));
  assert.ok(canTransition('customer', 'accepted', 'cancelled'));
  assert.ok(!canTransition('customer', 'in_progress', 'cancelled'));
});

test('no one can skip steps or move out of a terminal status', () => {
  assert.ok(!canTransition('provider', 'pending', 'completed'));
  assert.ok(!canTransition('provider', 'pending', 'in_progress'));
  for (const terminal of ['rejected', 'completed', 'cancelled']) {
    for (const role of ['provider', 'customer']) {
      assert.deepStrictEqual(allowedTransitions(role, terminal), []);
    }
  }
});

test('customers cannot do provider actions and vice versa (exhaustive)', () => {
  for (const from of STATUSES) {
    for (const to of STATUSES) {
      if (canTransition('customer', from, to)) assert.strictEqual(to, 'cancelled');
      if (canTransition('provider', from, to)) assert.notStrictEqual(to, 'cancelled');
    }
  }
  assert.deepStrictEqual(allowedTransitions('admin', 'pending'), []);
});
