import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { APIError, createLocalReq, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { correctDemandRecommendation, listDemandRecommendations, readDemandRecommendation, saveDemandBaseline } from '@/features/demand-history/recommendation.service';
import { down } from '@/migrations/20261207_102018_demand_recommendations';
import type { BaselineSelection } from '@/features/demand-history/baseline';

const dates = ['2099-12-07', '2099-12-14', '2099-12-21'];
const selection: BaselineSelection = {
  sku: 'CH', locationId: 'A', zone: 'UTC', targetDate: '2099-12-28', startDate: dates[0], endDate: dates[2],
  comparableDates: dates.map(date => ({ date, verdict: 'comparable', basis: 'synthetic comparable day', sourceRef: 'fixture' })),
};
const source = (sourceVersion = '1', totals = [24, 30, 36]) => new TextEncoder().encode(JSON.stringify({
  schemaVersion: 'dem-hourly/v1', sourceId: 'synthetic', sourceVersion, locationId: 'A', zone: 'UTC',
  rows: dates.flatMap((date, index) => Array.from({ length: 24 }, (_, hour) => ({
    sku: 'CH', recordId: `${index}-${hour}`, hourStart: `${date}T${String(hour).padStart(2, '0')}:00:00+00:00`,
    soldPieces: hour === 0 ? totals[index] : 0, stockoutMinutes: 0, wastePieces: null, features: {},
  }))),
}));

const atStatus = (status: number) => (error: unknown) => error instanceof APIError && error.status === status;

test('owner-only append, retry, transaction failure and independently restored pinned history', async ({ mock }) => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-dem-'));
  process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  try {
    function run(args: string[], extra: Partial<NodeJS.ProcessEnv> = {}) {
      const result = spawnSync(process.execPath, args, { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI, ...extra }, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stdout + result.stderr);
    }
    run(['scripts/migrate.mjs']);
    const payload = await getPayload({ config: (await import('@/payload.config')).default });
    const client = createClient({ url: process.env.DATABASE_URI });
    try {
      const owner = await payload.create({ collection: 'users', data: { email: 'dem@example.invalid', password: randomUUID(), role: 'administrator' } });
      const other = await payload.create({ collection: 'users', data: { email: 'other@example.invalid', password: randomUUID(), role: 'administrator' } });
      const editor = await payload.create({ collection: 'users', data: { email: 'editor@example.invalid', password: randomUUID(), role: 'editor' } });

      // Reconstruct the prior schema on this disposable DB, with populated legacy accounts.
      await down({ db: drizzle(client), req: await createLocalReq({ user: owner }, payload), payload });
      await client.execute("DELETE FROM payload_migrations WHERE name = '20261207_102018_demand_recommendations'");
      const legacy = () => client.execute("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE '%demand%' AND tbl_name <> 'demand_recommendations' ORDER BY name");
      const schemaBefore = (await legacy()).rows;
      const usersBefore = (await client.execute('SELECT id, email, role FROM users ORDER BY id')).rows;
      const backup = join(directory, 'pre-upgrade.db');
      await client.execute({ sql: 'VACUUM INTO ?', args: [backup] });
      run(['scripts/migrate.mjs'], { VERIFIED_BACKUP_PATH: backup });
      assert.deepEqual((await legacy()).rows, schemaBefore);
      assert.deepEqual((await client.execute('SELECT id, email, role FROM users ORDER BY id')).rows, usersBefore);

      mock.timers.enable({ apis: ['Date'], now: Date.parse('2099-12-27T23:59:00Z') });
      const command = { requestKey: randomUUID(), selection: { ...selection, batches: [
        { pieces: 15, timeType: 'ready' as const, localTime: '2099-12-28T06:00:00+00:00' },
        { pieces: 15, timeType: 'ready' as const, localTime: '2099-12-28T09:00:00+00:00' },
      ] } };
      await assert.rejects(saveDemandBaseline(payload, owner, { ...command, selection: { ...selection, comparableDates: [] } }, source()), /Brak podstaw/);
      await assert.rejects(saveDemandBaseline(payload, owner, { ...command, selection: { ...selection, quantity: 999 } as BaselineSelection }, source()), { name: 'ZodError' });
      const original = await saveDemandBaseline(payload, owner, command, source());
      assert.equal(original.body.baseline.quantity, 30);
      assert.deepEqual(original.body.baseline.spread, { kind: 'empirical', min: 24, max: 36, sampleCount: 3 });
      assert.deepEqual(original.body.baseline.batchProposal, { kind: 'unconfirmed', batches: command.selection.batches });
      assert.equal(original.body.baseline.cutoffMs, Date.now());
      assert.equal(original.revision, 1);
      assert.equal(original.actorId, owner.id);
      assert.equal(original.createdAt, new Date().toISOString());
      assert.deepEqual(await saveDemandBaseline(payload, owner, { ...command, selection: { ...command.selection, comparableDates: [...selection.comparableDates].reverse() } }, source()), original);
      const { recommendationKey } = original;
      const correction = { recommendationKey, originalId: original.id, expectedHeadId: original.id, requestKey: randomUUID(), quantity: 34, reason: ' lokalne wydarzenie ' };
      await assert.rejects(correctDemandRecommendation(payload, owner, { ...correction, reason: '  ' }), { name: 'ZodError' });
      const first = await correctDemandRecommendation(payload, owner, correction);
      assert.deepEqual(first.body, { kind: 'correction', originalId: original.id, predecessorId: original.id, quantity: 34, reason: 'lokalne wydarzenie', batchProposal: { kind: 'unspecified' }, retrospective: false });
      assert.equal(first.actorId, owner.id);
      assert.equal(first.createdAt, new Date().toISOString());

      const recalc = { requestKey: randomUUID(), selection, recalculatedFromId: original.id };
      await assert.rejects(saveDemandBaseline(payload, owner, recalc, source('1', [25, 30, 36])), atStatus(409));
      await assert.rejects(saveDemandBaseline(payload, owner, { ...recalc, recalculatedFromId: first.id }, source('2')), atStatus(404));
      const recalculated = await saveDemandBaseline(payload, owner, recalc, source('2', [25, 32, 36]));
      assert.notEqual(recalculated.recommendationKey, recommendationKey);
      assert.equal(recalculated.body.recalculatedFromId, original.id);
      assert.equal(recalculated.body.baseline.quantity, 32);
      await assert.rejects(correctDemandRecommendation(payload, owner, { ...correction, requestKey: randomUUID(), originalId: recalculated.id }), atStatus(404));
      await assert.rejects(readDemandRecommendation(payload, owner, recalculated.recommendationKey, first.id), atStatus(404));
      await assert.rejects(correctDemandRecommendation(payload, owner, { ...correction, requestKey: randomUUID() }), atStatus(409));
      await assert.rejects(correctDemandRecommendation(payload, owner, { ...correction, quantity: 35 }), atStatus(409));
      assert.deepEqual((await listDemandRecommendations(payload, other)).docs, []);
      await assert.rejects(readDemandRecommendation(payload, other, recommendationKey), atStatus(404));
      await assert.rejects(correctDemandRecommendation(payload, other, correction), atStatus(404));
      await assert.rejects(saveDemandBaseline(payload, other, recalc, source('2')), atStatus(404));
      for (const actor of [null, editor]) await assert.rejects(saveDemandBaseline(payload, actor, command, source()), atStatus(403));

      const collection = 'demand-recommendations' as const;
      const doc = await payload.findByID({ collection, id: original.id, depth: 0 });
      const data = { ...doc, id: undefined, createdAt: undefined, updatedAt: undefined, requestKey: randomUUID() };
      assert.equal(Object.hasOwn(original.body.baseline.source, 'rows'), false);
      assert.equal(Object.hasOwn(original.body.baseline, 'targetFeatures'), false);
      await assert.rejects(payload.find({ collection, user: owner, overrideAccess: false }), atStatus(403));
      await assert.rejects(payload.create({ collection, user: owner, overrideAccess: false, data }), atStatus(403));
      const forged = await createLocalReq({ user: owner, context: { append: true, actor: owner.id } }, payload);
      const tx = await payload.db.beginTransaction(); assert.ok(tx); forged.transactionID = tx;
      try { await assert.rejects(payload.create({ collection, req: forged, overrideAccess: true, data }), atStatus(403)); }
      finally { await payload.db.rollbackTransaction(tx); }
      for (const overrideAccess of [false, true]) {
        await assert.rejects(payload.update({ collection, id: first.id, user: owner, overrideAccess, data: { body: {} } }), atStatus(403));
        await assert.rejects(payload.delete({ collection, id: original.id, user: owner, overrideAccess }), atStatus(403));
      }
      await assert.rejects(payload.delete({ collection: 'users', id: owner.id }), atStatus(403));

      mock.timers.setTime(Date.parse('2099-12-28T00:00:00Z'));
      assert.deepEqual(await saveDemandBaseline(payload, owner, command, source()), original);
      await assert.rejects(saveDemandBaseline(payload, owner, { ...command, requestKey: randomUUID() }, source()), /początek dnia/);
      const second = { ...correction, expectedHeadId: first.id, requestKey: randomUUID(), quantity: 33 };
      const rows = async () => (await client.execute('SELECT * FROM demand_recommendations ORDER BY id')).rows;
      const before = await rows();
      const begin = payload.db.beginTransaction;
      payload.db.beginTransaction = async () => null;
      try { await assert.rejects(correctDemandRecommendation(payload, owner, second), atStatus(503)); }
      finally { payload.db.beginTransaction = begin; }
      const hooks = payload.collections[collection].config.hooks.afterChange ??= [];
      hooks.push(() => { throw new Error('injected append fault'); });
      try { await assert.rejects(correctDemandRecommendation(payload, owner, second), atStatus(503)); }
      finally { hooks.pop(); }
      const reader = createClient({ url: process.env.DATABASE_URI });
      try {
        await reader.execute('BEGIN'); await reader.execute('SELECT id FROM demand_recommendations');
        await assert.rejects(correctDemandRecommendation(payload, owner, second), atStatus(503));
      } finally { await reader.execute('ROLLBACK'); reader.close(); }
      assert.deepEqual(await rows(), before);

      const competing = await Promise.allSettled([second, { ...second, requestKey: randomUUID(), quantity: 35 }].map(value => correctDemandRecommendation(payload, owner, value)));
      const committed = competing.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
      assert.equal(committed.length, 1);
      for (const result of competing) if (result.status === 'rejected') assert.ok(atStatus(409)(result.reason));
      assert.equal(committed[0].revision, 3);
      assert.equal(committed[0].body.retrospective, true);
      assert.equal(committed[0].body.predecessorId, first.id);
      assert.deepEqual(await correctDemandRecommendation(payload, owner, correction), first);
      const view = await readDemandRecommendation(payload, owner, recommendationKey, first.id);
      assert.deepEqual(view.original, original);
      assert.deepEqual(view.selected, first);
      assert.deepEqual(view.history.docs.map(doc => doc.revision), [3, 2, 1]);
      assert.equal(view.head.id, committed[0].id);
      assert.equal((await rows()).length, 4);
      assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);

      await client.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'restored.db')] });
      await writeFile(join(directory, 'expected.json'), JSON.stringify({ ownerId: owner.id, view, second: committed[0], rowCount: 4 }));
      run(['--import', 'tsx', 'src/tests/fixtures/demand-restore-readback.ts', join(directory, 'expected.json')], { DATABASE_URI: `file:${join(directory, 'restored.db')}` });
    } finally { mock.timers.reset(); client.close(); await payload.destroy(); }
  } finally { await rm(directory, { recursive: true, force: true }); }
});
