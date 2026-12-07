import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const port = '3191';
const origin = `http://127.0.0.1:${port}`;
// Reuse the production smoke's fixture, which only seeds this disposable target shape.
const directory = await mkdtemp(join(tmpdir(), '5ciastek-production-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`;
const password = randomBytes(24).toString('hex');
const env = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password, NEXT_PUBLIC_SERVER_URL: origin };
let server;

const run = args => {
  const result = spawnSync(process.execPath, args, { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
};
const request = (path, { cookie, method = 'GET', body } = {}) => fetch(`${origin}${path}`, {
  method,
  redirect: 'manual',
  headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
  body: body && JSON.stringify(body),
});

async function login(role) {
  const response = await request('/api/users/login', { method: 'POST', body: { email: `${role}@example.invalid`, password } });
  assert.equal(response.status, 200, `Fixture sign-in: ${role}`);
  const cookie = response.headers.getSetCookie().find(value => value.startsWith('payload-token='))?.split(';')[0];
  assert.ok(cookie, 'Payload issued a session cookie');
  return cookie;
}

async function redirectLocation(response, path) {
  let location;
  if (response.status === 307) {
    location = response.headers.get('location');
  } else {
    // A redirect after streaming starts is carried in the document.
    assert.equal(response.status, 200, path);
    const html = await response.text();
    location = /<meta\b[^>]*http-equiv="refresh"[^>]*content="\d+;url=([^"]+)"/i.exec(html)?.[1]?.replaceAll('&amp;', '&')
      ?? /NEXT_REDIRECT;(?:replace|push);([^"\\]+);307;/.exec(html)?.[1];
  }
  assert.ok(location, `${path}: missing redirect`);
  return new URL(location, origin);
}

async function expectAppLogin(path, cookie) {
  const location = await redirectLocation(await request(path, { cookie }), path);
  assert.equal(location.origin, origin);
  assert.equal(location.pathname, '/login', path);
  assert.equal(location.searchParams.get('returnTo'), path);
  return `${location.pathname}${location.search}`;
}

const comparison = '/investment-scenarios/comparisons/smoke-comparison?revision=2&view=koszt+pracy&view=bilans';
const protectedPaths = [
  '/b2b-orders?recentPage=2',
  '/b2b-orders/smoke-order?revision=2&verification=3',
  '/bake-a-long',
  '/bake-history',
  '/demand-history?historia=1&strona=2',
  '/fermentation-observations?after=1',
  '/fermentation-observations/smoke-batch?revision=2&audit=3',
  '/investment-scenarios',
  '/investment-scenarios/smoke-scenario',
  '/kopiec-intelligence?scenario=smoke-scenario&revision=1&run=1',
  comparison,
  '/operational-balances?page=2',
  '/operational-balances/1',
  '/owner-dashboard?date=2026-12-07',
  '/production-plans',
  '/production-plans/smoke-plan?revision=2',
  '/profile',
  '/quality-journal?step=1',
  '/recipes',
  '/workforce?page=2',
  '/workforce/smoke-schedule?revision=2&page=3',
];

try {
  run(['scripts/migrate.mjs']);
  run(['--import', 'tsx', 'src/tests/fixtures/smoke-users.ts']);
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  server.stdout.on('data', chunk => { output += chunk; });
  server.stderr.on('data', chunk => { output += chunk; });
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) {
    assert.equal(server.exitCode, null, output);
    await setTimeout(500);
  }
  // Never send credentials to a pre-existing service on this port.
  assert.ok(output.includes('Ready in'), `Owned production server did not become ready: ${output}`);
  assert.equal(server.exitCode, null, output);

  for (const path of ['/', '/hydration', '/flow-map', '/login']) {
    assert.equal((await request(path)).status, 200, path);
  }
  const adminLogin = await redirectLocation(await request('/admin'), '/admin');
  assert.equal(adminLogin.origin, origin);
  assert.equal(adminLogin.pathname, '/admin/login');
  assert.equal((await request('/admin/login')).status, 200);

  for (const path of protectedPaths) await expectAppLogin(path);
  const loginPath = await expectAppLogin(comparison);
  assert.equal((await request(loginPath)).status, 200);

  const admin = await login('administrator');
  const resumed = await redirectLocation(await request(loginPath, { cookie: admin }), loginPath);
  assert.equal(resumed.href, `${origin}${comparison}`);
  const detail = await request(`${resumed.pathname}${resumed.search}`, { cookie: admin });
  assert.equal(detail.status, 200); // The synthetic comparison key is deliberately not seeded.
  assert.match(await detail.text(), /Zapisane porównanie/);
  const profile = await request('/profile', { cookie: admin });
  assert.equal(profile.status, 200);
  assert.match(await profile.text(), /My Profile/);

  const baker = await login('baker');
  for (const [cookie, allowed] of [[admin, true], [baker, false]]) {
    const response = await request('/demand-history', { cookie });
    assert.equal(response.status, 200, 'A feature-level denial must not redirect to sign-in');
    const html = await response.text();
    assert.equal(html.includes('id="demand-filters"'), allowed);
    if (!allowed) assert.match(html, /role="alert"/);
  }

  assert.ok((await request('/api/users/logout', { method: 'POST', cookie: admin })).ok);
  assert.equal((await request('/')).status, 200);
  assert.equal((await request('/hydration')).status, 200);
  await expectAppLogin(comparison, admin);
  console.log(`App auth smoke passed: 4 public pages, all ${protectedPaths.length} protected pages, native admin sign-in, repeated-query return, session continuity, role denial and logout.`);
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    server.kill('SIGTERM');
    await new Promise(resolve => server.once('exit', resolve));
  }
  await rm(directory, { recursive: true, force: true });
}
