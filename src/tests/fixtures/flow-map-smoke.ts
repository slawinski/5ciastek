import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, basename, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';
import type { ChildProcess } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';

export const PRIVATE_MAP_MARKER = 'MAP protected synthetic recipe never public';

export async function waitForMapReady(child: ChildProcess, stopped: () => boolean) {
  let output = '';
  let spawnError = false;
  const collect = (chunk: Buffer) => { output = (output + chunk.toString()).slice(-16000); };
  const failed = () => { spawnError = true; };
  child.stdout!.on('data', collect); child.stderr!.on('data', collect); child.on('error', failed);
  try {
    for (let attempt = 0; attempt < 120; attempt++) {
      assert.ok(!spawnError && child.exitCode === null && child.signalCode === null && !stopped(), 'MAP owned server startup failed');
      if (output.includes('Ready in')) return;
      await setTimeout(250);
    }
    throw new Error('MAP owned server did not become ready');
  } finally { child.stdout!.off('data', collect); child.stderr!.off('data', collect); child.off('error', failed); }
}

export function assertOwnedTarget(target: string, confirmation: string | undefined) {
  assert.equal(confirmation, target, 'Confirm the explicit disposable MAP database');
  assert.match(target, /^file:\//);
  const url = new URL(target);
  assert.ok(!url.host && !url.search && !url.hash);
  const path = fileURLToPath(url);
  assert.equal(basename(path), 'smoke.db');
  assert.match(basename(dirname(path)), /^5ciastek-map-smoke-[A-Za-z0-9]+$/);
  // macOS may resolve /var to /private/var; both designate the OS temp root.
  assert.ok([resolve(tmpdir()), resolve(tmpdir()).replace(/^\/var\//, '/private/var/')].includes(resolve(dirname(dirname(path)))));
  return dirname(path);
}

export async function snapshotBusiness(target: string) {
  assertOwnedTarget(target, process.env.CONFIRM_DATABASE_URI ?? target);
  const client = createClient({ url: target, intMode: 'string' });
  try {
    const registry = (await client.execute("SELECT name, sql FROM sqlite_master WHERE type='table' ORDER BY name")).rows.map(row => ({ name: String(row.name), sql: String(row.sql) }));
    const tables: Record<string, { count: number; digest: string }> = {};
    for (const { name } of registry) {
      if (/^(payload_|sqlite_)/.test(name)) continue;
      const rows = (await client.execute(`SELECT * FROM "${name.replaceAll('"', '""')}"`)).rows;
      const canonical = rows.map(row => JSON.stringify(Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b))))).sort();
      tables[name] = { count: rows.length, digest: createHash('sha256').update(JSON.stringify(canonical)).digest('hex') };
    }
    assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, [], 'SQLite foreign keys');
    return { registry, tables };
  } finally { client.close(); }
}

async function main(mode: string) {
  const target = process.env.DATABASE_URI ?? '';
  const directory = assertOwnedTarget(target, process.env.CONFIRM_DATABASE_URI);
  const receipt = join(directory, 'baseline.json');
  if (mode === 'seed') {
    const { getPayload } = await import('payload');
    const config = (await import('@/payload.config')).default;
    const payload = await getPayload({ config });
    try {
      assert.equal((await payload.count({ collection: 'users', overrideAccess: true })).totalDocs, 0, 'seed only the newly migrated target');
      const admin = await payload.create({ collection: 'users', overrideAccess: true, data: { email: 'map-admin@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
      const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'MAP private flour', kind: 'flour', flourType: 'pszenna' } });
      await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: PRIVATE_MAP_MARKER, audience: 'editors', yield: 1, standalone: true, description: 'Synthetic protected baseline only', process: [{ instruction: 'Synthetic step' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
    } finally { await payload.destroy(); }
    const baseline = await snapshotBusiness(target);
    for (const table of ['users', 'ingredients', 'recipes', 'publications']) assert.ok(baseline.tables[table]?.count > 0);
    await writeFile(receipt, JSON.stringify(baseline), { mode: 0o600, flag: 'wx' });
    console.log('PASS: nonempty synthetic protected baseline sealed (private OS-temp receipt)');
  } else {
    assert.equal(mode, 'check');
    const expected = JSON.parse(await readFile(receipt, 'utf8'));
    // Never print assertion actual/expected: table digests cover private auth columns.
    assert.ok(JSON.stringify(await snapshotBusiness(target)) === JSON.stringify(expected), 'Protected baseline/collection registry changed');
    console.log('PASS: independent-process protected business rows and registry unchanged');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch(() => { console.error('FAIL: MAP isolated baseline operation'); process.exitCode = 1; });
}
