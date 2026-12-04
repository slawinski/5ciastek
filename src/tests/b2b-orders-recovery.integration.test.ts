import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

test('populated pre-B2B backup, guarded upgrade, independent exact recovery and all-kind replay', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-b2b-smoke-'));
  const target = `file:${join(directory, 'source.db')}`;
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: randomBytes(32).toString('hex') };
  const run = (args: string[], extra: Partial<NodeJS.ProcessEnv> = {}) => {
    const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  };
  const fixture = (mode: string, extra: Partial<NodeJS.ProcessEnv> = {}) => run(['--import', 'tsx', 'src/tests/fixtures/b2b-orders-smoke.ts'], { B2B_MODE: mode, ...extra });
  try {
    // The fixture removes only the new schema on this owned, still-empty target,
    // then populates every older domain through its actual service boundary.
    run(['scripts/migrate.mjs']);
    fixture('legacy');
    fixture('legacy-check', { DATABASE_URI: `file:${join(directory, 'pre-restored.db')}` });
    fixture('migration-failure');
    run(['scripts/migrate.mjs'], { VERIFIED_BACKUP_PATH: join(directory, 'pre-backup.db') });
    fixture('upgraded');
    fixture('exercise');
    fixture('capture');
    fixture('check', { DATABASE_URI: `file:${join(directory, 'restored.db')}` });
    fixture('down-copy');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
