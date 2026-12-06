// Smoke test: boots the app on a throwaway database (the committed
// campus_connect.db is never opened) and checks the public pages render.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-connect-test-'));
process.env.CAMPUS_DB_PATH = path.join(dir, 'test.db');

const app = require('../server');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
});

for (const page of ['/login', '/register', '/about']) {
  test(`GET ${page} renders`, async () => {
    const res = await fetch(base + page);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
  });
}

test('visitors get the landing page at /', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
});

test('the feed needs a signed-in user', async () => {
  const res = await fetch(base + '/feed', { redirect: 'manual' });
  assert.ok([301, 302, 303].includes(res.status), `expected a redirect, got ${res.status}`);
  assert.match(res.headers.get('location') || '', /login/);
});
