import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const directory = await mkdtemp(join(tmpdir(), '5ciastek-production-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`;
const password = randomBytes(24).toString('hex');
const env = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const port = '3212';
const origin = `http://127.0.0.1:${port}`;

async function checkMode(full) {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port], {
    env: { ...env, ENABLE_UNFINISHED_FEATURES: full ? 'true' : '' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const stopped = once(server, 'close');
  let output = '';
  server.stdout.on('data', chunk => { output += chunk; });
  server.stderr.on('data', chunk => { output += chunk; });
  const request = (path, options) => fetch(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(10000), ...options });
  try {
    for (let attempt = 0; attempt < 60 && !output.includes('Ready in') && server.exitCode === null; attempt++) await setTimeout(250);
    assert.ok(output.includes('Ready in') && server.exitCode === null, output || 'Owned server did not start');
    const login = await request('/api/users/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'administrator@example.invalid', password }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.getSetCookie().find(value => value.startsWith('payload-token='));
    assert.ok(cookie);
    const headers = { Cookie: cookie.split(';', 1)[0] };
    for (const path of ['/', '/hydration', '/login', '/favicon.svg']) {
      // An anonymous visit to /login renders the form.
      assert.equal((await request(path)).status, 200, path);
    }
    assert.equal((await request('/recipes')).status, 307);
    assert.equal((await request('/api/publications')).status, 403);
    assert.equal((await request('/api/publications?limit=0', { headers })).status, 200);
    const recipes = await request('/recipes', { headers });
    assert.equal(recipes.status, 200);
    const html = await recipes.text();
    for (const path of ['/recipes', '/production-records', '/', '/hydration']) assert.ok(html.includes(`href="${path}"`), path);
    assert.equal(html.includes('href="/flow-map"'), full);
    assert.equal((await request('/production-records', { headers })).status, 200);
    assert.equal((await request('/flow-map')).status, full ? 200 : 404);
    assert.equal((await request('/production-plans')).status, full ? 307 : 404);
    const savedSignIn = await request('/login?returnTo=%2Fproduction-plans', { headers });
    assert.equal(savedSignIn.headers.get('location'), full ? '/production-plans' : '/');
    if (!full) {
      for (const path of ['/production-plans/example', '/quality-journal', '/fermentation-observations/batch/photos/1', '/api/plan-revisions', '/admin/collections/plan-revisions']) {
        assert.equal((await request(path, { headers })).status, 404, path);
      }
    }
    const admin = await request('/admin', { headers });
    assert.equal(admin.status, 200);
    const adminHtml = await admin.text();
    assert.match(adminHtml, /href="\/admin\/collections\/recipes"/);
    assert.equal(adminHtml.includes('href="/admin/collections/plan-revisions"'), full);
  } finally {
    if (server.exitCode === null) server.kill('SIGTERM');
    await stopped;
  }
}

try {
  for (const args of [['scripts/migrate.mjs'], ['--import', 'tsx', 'src/tests/fixtures/smoke-users.ts']]) {
    const result = spawnSync(process.execPath, args, { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
  await checkMode(false);
  await checkMode(true);
  console.log('Focused and full release production smoke passed.');
} finally {
  await rm(directory, { recursive: true, force: true });
}
