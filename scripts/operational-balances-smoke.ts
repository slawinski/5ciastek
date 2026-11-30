import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const directory = await mkdtemp(join(tmpdir(), '5ciastek-sales-smoke-'));
const target = `file:${join(directory, 'preview.db')}`, password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3196';
let server: ChildProcess | undefined, output = '';
const run = (args: string[], extra: Record<string, string> = {}) => { const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stdout + result.stderr); };
try {
  run(['scripts/migrate.mjs']); run(['--import', 'tsx', 'src/tests/fixtures/operational-balances-smoke.ts']);
  const running = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3196'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); server = running;
  running.stdout!.on('data', chunk => { output += chunk; }); running.stderr!.on('data', chunk => { output += chunk; });
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) { assert.equal(running.exitCode, null, output); await setTimeout(500); }
  assert.ok(output.includes('Ready in'), output);
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  const actionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === 'loadSalesMetadataAction')?.[0];
  assert.ok(actionId, 'Built metadata action must be discoverable');
  for (const role of [null, 'invalid', 'editor', 'baker', 'administrator']) {
    let token = role === 'invalid' ? 'invalid-token' : '';
    if (role && role !== 'invalid') {
      const response = await fetch(`${origin}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${role}@example.invalid`, password }) });
      assert.equal(response.status, 200); token = (await response.json()).token;
    }
    const cookie: Record<string, string> = token ? { Cookie: `payload-token=${token}` } : {};
    const page = await fetch(`${origin}/operational-balances`, { headers: cookie });
    const html = await page.text(); assert.equal(page.status, 200);
    const response: Response = await fetch(`${origin}/operational-balances`, { method: 'POST', headers: { ...cookie, Origin: origin, 'Next-Action': actionId, 'Content-Type': 'text/plain;charset=UTF-8' }, body: '[]' });
    const flight = await response.text(); assert.equal(response.status, 200);
    const chunk = flight.split('\n').find(line => line.startsWith('1:')); assert.ok(chunk);
    const result = JSON.parse(chunk.slice(2));
    for (const text of [html, flight]) for (const marker of ['CONFIDENTIAL_RECIPE_PROCESS', 'CONFIDENTIAL_RECIPE_STEP', 'CONFIDENTIAL_DRAFT_ONLY']) assert.ok(!text.includes(marker), marker);
    if (role === 'administrator') {
      assert.equal(result.ok, true); assert.equal(result.publications.length, 1);
      assert.deepEqual(Object.keys(result.publications[0]).sort(), ['id', 'name', 'versionKey']);
      assert.equal(result.publications[0].name, 'Chleb CSV'); assert.ok(html.includes('Podgląd — nie zapisuje transakcji'));
    } else {
      assert.equal(result.ok, false); assert.equal(result.category, 'denied');
      assert.ok(!html.includes('Chleb CSV')); assert.ok(!flight.includes('Chleb CSV')); assert.ok(html.includes('wymaga konta administratora'));
    }
  }
  console.log('PASS: built sales-preview page/action administrator-only metadata, role/session denials and minimal DTO');
  if (process.env.SALES_BROWSER === '1') {
    await writeFile(join(directory, 'browser-credential'), password, { mode: 0o600 });
    console.log(`BROWSER_READY ${origin}/operational-balances ${directory}`);
    await new Promise<void>(resolve => { process.once('SIGTERM', resolve); process.once('SIGINT', resolve); });
  }
  running.kill('SIGTERM'); await new Promise<void>(resolve => running.once('exit', () => resolve()));
  run(['--import', 'tsx', 'src/tests/fixtures/operational-balances-smoke.ts'], { SALES_CHECK: '1' });
  console.log('PASS: separate-process business-record readback unchanged after preview access');
} finally {
  if (server && server.exitCode === null) { server.kill('SIGTERM'); await new Promise<void>(resolve => server!.once('exit', () => resolve())); }
  await rm(directory, { recursive: true, force: true });
}
