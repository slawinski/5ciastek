import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { readSalesPublications } from '@/features/operational-balances/access';
import { seedSalesPreview } from './fixtures/operational-balances';

test('sales preview metadata is administrator-only, minimal and read-only on migrated SQLite', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-sales-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex'); process.env.DATABASE_URI = `file:${join(directory, 'preview.db')}`;
  const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
  assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const client = createClient({ url: process.env.DATABASE_URI });
  try {
    const { actors, publications } = await seedSalesPreview(payload, randomBytes(32).toString('hex'));
    const rows = async () => (await client.execute('SELECT * FROM publications ORDER BY id')).rows;
    const before = await rows();
    assert.deepEqual(await readSalesPublications(payload, actors[0]), [{ id: publications[0].id, versionKey: publications[0].versionKey, name: 'Chleb CSV' }]);
    for (const actor of [null, actors[1], actors[2]]) await assert.rejects(readSalesPublications(payload, actor), error => error instanceof APIError && error.status === 403);
    assert.deepEqual(await rows(), before);
    assert.equal((await client.execute('SELECT count(*) n FROM plan_revisions')).rows[0].n, 0);
  } finally { client.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
