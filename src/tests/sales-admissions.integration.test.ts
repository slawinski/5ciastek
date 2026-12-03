import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, createLocalReq, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { admitSales, listSalesAdmissions, readSalesAdmission } from '@/features/operational-balances/admission.service';
import { seedSalesPreview } from './fixtures/operational-balances';
import { COLUMNS } from '@/features/operational-balances/csv';
import { down, up } from '@/migrations/20261202_173815_sales_admissions';
import { savePlan, approvePlan } from '@/features/production-plans/service';
import { planItem } from './fixtures/production-plans';
import { saveScenario } from '@/features/investment-scenarios/service';
import { prepareComparisonRun, saveComparison } from '@/features/investment-scenarios/comparison-service';
import { scenarioFixture } from './fixtures/investment-scenarios';
import { upgradeScenario } from '@/features/investment-scenarios/upgrade';

test('sales admission commits immutable globally deduplicated rows and recoverable receipts', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-sales-admission-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex'); process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  const migrate = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
  assert.equal(migrate.status, 0, migrate.stdout + migrate.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const independent = createClient({ url: process.env.DATABASE_URI });
  const rows = async () => ({ sales: (await independent.execute('SELECT * FROM sales_admission_rows ORDER BY id')).rows, batches: (await independent.execute('SELECT * FROM sales_admission_batches ORDER BY id')).rows });
  try {
    const { actors, publications } = await seedSalesPreview(payload, randomBytes(32).toString('hex'));
    const [admin, editor, baker] = actors;
    const other = await payload.create({ collection: 'users', data: { email: 'other-admin@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
    const raw = 'P,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross';
    const command = { requestKey: randomUUID(), text: `${COLUMNS}\n${raw}`, zone: 'Europe/Warsaw', mappings: [{ source: 'P', sourceSku: 'CH', publicationId: publications[0].id }] };
    const first = await admitSales(payload, admin, command);
    assert.deepEqual(first.body.summary, { accepted: 1, duplicate: 0, conflict: 0, error: 0, total: { quantity: '3', cents: '5400' } });
    const firstRows = await rows();
    assert.deepEqual(await admitSales(payload, admin, command), first); assert.deepEqual(await rows(), firstRows);
    await assert.rejects(admitSales(payload, other, command), error => error instanceof APIError && error.status === 409);
    await assert.rejects(admitSales(payload, admin, { ...command, zone: 'Europe/Paris' }), error => error instanceof APIError && error.status === 409);
    const duplicate = await admitSales(payload, other, { ...command, requestKey: randomUUID() });
    assert.equal(duplicate.body.summary.duplicate, 1); assert.equal(duplicate.body.summary.total.cents, '0');
    const conflict = await admitSales(payload, admin, { ...command, requestKey: randomUUID(), text: command.text.replace(',3,', ',4,') });
    assert.equal(conflict.body.summary.conflict, 1); assert.equal((await rows()).sales.length, 1);
    const mixed = await admitSales(payload, admin, { ...command, requestKey: randomUUID(), text: `${COLUMNS}\n${raw}\n${raw.replace('P,7,', 'P,8,')}\n${raw.replace('P,7,', 'P,9,').replace(',piece,', ',kg,')}` });
    assert.deepEqual(mixed.body.summary, { accepted: 1, duplicate: 1, conflict: 0, error: 1, total: { quantity: '3', cents: '5400' } });
    const bad = await admitSales(payload, admin, { ...command, requestKey: randomUUID(), mappings: [{ ...command.mappings[0], publicationId: 999999 }] });
    assert.equal(bad.body.summary.error, 1);
    for (const actor of [null, editor, baker]) {
      await assert.rejects(admitSales(payload, actor, command)); await assert.rejects(readSalesAdmission(payload, actor, first.id)); await assert.rejects(listSalesAdmissions(payload, actor, 1));
      for (const collection of ['sales-admission-rows', 'sales-admission-batches'] as const) await assert.rejects(payload.find({ collection, user: actor, overrideAccess: false, depth: 5 }), error => error instanceof APIError && error.status === 403);
    }
    for (const collection of ['sales-admission-rows', 'sales-admission-batches'] as const) {
      const doc = (await payload.find({ collection, user: admin, overrideAccess: false, depth: 0, limit: 1 })).docs[0];
      const id = doc.id;
      const data = { ...doc, id: undefined, createdAt: undefined, updatedAt: undefined };
      const before = await rows();
      for (const transactionID of [undefined, 'fake-transaction']) {
        const req = await createLocalReq({ user: admin, context: { salesAdmission: true } }, payload); req.transactionID = transactionID;
        await assert.rejects(payload.create({ collection, req, overrideAccess: true, data }), error => error instanceof APIError && error.status === 403);
      }
      const transactionID = await payload.db.beginTransaction(); assert.ok(transactionID);
      const req = await createLocalReq({ user: admin, context: { salesAdmission: 'sales-admission-service' } }, payload); req.transactionID = transactionID;
      try { await assert.rejects(payload.create({ collection, req, overrideAccess: true, data }), error => error instanceof APIError && error.status === 403); }
      finally { await payload.db.rollbackTransaction(transactionID); }
      await assert.rejects(payload.update({ collection, id, user: admin, overrideAccess: true, data: {} }));
      await assert.rejects(payload.delete({ collection, id, user: admin, overrideAccess: true }));
      assert.deepEqual(await rows(), before);
    }
    const next = { ...command, requestKey: randomUUID(), text: command.text.replace('P,7,', 'P,10,') };
    const beforeFailures = await rows();
    const sourceHooks = payload.collections.publications.config.hooks!.beforeRead ??= [];
    sourceHooks.push(() => { throw new Error('injected source failure'); });
    try { await assert.rejects(admitSales(payload, admin, next)); assert.deepEqual(await admitSales(payload, admin, command), first); }
    finally { sourceHooks.pop(); }
    for (const collection of ['sales-admission-rows', 'sales-admission-batches'] as const) {
      const hooks = payload.collections[collection].config.hooks!.afterChange ??= [];
      hooks.push(() => { throw new Error('injected append failure'); });
      try { await assert.rejects(admitSales(payload, admin, next)); } finally { hooks.pop(); }
      assert.deepEqual(await rows(), beforeFailures);
    }
    const reader = createClient({ url: process.env.DATABASE_URI }); await reader.execute('BEGIN'); await reader.execute('SELECT id FROM sales_admission_batches');
    try { await assert.rejects(admitSales(payload, admin, next), /potwierdzono/); }
    finally { await reader.execute('ROLLBACK'); reader.close(); }
    assert.deepEqual(await rows(), beforeFailures);
    const recovered = await admitSales(payload, admin, next); assert.deepEqual(await admitSales(payload, admin, next), recovered);
    const racingCommand = { ...command, requestKey: randomUUID(), text: command.text.replace('P,7,', 'P,11,') };
    const contenders = [{ actor: admin, command: racingCommand }, { actor: other, command: { ...racingCommand, requestKey: randomUUID() } }];
    const race = await Promise.allSettled(contenders.map(candidate => admitSales(payload, candidate.actor, candidate.command)));
    const assertContention = (error: Error) => {
      assert.ok(error instanceof APIError && error.status === 409);
      assert.equal(error.message, 'Przyjęcie jest zajęte. Ponów tę samą operację.');
    };
    assert.equal(race.reduce((sum, result) => sum + (result.status === 'fulfilled' ? result.value.body.summary.accepted : 0), 0), 1);
    for (const [index, result] of race.entries()) {
      const candidate = contenders[index];
      if (result.status === 'rejected') assertContention(result.reason);
      const recovered = result.status === 'fulfilled' ? result.value : await admitSales(payload, candidate.actor, candidate.command);
      assert.ok(recovered.body.summary.accepted === 1 || recovered.body.summary.duplicate === 1);
      assert.deepEqual(recovered.body.summary.total, recovered.body.summary.accepted === 1 ? { quantity: '3', cents: '5400' } : { quantity: '0', cents: '0' });
      if (result.status === 'rejected') assert.equal(recovered.body.summary.duplicate, 1);
      const beforeReplay = await rows();
      assert.deepEqual(await admitSales(payload, candidate.actor, candidate.command), recovered);
      assert.deepEqual(await rows(), beforeReplay);
    }
    const afterRace = await admitSales(payload, admin, { ...racingCommand, requestKey: randomUUID() }); assert.equal(afterRace.body.summary.accepted, 0); assert.equal(afterRace.body.summary.duplicate, 1);
    assert.equal((await independent.execute("SELECT count(*) n FROM sales_admission_rows WHERE source='P' AND line_id='11'")).rows[0].n, 1);
    const sameKeyCommand = { ...command, requestKey: randomUUID(), text: command.text.replace('P,7,', 'P,12,') };
    const sameKeyRace = await Promise.allSettled([admitSales(payload, admin, sameKeyCommand), admitSales(payload, admin, sameKeyCommand)]);
    const sameKeyReceipt = await admitSales(payload, admin, sameKeyCommand);
    for (const result of sameKeyRace) {
      if (result.status === 'rejected') assertContention(result.reason);
      else assert.deepEqual(result.value, sameKeyReceipt);
    }
    assert.equal((await independent.execute({ sql: 'SELECT count(*) n FROM sales_admission_batches WHERE request_key=?', args: [sameKeyCommand.requestKey] })).rows[0].n, 1);
    assert.equal((await independent.execute("SELECT count(*) n FROM sales_admission_rows WHERE source='P' AND line_id='12'")).rows[0].n, 1);
    for (const conflicting of [{ actor: admin, command: { ...sameKeyCommand, text: sameKeyCommand.text.replace(',3,', ',4,') } }, { actor: other, command: sameKeyCommand }]) {
      const beforeConflict = await rows();
      const results = await Promise.allSettled([admitSales(payload, admin, sameKeyCommand), admitSales(payload, conflicting.actor, conflicting.command)]);
      if (results[0].status === 'rejected') assertContention(results[0].reason);
      else assert.deepEqual(results[0].value, sameKeyReceipt);
      assert.equal(results[1].status, 'rejected');
      if (results[1].status === 'rejected') assert.ok(results[1].reason instanceof APIError && results[1].reason.status === 409);
      await assert.rejects(admitSales(payload, conflicting.actor, conflicting.command), error => error instanceof APIError && error.status === 409 && error.message === 'Klucz ponowienia dotyczy innego autora lub treści.');
      assert.deepEqual(await admitSales(payload, admin, sameKeyCommand), sameKeyReceipt);
      assert.deepEqual(await rows(), beforeConflict);
    }
    const original = await readSalesAdmission(payload, admin, first.id);
    await payload.update({ collection: 'recipes', id: typeof publications[0].recipe === 'number' ? publications[0].recipe : publications[0].recipe.id, user: admin, overrideAccess: false, data: { name: 'Renamed', publishNow: true } });
    assert.deepEqual(await readSalesAdmission(payload, admin, first.id), original);
    await assert.rejects(payload.delete({ collection: 'users', id: admin.id, user: admin, overrideAccess: true }), /retencji/);
    const bulk = await payload.delete({ collection: 'users', where: { id: { equals: other.id } }, user: admin, overrideAccess: true }); assert.equal(bulk.docs.length, 0); assert.ok(bulk.errors.length);
    const disposable = await payload.create({ collection: 'users', data: { email: 'disposable@example.invalid', password: randomBytes(32).toString('hex'), role: 'baker' } });
    await payload.delete({ collection: 'users', id: disposable.id, user: admin, overrideAccess: false });
    const history = await listSalesAdmissions(payload, admin, 1); assert.ok(history.docs.some(doc => doc.id === first.id));
    const snapshot = await rows();
    const plan = await savePlan(payload, admin, { planKey: 'migration-plan', expectedVersion: 0, requestKey: randomUUID(), items: [planItem(publications[0].id)] });
    await approvePlan(payload, admin, { planKey: plan.planKey, revisionId: plan.id, expectedApprovalId: null, requestKey: randomUUID() });
    const runs = [];
    for (const scenarioKey of ['migration-A', 'migration-B']) {
      const revision = await saveScenario(payload, admin, { scenarioKey, expectedRevision: 0, requestKey: randomUUID(), input: upgradeScenario(scenarioFixture(publications[0].id, publications[0].id)) });
      runs.push(await prepareComparisonRun(payload, admin, { revisionId: revision.id, requestKey: randomUUID() }));
    }
    await saveComparison(payload, admin, { comparisonKey: randomUUID(), requestKey: randomUUID(), runIds: runs.map(run => run.runId) });
    await independent.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'restored.db')] });
    const restored = createClient({ url: `file:${join(directory, 'restored.db')}` });
    try {
      assert.deepEqual((await restored.execute('SELECT * FROM sales_admission_rows ORDER BY id')).rows, snapshot.sales);
      assert.deepEqual((await restored.execute('SELECT * FROM sales_admission_batches ORDER BY id')).rows, snapshot.batches);
      assert.deepEqual((await restored.execute('PRAGMA foreign_key_check')).rows, []);
    } finally { restored.close(); }
    await copyFile(join(directory, 'restored.db'), join(directory, 'migration.db'));
    const migrationClient = createClient({ url: `file:${join(directory, 'migration.db')}` });
    try {
      const legacy: Record<string, object[]> = {};
      for (const table of ['recipes', 'publications', 'plan_revisions', 'plan_approvals', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons']) legacy[table] = (await migrationClient.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
      const locks = (await migrationClient.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows;
      const args = { db: drizzle(migrationClient), payload, req: await createLocalReq({ user: admin }, payload) };
      await down(args);
      await migrationClient.execute("DELETE FROM payload_migrations WHERE name='20261202_173815_sales_admissions'");
      await migrationClient.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'pre-admission-backup.db')] });
      const backup = createClient({ url: `file:${join(directory, 'pre-admission-backup.db')}` });
      try { for (const table of Object.keys(legacy)) assert.deepEqual((await backup.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]); }
      finally { backup.close(); }
      const applied = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URI: `file:${join(directory, 'migration.db')}`, CONFIRM_DATABASE_URI: `file:${join(directory, 'migration.db')}`, VERIFIED_BACKUP_PATH: join(directory, 'pre-admission-backup.db') }, encoding: 'utf8' });
      assert.equal(applied.status, 0, applied.stdout + applied.stderr);
      for (const table of Object.keys(legacy)) assert.deepEqual((await migrationClient.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]);
      assert.deepEqual((await migrationClient.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows, locks);
      assert.equal((await migrationClient.execute('SELECT count(*) n FROM sales_admission_rows')).rows[0].n, 0);
      assert.deepEqual((await migrationClient.execute('PRAGMA foreign_key_check')).rows, []);
      await down(args); await up(args);
    } finally { migrationClient.close(); }
    assert.deepEqual(await rows(), snapshot);
  } finally { independent.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
