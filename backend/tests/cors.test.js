const { startServer } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert');

let srv;
test.before(async () => (srv = await startServer()));
test.after(() => srv.close());

test('allowed origin gets CORS headers', async () => {
  const res = await fetch(`${srv.baseUrl}/api/v1/health`, { headers: { Origin: 'http://localhost:3000' } });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:3000');
  assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
});

test('unknown origin is rejected with a clean 403 JSON error (not a 500)', async () => {
  const res = await fetch(`${srv.baseUrl}/api/v1/health`, { headers: { Origin: 'https://evil.example' } });
  assert.strictEqual(res.status, 403);
  const body = await res.json();
  assert.strictEqual(body.success, false);
  assert.match(body.message, /CORS/);
});

test('requests without an Origin header (curl, server-to-server) are allowed', async () => {
  const res = await fetch(`${srv.baseUrl}/api/v1/health`);
  assert.strictEqual(res.status, 200);
});
