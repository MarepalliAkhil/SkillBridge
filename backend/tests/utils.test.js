require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const slugify = require('../src/utils/slugify');
const { escapeRegex, idOf, paginate, pageMeta } = require('../src/utils/helpers');

test('slugify handles spaces, symbols and ampersands', () => {
  assert.strictEqual(slugify('Web Development'), 'web-development');
  assert.strictEqual(slugify('UI/UX Design'), 'ui-ux-design');
  assert.strictEqual(slugify('  Arts & Crafts! '), 'arts-and-crafts');
});

test('escapeRegex neutralises regex metacharacters', () => {
  const rx = new RegExp(escapeRegex('a.b(c)+*'), 'i');
  assert.ok(rx.test('xxA.B(C)+*yy'));
  assert.ok(!rx.test('aXb(c)'));
});

test('idOf works for raw ids and populated docs', () => {
  assert.strictEqual(idOf('abc'), 'abc');
  assert.strictEqual(idOf({ _id: 'xyz', name: 'n' }), 'xyz');
});

test('pagination math', () => {
  assert.deepStrictEqual(paginate({ page: 3, limit: 10 }), { skip: 20, limit: 10 });
  assert.deepStrictEqual(pageMeta(1, 10, 0), { page: 1, limit: 10, total: 0, pages: 1 });
  assert.strictEqual(pageMeta(1, 10, 25).pages, 3);
});
