import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, createLocalReq, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { saveWorkforce, publishWorkforce, readWorkforce, listWorkforce } from '@/features/workforce/service';
import { workforceFixture } from './fixtures/workforce';
import { down, up } from '@/migrations/20261203_121312_workforce';
import { savePlan, approvePlan } from '@/features/production-plans/service';
import { planItem } from './fixtures/production-plans';
import { admitSales } from '@/features/operational-balances/admission.service';
import { COLUMNS } from '@/features/operational-balances/csv';
import { saveScenario } from '@/features/investment-scenarios/service';
import { prepareComparisonRun, saveComparison } from '@/features/investment-scenarios/comparison-service';
import { scenarioFixture } from './fixtures/investment-scenarios';
import { upgradeScenario } from '@/features/investment-scenarios/upgrade';

test('workforce draft/publication/cancellation history is atomic, private and durable', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-wrk-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex'); process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' }); assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default }); const client = createClient({ url: process.env.DATABASE_URI });
  const rows = async () => ({ versions: (await client.execute('SELECT * FROM workforce_plan_versions ORDER BY id')).rows, receipts: (await client.execute('SELECT * FROM workforce_publications ORDER BY id')).rows });
  try {
    const admin = await payload.create({ collection: 'users', data: { email: 'administrator@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
    const editor = await payload.create({ collection: 'users', data: { email: 'editor@example.invalid', password: randomBytes(32).toString('hex'), role: 'editor' } });
    const baker = await payload.create({ collection: 'users', data: { email: 'baker@example.invalid', password: randomBytes(32).toString('hex'), role: 'baker' } });
    const command = { scheduleKey: 'G', requestKey: randomUUID(), expectedVersion: 0, expectedReceiptId: null, input: workforceFixture() };
    const first = await saveWorkforce(payload, admin, command); assert.equal(first.body.totals.netSeconds, 8 * 3600);
    assert.deepEqual(await saveWorkforce(payload, admin, command), first);
    await assert.rejects(saveWorkforce(payload, admin, { ...command, input: workforceFixture(2) }), /Klucz/);
    const publish = { scheduleKey: 'G', requestKey: randomUUID(), expectedVersion: 1, expectedReceiptId: null, revisionId: first.id, kind: 'publish' as const, reason: '' };
    const pub1 = await publishWorkforce(payload, admin, publish);
    for (const [version, count] of [[1, 2], [2, 5], [3, 4]]) {
      const five = workforceFixture(5), input = version === 3 ? { ...five, workers: five.workers.slice(1), shifts: five.shifts.slice(1) } : workforceFixture(count);
      await saveWorkforce(payload, admin, { ...command, expectedVersion: version, expectedReceiptId: pub1.id, requestKey: randomUUID(), input });
    }
    let view = await readWorkforce(payload, admin, 'G', first.id);
    assert.equal(view.head.body.input.workers.length, 4); assert.deepEqual(view.selected?.body, first.body); assert.deepEqual(view.official?.body, first.body);
    const cancel = { ...publish, kind: 'cancel' as const, expectedVersion: 4, expectedReceiptId: pub1.id, requestKey: randomUUID(), reason: 'Zmiana organizacji' };
    const cancelled = await publishWorkforce(payload, admin, cancel); assert.equal((await readWorkforce(payload, admin, 'G')).official, null);
    assert.deepEqual(await publishWorkforce(payload, admin, publish), pub1); assert.deepEqual(await publishWorkforce(payload, admin, { ...publish, requestKey: randomUUID() }), pub1);
    assert.equal((await readWorkforce(payload, admin, 'G')).official, null);
    assert.deepEqual(await publishWorkforce(payload, admin, cancel), cancelled);
    assert.deepEqual(await publishWorkforce(payload, admin, { ...cancel, requestKey: randomUUID() }), cancelled);
    const pub4 = await publishWorkforce(payload, admin, { ...publish, revisionId: view.head.id, expectedVersion: 4, expectedReceiptId: cancelled.id, requestKey: randomUUID() });
    await assert.rejects(publishWorkforce(payload, admin, { ...cancel, requestKey: randomUUID(), expectedReceiptId: pub4.id }), error => error instanceof APIError && error.status === 409);
    const beforeFault = await rows();
    const next = { ...command, expectedVersion: 4, expectedReceiptId: pub4.id, requestKey: randomUUID(), input: workforceFixture(5) };
    const reader = createClient({ url: process.env.DATABASE_URI }); await reader.execute('BEGIN'); await reader.execute('SELECT id FROM workforce_plan_versions');
    try { await assert.rejects(saveWorkforce(payload, admin, next), /potwierdzono/); } finally { await reader.execute('ROLLBACK'); reader.close(); }
    assert.deepEqual(await rows(), beforeFault);
    const originalBegin = payload.db.beginTransaction; payload.db.beginTransaction = async () => null;
    try { await assert.rejects(saveWorkforce(payload, admin, next), error => error instanceof APIError && error.status === 503); } finally { payload.db.beginTransaction = originalBegin; }
    assert.deepEqual(await rows(), beforeFault);
    const hooks = payload.collections['workforce-plan-versions'].config.hooks!.afterChange ??= []; hooks.push(() => { throw new Error('injected append fault'); });
    try { await assert.rejects(saveWorkforce(payload, admin, next)); } finally { hooks.pop(); }
    assert.deepEqual(await rows(), beforeFault);
    const fifth = await saveWorkforce(payload, admin, next); assert.deepEqual(await saveWorkforce(payload, admin, next), fifth);
    const raceCommands = [1, 2].map(() => ({ ...command, requestKey: randomUUID(), expectedVersion: 5, expectedReceiptId: pub4.id }));
    const race = await Promise.allSettled(raceCommands.map(value => saveWorkforce(payload, admin, value))); assert.equal(race.filter(result => result.status === 'fulfilled').length, 1);
    for (const result of race) if (result.status === 'rejected') assert.ok(result.reason instanceof APIError && result.reason.status === 409);
    view = await readWorkforce(payload, admin, 'G');
    const competing = await Promise.allSettled([publishWorkforce(payload, admin, { ...publish, requestKey: randomUUID(), expectedVersion: 6, expectedReceiptId: pub4.id, revisionId: view.head.id }), publishWorkforce(payload, admin, { ...cancel, requestKey: randomUUID(), expectedVersion: 6, expectedReceiptId: pub4.id, revisionId: pub4.revisionId })]);
    assert.equal(competing.filter(result => result.status === 'fulfilled').length, 1); for (const result of competing) if (result.status === 'rejected') assert.ok(result.reason instanceof APIError && result.reason.status === 409);
    for (const actor of [null, editor, baker]) {
      await assert.rejects(readWorkforce(payload, actor, 'G')); await assert.rejects(listWorkforce(payload, actor)); await assert.rejects(saveWorkforce(payload, actor, command)); await assert.rejects(publishWorkforce(payload, actor, publish));
      for (const collection of ['workforce-plan-versions', 'workforce-publications'] as const) await assert.rejects(payload.find({ collection, user: actor, overrideAccess: false, depth: 5 }));
    }
    for (const collection of ['workforce-plan-versions', 'workforce-publications'] as const) {
      const doc = (await payload.find({ collection, user: admin, overrideAccess: false, depth: 0, limit: 1 })).docs[0]; const data = { ...doc, id: undefined, createdAt: undefined, updatedAt: undefined };
      const id = await payload.db.beginTransaction(); assert.ok(id); const req = await createLocalReq({ user: admin, context: { workforce: 'workforce-service' } }, payload); req.transactionID = id;
      try { await assert.rejects(payload.create({ collection, req, overrideAccess: true, data }), error => error instanceof APIError && error.status === 403); } finally { await payload.db.rollbackTransaction(id); }
      await assert.rejects(payload.update({ collection, id: doc.id, user: admin, overrideAccess: true, data: {} })); await assert.rejects(payload.delete({ collection, id: doc.id, user: admin, overrideAccess: true }));
    }
    await assert.rejects(payload.delete({ collection: 'users', id: admin.id, user: admin, overrideAccess: true }), /retencji/);
    const beforeReads = await rows(); await listWorkforce(payload, admin); view = await readWorkforce(payload, admin, 'G', first.id); assert.deepEqual(await rows(), beforeReads);
    const legacyTables = ['recipes', 'publications', 'plan_revisions', 'plan_approvals', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons', 'sales_admission_rows', 'sales_admission_batches'];
    for (const table of legacyTables) assert.equal((await client.execute(`SELECT count(*) n FROM ${table}`)).rows[0].n, 0, 'workforce must not write other domains');
    const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Mąka syntetyczna', kind: 'flour', flourType: 'pszenna' } });
    await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Chleb', yield: 10, standalone: true, audience: 'bakers', description: 'Syntetyczna receptura', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
    const pub = (await payload.find({ collection: 'publications', user: admin, overrideAccess: false })).docs[0];
    const productionPlan = await savePlan(payload, admin, { planKey: 'legacy', requestKey: randomUUID(), expectedVersion: 0, items: [planItem(pub.id)] });
    await approvePlan(payload, admin, { planKey: 'legacy', requestKey: randomUUID(), revisionId: productionPlan.id, expectedApprovalId: null });
    await admitSales(payload, admin, { requestKey: randomUUID(), zone: 'Europe/Warsaw', mappings: [{ source: 'P', sourceSku: 'CH', publicationId: pub.id }], text: `${COLUMNS}\nP,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross` });
    const runs = [];
    for (const scenarioKey of ['legacy-A', 'legacy-B']) { const revision = await saveScenario(payload, admin, { scenarioKey, requestKey: randomUUID(), expectedRevision: 0, input: upgradeScenario(scenarioFixture(pub.id, pub.id)) }); runs.push(await prepareComparisonRun(payload, admin, { revisionId: revision.id, requestKey: randomUUID() })); }
    await saveComparison(payload, admin, { comparisonKey: randomUUID(), requestKey: randomUUID(), runIds: runs.map(run => run.runId) });
    const legacy: Record<string, object[]> = {}; for (const table of legacyTables) legacy[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    await client.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'restored.db')] });
    await writeFile(join(directory, 'expected.json'), JSON.stringify({ view, rows: beforeReads, legacy, email: admin.email, scheduleKey: 'G', selectedId: first.id, command, first }));
    const restored = spawnSync(process.execPath, ['--import', 'tsx', 'src/tests/fixtures/workforce-smoke.ts'], { env: { ...process.env, DATABASE_URI: `file:${join(directory, 'restored.db')}`, WORKFORCE_MODE: 'check' }, encoding: 'utf8' }); assert.equal(restored.status, 0, restored.stdout + restored.stderr);
    const args = { db: drizzle(client), payload, req: await createLocalReq({ user: admin }, payload) };
    // Schema roundtrip only on a separate copy; the source/history remains intact.
    await client.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'migration.db')] }); const copy = createClient({ url: `file:${join(directory, 'migration.db')}` });
    try {
      const foreignKeys = (await copy.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows; await down({ ...args, db: drizzle(copy) });
      await copy.execute("DELETE FROM payload_migrations WHERE name='20261203_121312_workforce'"); await copy.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'pre-wrk-backup.db')] });
      const backup = createClient({ url: `file:${join(directory, 'pre-wrk-backup.db')}` }); try { for (const table of legacyTables) assert.deepEqual((await backup.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]); } finally { backup.close(); }
      const applied = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URI: `file:${join(directory, 'migration.db')}`, CONFIRM_DATABASE_URI: `file:${join(directory, 'migration.db')}`, VERIFIED_BACKUP_PATH: join(directory, 'pre-wrk-backup.db') }, encoding: 'utf8' }); assert.equal(applied.status, 0, applied.stdout + applied.stderr);
      for (const table of legacyTables) assert.deepEqual((await copy.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]);
      assert.deepEqual((await copy.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows, foreignKeys); assert.deepEqual((await copy.execute('PRAGMA foreign_key_check')).rows, []); await down({ ...args, db: drizzle(copy) }); await up({ ...args, db: drizzle(copy) });
    } finally { copy.close(); }
    assert.deepEqual(await rows(), beforeReads);
  } finally { client.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
