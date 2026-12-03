import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { seedSalesPreview } from './operational-balances';
import { admitSales, readSalesAdmission } from '@/features/operational-balances/admission.service';

assert.match(process.env.DATABASE_URI ?? '', /\/5ciastek-sales-smoke-[^/]+\/(?:preview|restored)\.db$/);
const path = join(dirname(fileURLToPath(process.env.DATABASE_URI!)), 'business-rows.json');
const tables = ['recipes', 'recipes_ingredients', 'publications', 'plan_revisions', 'plan_approvals', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons'];
const payload = await getPayload({ config });
const client = createClient({ url: process.env.DATABASE_URI! });
try {
  if (process.env.SALES_CHECK !== '1') {
    assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
    assert.ok(process.env.SMOKE_PASSWORD && process.env.SMOKE_PASSWORD.length >= 32);
    await seedSalesPreview(payload, process.env.SMOKE_PASSWORD);
  }
  if (process.env.SALES_CHECK === '1') {
    const admin = (await payload.find({ collection: 'users', where: { email: { equals: 'administrator@example.invalid' } } })).docs[0]; assert.ok(admin);
    const expected = JSON.parse(await readFile(join(dirname(path), 'admission-command.json'), 'utf8'));
    assert.deepEqual(await readSalesAdmission(payload, admin, expected.receipt.id), expected.receipt);
    assert.deepEqual(await admitSales(payload, admin, expected.command), expected.receipt);
    const rows: Record<string, object[]> = {};
    for (const table of ['sales_admission_rows', 'sales_admission_batches']) rows[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    assert.deepEqual(rows, JSON.parse(await readFile(join(dirname(path), 'admission-rows.json'), 'utf8')));
  }
  const snapshot: Record<string, object[]> = {};
  for (const table of tables) snapshot[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
  if (process.env.SALES_CHECK === '1') assert.deepEqual(snapshot, JSON.parse(await readFile(path, 'utf8')));
  else await writeFile(path, JSON.stringify(snapshot), { mode: 0o600 });
} finally { client.close(); await payload.destroy(); }
