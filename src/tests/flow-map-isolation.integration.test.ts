import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createClient } from '@libsql/client';
import { createFlowMapFixture, FLOW_MAP_SCENARIOS } from '../features/flow-map/fixtures';
import { serializeFlowMapFixture } from '../features/flow-map/fixture-json';
import { parseFlowMapJson } from '../features/flow-map/validation';
import { projectFlowMap } from '../features/flow-map/projection';

const root = process.cwd();
const smoke = resolve('scripts/flow-map-smoke.ts');
const fixture = resolve('src/tests/fixtures/flow-map-smoke.ts');

test('MAP round-trips A/B/C/D without changing a nonempty protected SQLite baseline or registry, before any build', async () => {
  const { snapshotBusiness, assertOwnedTarget } = await import('./fixtures/flow-map-smoke');
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-map-smoke-'));
  const target = `file:${join(directory, 'smoke.db')}`;
  const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), NODE_ENV: 'test' };
  const run = (args: string[]) => {
    const result = spawnSync(process.execPath, args, { env, encoding: 'utf8' });
    assert.equal(result.status, 0, 'isolated fixture subprocess failed');
  };
  try {
    assertOwnedTarget(target, target);
    assert.throws(() => assertOwnedTarget('file:/tmp/existing.db', 'file:/tmp/existing.db'));
    assert.throws(() => assertOwnedTarget(target, 'file:/tmp/other.db'));
    run(['scripts/migrate.mjs']);
    run(['--import', 'tsx', fixture, 'seed']);
    const before = await snapshotBusiness(target);
    for (const table of ['users', 'ingredients', 'recipes', 'publications']) assert.ok(before.tables[table].count > 0);
    for (const table of ['scenario_revisions', 'scenario_runs', 'scenario_comparisons', 'plan_revisions', 'plan_approvals', 'sales_admission_rows', 'sales_admission_batches', 'workforce_plan_versions', 'workforce_publications', 'b2b_order_revisions', 'b2b_order_verifications', 'b2b_order_confirmations']) assert.ok(before.tables[table], `${table} included in exact baseline`);
    assert.equal((await stat(join(directory, 'baseline.json'))).mode & 0o777, 0o600);
    for (const scenario of FLOW_MAP_SCENARIOS) {
      const original = createFlowMapFixture(scenario, 7);
      const text = serializeFlowMapFixture(original, 'rows-v1');
      const restored = parseFlowMapJson(text);
      assert.ok(restored.success);
      const options = { cursor: original.events.length, asOf: original.interval.end };
      assert.deepEqual(projectFlowMap(restored.fixture, options), projectFlowMap(original, options));
      assert.equal(parseFlowMapJson(text.replace('"schemaVersion":1', '"schemaVersion":99')).success, false);
    }
    assert.ok(JSON.stringify(await snapshotBusiness(target)) === JSON.stringify(before), 'business rows/registry unchanged');
    run(['--import', 'tsx', fixture, 'check']);
    const configSource = await readFile(join(root, 'src/payload.config.ts'), 'utf8');
    assert.doesNotMatch(configSource, /flow-map|flowMap/i);
    for (const path of ['src/app/(app)/flow-map/page.tsx', 'src/features/flow-map/components/FlowMapWorkspace.tsx', 'src/features/flow-map/fixture-json.ts']) {
      assert.doesNotMatch(await readFile(join(root, path), 'utf8'), /getPayload|payload\.config|fetch\(|['"]use server['"]|from ['"][^'"]*(?:admission|\.actions)/);
    }
    // Characterize the checker itself: equal counts must not conceal a changed row.
    const client = createClient({ url: target });
    try { await client.execute("UPDATE recipes SET name='Injected synthetic baseline change'"); } finally { client.close(); }
    const changed = spawnSync(process.execPath, ['--import', 'tsx', fixture, 'check'], { env, encoding: 'utf8' });
    assert.notEqual(changed.status, 0);
    assert.match(changed.stderr, /FAIL: MAP isolated baseline operation/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('occupied loopback port fails closed without contacting the listener', async () => {
  let contacts = 0;
  const listener = createServer(socket => { contacts++; socket.destroy(); });
  listener.listen(3193, '127.0.0.1');
  await once(listener, 'listening');
  try {
    const child = spawn(process.execPath, ['--import', 'tsx', smoke], { env: { ...process.env, MAP_BROWSER: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
    const [code] = await once(child, 'close');
    assert.notEqual(code, 0);
    assert.match(output, /MAP port 3193 unavailable/);
    assert.equal(contacts, 0);
  } finally { listener.close(); }
});

test('missing caller build fails before server startup or migration', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-map-startup-test-'));
  try {
    const result = spawnSync(process.execPath, ['--import', resolve('node_modules/tsx/dist/loader.mjs'), smoke], { cwd: directory, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, /MAP requires caller production build/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('owned child startup failure is rejected, never treated as another listener becoming ready', async () => {
  const { waitForMapReady } = await import('./fixtures/flow-map-smoke');
  const child = spawn(process.execPath, ['-e', 'process.exit(17)'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await assert.rejects(waitForMapReady(child, () => false), /MAP owned server startup failed/);
});
