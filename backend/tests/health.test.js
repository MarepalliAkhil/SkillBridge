// Run with: npm test   (uses Node's built-in test runner; no extra dependencies)
process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(() => server.close());

test('GET /api/v1/health returns 200 with service info', async () => {
  const res = await fetch(`${baseUrl}/api/v1/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.success, true);
  assert.strictEqual(body.service, 'skillbridge-api');
  // No DB is connected in this test, so the API must report degraded, not crash.
  assert.strictEqual(body.status, 'degraded');
  assert.strictEqual(body.database, 'disconnected');
});

test('GET /health (root alias) returns 200', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.strictEqual(res.status, 200);
});

test('Unknown route returns 404 JSON via the central error handler', async () => {
  const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
  assert.strictEqual(res.status, 404);
  const body = await res.json();
  assert.strictEqual(body.success, false);
  assert.match(body.message, /Route not found/);
});

test('Malformed JSON body returns 400, not 500', async () => {
  const res = await fetch(`${baseUrl}/api/v1/health`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  const body = await res.json();
  assert.strictEqual(body.success, false);
  assert.strictEqual(res.status, 400);
});
