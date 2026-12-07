import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
const actionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === 'authorizeDemandProcessingAction')?.[0];
assert.ok(actionId, 'Build the current source before running the DEM smoke.');

// Reuse the existing disposable-account seeder, which accepts only this temporary target shape.
const directory = await mkdtemp(join(tmpdir(), '5ciastek-production-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`;
const password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target,
  CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3192';
const route = '/demand-history';
const markers = ['synthetic-hourly-sales', 'fictional-bakery', 'demo-promotion/schedule-1'];
const assertNoSource = (text: string) => {
  for (const marker of markers) assert.ok(!text.includes(marker), `Bundled or leaked fixture marker: ${marker}`);
};
let server: ChildProcess | undefined;

function run(args: string[]) {
  assert.equal(spawnSync(process.execPath, args, { env, stdio: 'ignore' }).status, 0, `Isolated subprocess failed: ${args.at(-1)}`);
}

try {
  run(['scripts/migrate.mjs']);
  run(['--import', 'tsx', 'src/tests/fixtures/smoke-users.ts']);
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3192'], { env, stdio: ['ignore', 'pipe', 'ignore'] });
  server = child;
  let output = '';
  const collect = (chunk: Buffer) => { output += chunk; };
  child.stdout.on('data', collect);
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) {
    assert.equal(child.exitCode, null, 'Owned DEM server exited before readiness.');
    await setTimeout(500);
  }
  assert.ok(output.includes('Ready in'), 'Owned DEM server did not become ready.');
  child.stdout.off('data', collect);
  child.stdout.resume();

  const request = (path: string, init?: RequestInit) => {
    assert.ok(child.exitCode === null && child.signalCode === null, 'Owned DEM server exited.');
    return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  };
  const cookie = (token?: string): Record<string, string> => token ? { Cookie: `payload-token=${token}` } : {};
  async function login(role: string) {
    const response = await request('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${role}@example.invalid`, password }) });
    assert.equal(response.status, 200, `Disposable login failed: ${role}`);
    const result: { token: string } = await response.json();
    assert.ok(result.token, `No token for ${role}`);
    return result.token;
  }
  async function verdict(token?: string) {
    const response = await request(route, { method: 'POST', headers: { ...cookie(token), Origin: origin,
      'Next-Action': actionId!, 'Content-Type': 'text/plain;charset=UTF-8' }, body: '[]' });
    assert.equal(response.status, 200, 'DEM action HTTP');
    const flight = await response.text();
    assertNoSource(flight);
    const chunk = flight.split('\n').find(line => line.startsWith('1:'));
    assert.ok(chunk, 'Missing server action result');
    return JSON.parse(chunk.slice(2));
  }
  async function page(token?: string) {
    const response = await request(route, { headers: cookie(token) });
    assert.equal(response.status, 200, 'DEM page HTTP');
    const html = await response.text();
    assertNoSource(html);
    return html;
  }

  for (const token of [undefined, 'invalid-token', await login('editor'), await login('baker')]) {
    const html = await page(token);
    assert.ok(html.includes('wymaga konta administratora'));
    assert.ok(html.includes('href="/recipes"'));
    assert.ok(!html.includes('id="demand-file"') && !html.includes('Przygotuj szereg'));
    assert.equal((await verdict(token)).category, 'denied');
  }
  const admin = await login('administrator');
  const html = await page(admin);
  for (const name of ['id="demand-file"', 'Dokładne SKU', 'Data od', 'Data do (włącznie)', 'Strefa czasu', 'Przygotuj szereg']) {
    assert.ok(html.includes(name), `DEM workspace control missing: ${name}`);
  }
  assert.deepEqual(await verdict(admin), { ok: true });

  // Replay the old session cookie after logout, not just an anonymous request.
  const logout = await request('/api/users/logout', { method: 'POST', headers: cookie(admin) });
  assert.equal(logout.status, 200, 'Disposable logout failed');
  assert.equal((await verdict(admin)).category, 'denied');
  assert.ok(!(await page(admin)).includes('id="demand-file"'));

  for (const asset of await readdir('.next/static', { recursive: true })) {
    if (/\.(?:js|json|map)$/.test(asset)) assertNoSource(await readFile(join('.next/static', asset), 'utf8'));
  }
  console.log('PASS: DEM built page and no-argument action enforce the current session; logged-out token denied and synthetic source absent from page, action and static assets.');
  if (process.env.DEMAND_BROWSER === '1') {
    const credential = join(directory, 'browser-credential');
    await writeFile(credential, JSON.stringify({ email: 'administrator@example.invalid', password }), { mode: 0o600 });
    console.log(`BROWSER_READY ${origin}${route} ownerPid=${process.pid} credential=${credential}`);
    await new Promise<void>(resolve => { process.once('SIGINT', resolve); process.once('SIGTERM', resolve); });
  }
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const closed = once(server, 'close');
    server.kill('SIGTERM');
    await closed;
  }
  await rm(directory, { recursive: true, force: true });
}
