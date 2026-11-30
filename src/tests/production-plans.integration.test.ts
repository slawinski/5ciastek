import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { savePlan, approvePlan, readPlan, listPlans } from '@/features/production-plans/service';
import { planItem } from './fixtures/production-plans';
import { saveScenario } from '@/features/investment-scenarios/service';
import { prepareComparisonRun, saveComparison } from '@/features/investment-scenarios/comparison-service';
import { scenarioFixture } from './fixtures/investment-scenarios';
import { upgradeScenario } from '@/features/investment-scenarios/upgrade';
import { up as plansUp, down as plansDown } from '@/migrations/20261127_160015_production_plans';
import { createLocalReq } from 'payload';
import { drizzle } from 'drizzle-orm/libsql';

test('PLN immutable history, atomic approval, source access and durable recovery', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-plans-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex'); process.env.DATABASE_URI = `file:${join(directory, 'plans.db')}`;
  const migration = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
  assert.equal(migration.status, 0, migration.stdout + migration.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const independent = createClient({ url: process.env.DATABASE_URI });
  const planRows = async () => {
    const rows: Record<string, object[]> = {};
    for (const table of ['plan_revisions', 'plan_revisions_rels', 'plan_approvals']) rows[table] = (await independent.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    return rows;
  };
  try {
    const admin = await payload.create({ collection: 'users', data: { email: 'admin@example.invalid', password: randomBytes(24).toString('hex'), role: 'administrator' } });
    const baker = await payload.create({ collection: 'users', data: { email: 'baker@example.invalid', password: randomBytes(24).toString('hex'), role: 'baker' } });
    const other = await payload.create({ collection: 'users', data: { email: 'other@example.invalid', password: randomBytes(24).toString('hex'), role: 'baker' } });
    const editor = await payload.create({ collection: 'users', data: { email: 'editor@example.invalid', password: randomBytes(24).toString('hex'), role: 'editor' } });
    const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Mąka', kind: 'flour', flourType: 'pszenna' } });
    const recipe = await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Chleb', audience: 'bakers', yield: 10, standalone: true, description: 'Syntetyczna receptura', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
    const publication = (await payload.find({ collection: 'publications', user: baker, overrideAccess: false })).docs[0];
    const command = { planKey: 'p', expectedVersion: 0, requestKey: randomUUID(), items: [planItem(publication.id)] };
    const first = await savePlan(payload, baker, command);
    assert.equal(first.version, 1); assert.equal(first.body.items[0].scaled.totalGrams, '1000.000');
    assert.equal((await independent.execute('SELECT count(*) n FROM plan_revisions')).rows[0].n, 1);
    assert.equal((await savePlan(payload, baker, command)).id, first.id);
    await assert.rejects(savePlan(payload, baker, { ...command, items: [{ ...command.items[0], quantity: 30 }] }), /ponowienia/);
    const approvalCommand = { planKey: 'p', revisionId: first.id, expectedApprovalId: null, requestKey: randomUUID() };
    const approved = await approvePlan(payload, admin, approvalCommand);
    const second = await savePlan(payload, baker, { ...command, expectedVersion: 1, requestKey: randomUUID(), items: [{ ...command.items[0], quantity: 30 }] });
    assert.equal((await readPlan(payload, baker, 'p')).current?.revisionId, first.id);
    for (const changed of [{ ...approvalCommand, revisionId: second.id }, { ...approvalCommand, expectedApprovalId: approved.id }]) {
      const beforeConflict = await planRows();
      const current = (await readPlan(payload, baker, 'p')).current;
      await assert.rejects(approvePlan(payload, admin, changed), error => error instanceof APIError && error.status === 409 && error.message === 'Klucz ponowienia dotyczy innej treści.');
      assert.deepEqual(await planRows(), beforeConflict);
      assert.deepEqual((await readPlan(payload, baker, 'p')).current, current);
      assert.deepEqual(await approvePlan(payload, admin, approvalCommand), approved);
      assert.deepEqual(await planRows(), beforeConflict);
    }
    await assert.rejects(approvePlan(payload, admin, { ...approvalCommand, revisionId: second.id, requestKey: randomUUID() }), /zmieniony/);
    const nextApproval = { ...approvalCommand, revisionId: second.id, expectedApprovalId: approved.id, requestKey: randomUUID() };
    // Real busy COMMIT, not a mocked database method: a second connection holds a shared read lock.
    const reader = createClient({ url: process.env.DATABASE_URI });
    await reader.execute('BEGIN'); await reader.execute('SELECT id FROM plan_approvals');
    try { await assert.rejects(approvePlan(payload, admin, nextApproval), /potwierdzono/); }
    finally { await reader.execute('ROLLBACK'); reader.close(); }
    assert.equal((await independent.execute('SELECT count(*) n FROM plan_approvals')).rows[0].n, 1);
    assert.equal((await readPlan(payload, baker, 'p')).current?.id, approved.id);
    const hooks = payload.collections['plan-approvals'].config.hooks!.afterChange ??= [];
    hooks.push(() => { throw new Error('Injected after append'); });
    await assert.rejects(approvePlan(payload, admin, nextApproval)); hooks.pop();
    assert.equal((await independent.execute('SELECT count(*) n FROM plan_approvals')).rows[0].n, 1);
    const recovered = await approvePlan(payload, admin, nextApproval);
    assert.equal((await approvePlan(payload, admin, nextApproval)).id, recovered.id);
    assert.equal((await approvePlan(payload, admin, { ...nextApproval, requestKey: randomUUID() })).id, recovered.id);
    const beforeOldReplay = await planRows();
    assert.deepEqual(await approvePlan(payload, admin, approvalCommand), approved);
    assert.deepEqual(await planRows(), beforeOldReplay);
    assert.equal((await readPlan(payload, baker, 'p')).current?.id, recovered.id);
    assert.deepEqual((await readPlan(payload, baker, 'p')).revisions.find(row => row.id === first.id)?.body, first.body);
    await payload.update({ collection: 'recipes', id: recipe.id, user: admin, overrideAccess: false, data: { name: 'Chleb v2', publishNow: true } });
    assert.deepEqual((await readPlan(payload, baker, 'p')).revisions.find(row => row.id === first.id)?.body, first.body);
    for (const actor of [null, editor, other]) {
      await assert.rejects(savePlan(payload, actor, { ...command, expectedVersion: 2, requestKey: randomUUID() }));
      await assert.rejects(approvePlan(payload, actor, nextApproval));
      await assert.rejects(readPlan(payload, actor, 'p'));
    }
    await assert.rejects(approvePlan(payload, baker, nextApproval));
    for (const collection of ['plan-revisions', 'plan-approvals'] as const) {
      const id = collection === 'plan-revisions' ? first.id : approved.id;
      await assert.rejects(payload.create({ collection, user: admin, overrideAccess: false, context: { planAppend: true }, data: {}, draft: true }));
      await assert.rejects(payload.update({ collection, id, user: admin, overrideAccess: false, data: { planKey: 'forged' } }));
      await assert.rejects(payload.delete({ collection, id, user: admin, overrideAccess: false }));
      assert.equal((await payload.find({ collection, user: other, overrideAccess: false, depth: 3 })).totalDocs, 0);
    }
    await assert.rejects(payload.delete({ collection: 'users', id: baker.id, user: admin, overrideAccess: false }));
    await assert.rejects(savePlan(payload, baker, { ...command, expectedVersion: 2, requestKey: randomUUID(), items: [planItem(999999)] }));
    const racing = await Promise.allSettled([1, 2].map(() => savePlan(payload, baker, { ...command, expectedVersion: 2, requestKey: randomUUID() })));
    assert.equal(racing.filter(row => row.status === 'fulfilled').length, 1);
    const third = (await readPlan(payload, baker, 'p')).revisions[0];
    const competing = await Promise.allSettled([1, 2].map(() => approvePlan(payload, admin, { ...nextApproval, expectedApprovalId: recovered.id, revisionId: third.id, requestKey: randomUUID() })));
    assert.ok(competing.some(row => row.status === 'fulfilled'));
    assert.equal((await independent.execute('SELECT count(*) n FROM plan_approvals')).rows[0].n, 3);
    const writer = createClient({ url: process.env.DATABASE_URI }); await writer.execute('BEGIN IMMEDIATE');
    try { await assert.rejects(savePlan(payload, baker, { ...command, expectedVersion: 3, requestKey: randomUUID() }), /zajęty/); }
    finally { await writer.execute('ROLLBACK'); writer.close(); }
    const before = (await independent.execute('SELECT count(*) n FROM plan_revisions')).rows;
    await listPlans(payload, baker); await readPlan(payload, baker, 'p'); await readPlan(payload, baker, 'p');
    assert.deepEqual((await independent.execute('SELECT count(*) n FROM plan_revisions')).rows, before);
    // Competing different targets on one approval base: the stale target cannot win.
    const currentThird = (await readPlan(payload, admin, 'p')).current!;
    const fourth = await savePlan(payload, baker, { ...command, expectedVersion: 3, requestKey: randomUUID(), items: [{ ...command.items[0], quantity: 40 }] });
    const fifth = await savePlan(payload, baker, { ...command, expectedVersion: 4, requestKey: randomUUID(), items: [{ ...command.items[0], quantity: 50 }] });
    const contenders = await Promise.allSettled([fifth, fourth].map(target => approvePlan(payload, admin, { planKey: 'p', revisionId: target.id, expectedApprovalId: currentThird.id, requestKey: randomUUID() })));
    assert.equal(contenders.filter(result => result.status === 'fulfilled').length, 1, contenders.map(result => result.status === 'rejected' ? String(result.reason) : 'committed').join('; '));
    assert.equal((await readPlan(payload, admin, 'p')).current?.revisionId, fifth.id);
    const readHooks = payload.collections['plan-revisions'].config.hooks!.afterRead ??= [];
    let observedRead = false;
    readHooks.push(async ({ doc }) => {
      if (!observedRead) {
        observedRead = true;
        // A projection cannot interleave a newly saved/approved head between
        // its revision and receipt queries and return a mixed recipient view.
        await assert.rejects(savePlan(payload, baker, { ...command, expectedVersion: 5, requestKey: randomUUID() }), /zajęty/);
      }
      return doc;
    });
    try { assert.equal((await readPlan(payload, admin, 'p')).current?.revisionId, fifth.id); assert.equal(observedRead, true); }
    finally { readHooks.pop(); }
    const corrupt = String((await independent.execute({ sql: 'SELECT snapshot FROM publications WHERE id=?', args: [publication.id] })).rows[0].snapshot);
    await independent.execute({ sql: 'UPDATE publications SET snapshot=? WHERE id=?', args: ['{}', publication.id] });
    await assert.rejects(savePlan(payload, baker, { ...command, expectedVersion: 5, requestKey: randomUUID() }));
    await independent.execute({ sql: 'UPDATE publications SET snapshot=? WHERE id=?', args: [corrupt, publication.id] });
    const sourceHooks = payload.collections.publications.config.hooks!.beforeRead ??= [];
    sourceHooks.push(() => { throw new Error('Injected source read failure'); });
    await assert.rejects(savePlan(payload, baker, { ...command, expectedVersion: 5, requestKey: randomUUID() })); sourceHooks.pop();
    assert.equal((await independent.execute('SELECT count(*) n FROM plan_revisions')).rows[0].n, 5);
    const legacySnapshot = async () => {
      const result: Record<string, object[]> = {};
      for (const table of ['publications', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons']) result[table] = (await independent.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
      return result;
    };
    // Populate genuine scenario/comparison history before the additive migration drill.
    const runs = [];
    for (const key of ['legacy-a', 'legacy-b']) {
      const revision = await saveScenario(payload, admin, { scenarioKey: key, expectedRevision: 0, requestKey: randomUUID(), input: upgradeScenario(scenarioFixture(publication.id, publication.id)) });
      runs.push(await prepareComparisonRun(payload, admin, { revisionId: revision.id, requestKey: randomUUID() }));
    }
    await saveComparison(payload, admin, { comparisonKey: randomUUID(), requestKey: randomUUID(), runIds: runs.map(run => run.runId) });
    const legacy = await legacySnapshot();
    const plan = await readPlan(payload, admin, 'p');
    const revisionLock = await payload.create({ collection: 'payload-locked-documents', user: admin, overrideAccess: false, data: { document: { relationTo: 'plan-revisions', value: first.id }, user: { relationTo: 'users', value: admin.id } } });
    const approvalLock = await payload.create({ collection: 'payload-locked-documents', user: admin, overrideAccess: false, data: { document: { relationTo: 'plan-approvals', value: approved.id }, user: { relationTo: 'users', value: admin.id } } });
    const legacyLock = await payload.create({ collection: 'payload-locked-documents', user: admin, overrideAccess: false, data: { document: { relationTo: 'recipes', value: recipe.id }, user: { relationTo: 'users', value: admin.id } } });
    // Snapshot a consistent committed database, then reopen with a separate process.
    await independent.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'restored.db')] });
    await writeFile(join(directory, 'expected.json'), JSON.stringify({ email: admin.email, planKey: 'p', plan, legacy }));
    const restored = spawnSync(process.execPath, ['--import', 'tsx', 'src/tests/fixtures/production-plans-smoke.ts'], { env: { ...process.env, DATABASE_URI: `file:${join(directory, 'restored.db')}`, PLANS_EXPECTED: join(directory, 'expected.json') }, encoding: 'utf8' });
    assert.equal(restored.status, 0, restored.stdout + restored.stderr);
    await copyFile(join(directory, 'restored.db'), join(directory, 'migration.db'));
    const migrationClient = createClient({ url: `file:${join(directory, 'migration.db')}` });
    const migrationArgs = { db: drizzle(migrationClient), payload, req: await createLocalReq({ user: admin }, payload) };
    try {
      await migrationClient.execute('PRAGMA foreign_keys=ON');
      assert.equal((await migrationClient.execute('PRAGMA foreign_keys')).rows[0].foreign_keys, 1);
      const legacyLockRows = (await migrationClient.execute({ sql: 'SELECT * FROM payload_locked_documents WHERE id=?', args: [legacyLock.id] })).rows;
      const legacyLockRels = (await migrationClient.execute({ sql: 'SELECT id, "order", parent_id, path, recipes_id, users_id FROM payload_locked_documents_rels WHERE parent_id=? ORDER BY id', args: [legacyLock.id] })).rows;
      assert.ok(legacyLockRels.length > 0);
      const assertLocks = async () => {
        assert.deepEqual((await migrationClient.execute({ sql: 'SELECT * FROM payload_locked_documents WHERE id=?', args: [legacyLock.id] })).rows, legacyLockRows);
        assert.deepEqual((await migrationClient.execute({ sql: 'SELECT id, "order", parent_id, path, recipes_id, users_id FROM payload_locked_documents_rels WHERE parent_id=? ORDER BY id', args: [legacyLock.id] })).rows, legacyLockRels);
        assert.equal((await migrationClient.execute({ sql: 'SELECT count(*) n FROM payload_locked_documents WHERE id IN (?,?)', args: [revisionLock.id, approvalLock.id] })).rows[0].n, 0);
        assert.deepEqual((await migrationClient.execute('PRAGMA foreign_key_check')).rows, []);
        assert.equal((await migrationClient.execute('PRAGMA foreign_keys')).rows[0].foreign_keys, 1);
      };
      // This explicitly destroys only PLN records in a disposable copy.
      await plansDown(migrationArgs);
      await assertLocks();
      for (const table of Object.keys(legacy)) assert.deepEqual((await migrationClient.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]);
      assert.deepEqual((await migrationClient.execute('PRAGMA foreign_key_check')).rows, []);
      await migrationClient.execute("DELETE FROM payload_migrations WHERE name='20261127_160015_production_plans'");
      await migrationClient.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'pre-pln-backup.db')] });
      const backupClient = createClient({ url: `file:${join(directory, 'pre-pln-backup.db')}` });
      try { for (const table of Object.keys(legacy)) assert.deepEqual((await backupClient.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]); }
      finally { backupClient.close(); }
      const migrateCopy = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URI: `file:${join(directory, 'migration.db')}`, CONFIRM_DATABASE_URI: `file:${join(directory, 'migration.db')}`, VERIFIED_BACKUP_PATH: join(directory, 'pre-pln-backup.db') }, encoding: 'utf8' });
      assert.equal(migrateCopy.status, 0, migrateCopy.stdout + migrateCopy.stderr);
      await assertLocks();
      const snapshot = JSON.parse(await readFile(new URL('../migrations/20261127_160015_production_plans.json', import.meta.url), 'utf8'));
      const lockFKs = (await migrationClient.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows;
      for (const table of ['plan_revisions', 'plan_approvals']) {
        const fk = lockFKs.find(row => row.table === table)!;
        const expected = snapshot.tables.payload_locked_documents_rels.foreignKeys[`payload_locked_documents_rels_${table}_fk`];
        assert.equal(String(fk.on_delete).toLowerCase(), expected.onDelete);
        assert.equal(String(fk.on_update).toLowerCase(), expected.onUpdate);
      }
      for (const table of Object.keys(legacy)) assert.deepEqual((await migrationClient.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, legacy[table]);
      assert.equal((await migrationClient.execute('SELECT count(*) n FROM plan_revisions')).rows[0].n, 0);
      assert.deepEqual((await migrationClient.execute('PRAGMA foreign_key_check')).rows, []);
      await plansDown(migrationArgs); await plansUp(migrationArgs);
      await assertLocks();
    } finally { migrationClient.close(); }
    assert.deepEqual(await legacySnapshot(), legacy); assert.deepEqual(await readPlan(payload, admin, 'p'), plan);
    // A stored private publication must not leak after an author loses editorial access.
    const privateRecipe = await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Prywatny', audience: 'editors', yield: 1, standalone: true, description: 'Tajne', process: [{ instruction: 'Etap' }], ingredients: [{ ingredient: flour.id, mass: '1' }], publishNow: true } });
    const privatePub = (await payload.find({ collection: 'publications', user: admin, overrideAccess: false, where: { recipe: { equals: privateRecipe.id } } })).docs[0];
    const hookOwner = await payload.create({ collection: 'users', data: { email: 'hook-owner@example.invalid', password: randomBytes(24).toString('hex'), role: 'administrator' } });
    const hookPlan = await savePlan(payload, hookOwner, { ...command, planKey: 'hook-control', requestKey: randomUUID() });
    for (const collection of ['plan-revisions', 'plan-approvals'] as const) {
      for (const claim of [true, '5ciastek.plan-service-append']) {
        const beforeForgedAppend = await planRows();
        const current = (await readPlan(payload, hookOwner, hookPlan.planKey)).current;
        assert.equal(current, null);
        const req = await createLocalReq({ user: hookOwner, context: JSON.parse(JSON.stringify({ planAppend: claim })) }, payload);
        const transactionID = await payload.db.beginTransaction();
        assert.ok(transactionID != null);
        req.transactionID = transactionID;
        try {
          const attempted = collection === 'plan-revisions'
            ? payload.create({ collection, req, overrideAccess: true, depth: 0, data: {
              planKey: `forged-${randomUUID()}`, version: 1, creator: hookOwner.id, author: hookOwner.id,
              requestKey: randomUUID(), fingerprint: 'synthetic-forged-revision', schemaVersion: 1,
              body: hookPlan.body, publications: [publication.id],
            } })
            : payload.create({ collection, req, overrideAccess: true, depth: 0, data: {
              planKey: hookPlan.planKey, number: 1, revision: hookPlan.id, approver: hookOwner.id,
              requestKey: randomUUID(), fingerprint: 'synthetic-forged-approval',
            } });
          await assert.rejects(attempted, error => error instanceof APIError && error.status === 403 && error.message === 'Historia planu jest niezmienna.');
        } finally { await payload.db.rollbackTransaction(transactionID); }
        assert.deepEqual(await planRows(), beforeForgedAppend);
        assert.equal((await readPlan(payload, hookOwner, hookPlan.planKey)).current, current);
      }
    }
    const hookApproval = await approvePlan(payload, hookOwner, { planKey: hookPlan.planKey, revisionId: hookPlan.id, expectedApprovalId: null, requestKey: randomUUID() });
    const hookSuccessor = await savePlan(payload, hookOwner, { ...command, planKey: hookPlan.planKey, expectedVersion: 1, requestKey: randomUUID() });
    assert.equal(hookSuccessor.version, 2);
    assert.deepEqual((await readPlan(payload, hookOwner, hookPlan.planKey)).current, hookApproval);
    // Same owner: public approved history must not reappear when its mixed successor is denied.
    const mixedOwner = await payload.create({ collection: 'users', data: { email: 'mixed-owner@example.invalid', password: randomBytes(24).toString('hex'), role: 'administrator' } });
    const mixedCommand = { ...command, planKey: 'mixed-history', requestKey: randomUUID(), items: [{ ...planItem(publication.id), sku: 'mixed-public-v1-only' }] };
    const publicV1 = await savePlan(payload, mixedOwner, mixedCommand);
    const publicApproval = await approvePlan(payload, mixedOwner, { planKey: mixedCommand.planKey, revisionId: publicV1.id, expectedApprovalId: null, requestKey: randomUUID() });
    const mixedV2 = await savePlan(payload, mixedOwner, { ...mixedCommand, expectedVersion: 1, requestKey: randomUUID(), items: [...mixedCommand.items, { ...planItem(privatePub.id), id: 'private-item', sku: 'mixed-private-v2-only' }] });
    const mixedApproval = await approvePlan(payload, mixedOwner, { planKey: mixedCommand.planKey, revisionId: mixedV2.id, expectedApprovalId: publicApproval.id, requestKey: randomUUID() });
    const control = await savePlan(payload, mixedOwner, { ...command, planKey: 'public-control', requestKey: randomUUID() });
    const controlApproval = await approvePlan(payload, mixedOwner, { planKey: control.planKey, revisionId: control.id, expectedApprovalId: null, requestKey: randomUUID() });
    const beforeMixedReads = await planRows();
    const mixedBefore = await readPlan(payload, mixedOwner, mixedCommand.planKey);
    assert.deepEqual(mixedBefore.current, mixedApproval);
    assert.deepEqual(mixedBefore.approvals, [mixedApproval, publicApproval]);
    assert.deepEqual(mixedBefore.revisions.map(row => row.body), [mixedV2.body, publicV1.body]);
    for (const approval of [publicApproval, mixedApproval]) {
      const populated = await payload.findByID({ collection: 'plan-approvals', id: approval.id, user: mixedOwner, overrideAccess: false, depth: 5 });
      assert.equal(typeof populated.revision, 'object');
      assert.ok(typeof populated.revision === 'object' && populated.revision !== null);
      assert.equal(populated.revision.id, approval.revisionId);
      assert.deepEqual(populated.revision.body, approval.id === publicApproval.id ? publicV1.body : mixedV2.body);
    }
    await payload.update({ collection: 'users', id: mixedOwner.id, data: { role: 'baker' } });
    const mixedBaker = await payload.findByID({ collection: 'users', id: mixedOwner.id, user: admin, overrideAccess: false });
    assert.equal(mixedBaker.role, 'baker');
    const noMixedLeak = (value: object) => {
      for (const marker of [mixedCommand.planKey, 'mixed-public-v1-only', 'mixed-private-v2-only']) assert.ok(!JSON.stringify(value).includes(marker), marker);
    };
    await assert.rejects(readPlan(payload, mixedBaker, mixedCommand.planKey), error => error instanceof APIError && error.status === 404);
    const visiblePlans = await listPlans(payload, mixedBaker);
    assert.deepEqual(visiblePlans, [{ planKey: control.planKey, version: 1 }]); noMixedLeak(visiblePlans);
    assert.deepEqual((await readPlan(payload, mixedBaker, control.planKey)).current, controlApproval);
    for (const depth of [0, 5]) {
      for (const collection of ['plan-revisions', 'plan-approvals'] as const) {
        const visible = await payload.find({ collection, user: mixedBaker, overrideAccess: false, depth, pagination: false });
        assert.equal(visible.docs.length, 1); assert.equal(visible.docs[0].planKey, control.planKey); noMixedLeak(visible);
        const filtered = await payload.find({ collection, user: mixedBaker, overrideAccess: false, depth, where: { planKey: { equals: mixedCommand.planKey } } });
        assert.deepEqual(filtered.docs, []); noMixedLeak(filtered);
        for (const id of collection === 'plan-revisions' ? [publicV1.id, mixedV2.id] : [publicApproval.id, mixedApproval.id]) {
          await assert.rejects(payload.findByID({ collection, id, user: mixedBaker, overrideAccess: false, depth }), error => error instanceof APIError && [403, 404].includes(error.status));
        }
        const allowed = await payload.findByID({ collection, id: collection === 'plan-revisions' ? control.id : controlApproval.id, user: mixedBaker, overrideAccess: false, depth });
        assert.equal(allowed.planKey, control.planKey); noMixedLeak(allowed);
      }
    }
    assert.deepEqual(await readPlan(payload, admin, mixedCommand.planKey), mixedBefore);
    assert.deepEqual(await planRows(), beforeMixedReads);
    const privatePlan = await savePlan(payload, admin, { ...command, planKey: 'private', requestKey: randomUUID(), items: [planItem(privatePub.id)] });
    const downgraded = await payload.update({ collection: 'users', id: admin.id, data: { role: 'baker' } });
    await assert.rejects(readPlan(payload, downgraded, 'private'));
    await assert.rejects(payload.findByID({ collection: 'plan-revisions', id: privatePlan.id, user: downgraded, overrideAccess: false, depth: 3 }));
    assert.equal((await payload.find({ collection: 'plan-revisions', user: downgraded, overrideAccess: false, depth: 3 })).totalDocs, 0);
  } finally { independent.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
