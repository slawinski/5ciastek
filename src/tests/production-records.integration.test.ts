import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { chmod, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { APIError, createLocalReq, getPayload, handleEndpoints } from 'payload';
import { down } from '@/migrations/20261208_131929_production_records';
import type { RecorderCommand } from '@/features/production-records/schema';

const status = (code: number) => (error: unknown) => error instanceof APIError && error.status === code;
const instant = (hhmm: string) => `2026-12-08T${hhmm}:00+01:00`;
const key = (batchId: string, expectedRevision: number, time: string, requestKey: string = randomUUID()) =>
  ({ batchId, expectedRevision, occurredAt: instant(time), requestKey });
const stop = (batchId: string, expectedRevision: number, activityRunId: string) =>
  ({ ...key(batchId, expectedRevision, '09:00'), kind: 'stop_activity', payload: { activityRunId } });

test('owned SQLite migrates and stores complete scoped production commands', async t => {
  const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-production-records-'));
  const target = pathToFileURL(join(directory, 'smoke.db')).href;
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = target;
  const marker = registerHooks({ resolve: (specifier, context, next) => specifier === 'server-only'
    ? { url: 'data:text/javascript,export{}', shortCircuit: true } : next(specifier, context) });
  try {
    const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { encoding: 'utf8' });
    assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
    await chmod(join(directory, 'smoke.db'), 0o600);
    const config = (await import('@/payload.config')).default;
    const payload = await getPayload({ config });
    const { readProductionBoard, readProductionRecords, saveProductionRecord } = await import('@/features/production-records/service');
    const client = createClient({ url: target });
    try {
      await t.test('fresh migration installs both ledger tables', async () => {
        const { rows } = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('production_record_groups', 'production_record_events') ORDER BY name");
        assert.deepEqual(rows.map(row => row.name), ['production_record_events', 'production_record_groups']);
      });
      const password = randomBytes(24).toString('hex');
      const user = (role: 'administrator' | 'baker' | 'editor') => payload.create({ collection: 'users', data: {
        role, email: `${randomUUID()}@example.invalid`, password,
      } });
      const viewer = await user('administrator');
      const editor = await user('editor');
      const operator = await user('baker');
      const second = await user('baker');
      const login = async (email: string) => {
        const { token } = await payload.login({ collection: 'users', data: { email, password } });
        assert.ok(token);
        return new Headers({ cookie: `payload-token=${token}` });
      };
      const operatorHeaders = await login(operator.email);
      const secondHeaders = await login(second.email);
      const viewerHeaders = await login(viewer.email);
      const flour = await payload.create({ collection: 'ingredients', user: editor, overrideAccess: false,
        data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
      const recipeData = { name: 'Chleb syntetyczny', audience: 'bakers' as const, standalone: true, yield: 5,
        description: 'Syntetyczne', process: [{ instruction: 'Test' }], ingredients: [{ ingredient: flour.id, mass: '3000' }] };
      const recipe = await payload.create({ collection: 'recipes', user: editor, overrideAccess: false, data: { ...recipeData, publishNow: true } });
      const privateRecipe = await payload.create({ collection: 'recipes', user: editor, overrideAccess: false,
        data: { ...recipeData, audience: 'editors', publishNow: true } });
      await payload.create({ collection: 'recipes', user: editor, overrideAccess: false, data: recipeData });
      const draft = await payload.create({ collection: 'recipes', user: editor, overrideAccess: false, data: recipeData });
      const exactPublication = async (recipeId: number, version: number) => {
        const { docs: [doc] } = await payload.find({ collection: 'publications', user: editor, overrideAccess: false,
          where: { versionKey: { equals: `${recipeId}:${version}` } }, depth: 0 });
        assert.ok(doc);
        return doc;
      };
      const v1 = await exactPublication(recipe.id, 1);
      const privatePublication = await exactPublication(privateRecipe.id, 1);
      const site = 'sim-north';
      const other = 'sim-south';
      const sites = [
        { id: site, label: 'Syntetyczny Północ', publicationIds: [v1.id, privatePublication.id, draft.id], grants: [
          { accountId: operator.id, role: 'operator' }, { accountId: second.id, role: 'operator' },
          { accountId: viewer.id, role: 'viewer', batchIds: ['a'] },
        ] },
        { id: other, label: 'Syntetyczny Południe', publicationIds: [v1.id], grants: [{ accountId: operator.id, role: 'operator' }] },
      ];
      const grants = JSON.stringify(sites);
      process.env.PRODUCTION_RECORDS_GRANTS = grants;
      const read = (batchId?: string) => readProductionRecords(operatorHeaders, site, batchId);
      const save = (command: unknown) => saveProductionRecord(operatorHeaders, site, command);
      const create = (batchId: string, requestKey = 'same-key', publicationId = v1.id) => ({
        ...key(batchId, 0, '08:00', requestKey), kind: 'create_batch', payload: { publicationId: String(publicationId), plannedPieces: 20 },
      });
      const start = (batchId: string, activityRunId: string) => ({ ...key(batchId, 1, '08:00'), kind: 'start_activity',
        payload: { activityRunId, kind: 'phase', classification: 'passive', name: 'Autolyse' } });
      const transition = { ...key('a', 2, '08:45', 'transition'), kind: 'transition_phase', payload: {
        activityRunId: 'auto', next: { activityRunId: 'bulk', name: 'Bulk', classification: 'passive' },
      } };
      const ledger = async () => ({
        groups: (await client.execute('SELECT * FROM production_record_groups ORDER BY site_id, first_sequence')).rows,
        events: (await client.execute('SELECT * FROM production_record_events ORDER BY site_id, sequence')).rows,
      });
      const groupSlug = 'production-record-groups' as const;
      const eventSlug = 'production-record-events' as const;

      await t.test('pins v1, separates actor/site keys, and reads only the batch grant', async () => {
        const first = await save(create('a'));
        assert.deepEqual([first.firstSequence, first.lastSequence, first.batchRevision], [1, 1, 1]);
        assert.equal((await saveProductionRecord(secondHeaders, site, create('b'))).firstSequence, 2);
        assert.equal((await saveProductionRecord(operatorHeaders, other, create('south-only'))).firstSequence, 1);
        await payload.update({ collection: 'recipes', id: recipe.id, user: editor, overrideAccess: false,
          data: { ...recipeData, name: 'Syntetyczny v2', yield: 10, publishNow: true } });
        const v2 = await exactPublication(recipe.id, 2);
        assert.ok(!sites[0].publicationIds.includes(v2.id));
        const before = await ledger();
        const view = await readProductionRecords(viewerHeaders, site);
        assert.equal(view.view.canWrite, false);
        assert.deepEqual(view.view.batches.map(batch => batch.batchId), ['a']);
        assert.deepEqual(view.view.batches[0].plan, { publication: { id: String(v1.id), versionKey: v1.versionKey,
          label: recipeData.name }, plannedPieces: 20, plannedGrams: '12000.000' });
        assert.equal(view.readPoint.lastCompletePosition, 2);
        assert.equal('sequence' in view.view.batches[0].history[0], false);
        assert.equal('actorId' in view.view.batches[0].history[0], false);
        assert.deepEqual(await ledger(), before);
        const foreignPublication = structuredClone(sites);
        foreignPublication[1].publicationIds.push(v2.id);
        process.env.PRODUCTION_RECORDS_GRANTS = JSON.stringify(foreignPublication);
        try { await assert.rejects(save(create('wrong-publication', 'foreign', v2.id)), status(403)); }
        finally { process.env.PRODUCTION_RECORDS_GRANTS = grants; }
        await assert.rejects(save(create('wrong-audience', 'private', privatePublication.id)), status(403));
        await assert.rejects(save(create('draft', 'draft', draft.id)), status(403));
        // A retry is still authorized for the same batch, but must not reload the publication.
        const hooks = payload.collections.publications.config.hooks!.beforeOperation ??= [];
        hooks.push(({ req }) => {
          if (req.transactionID !== undefined) throw new Error('receipt replay hit transactional publication resolution');
        });
        try { assert.deepEqual(await save(create('a')), first); } finally { hooks.pop(); }
        assert.deepEqual(await ledger(), before);
      });

      await t.test('first-event fault rolls back receipt and transition; retry survives a lost reply', async () => {
        await save(start('a', 'auto'));
        const before = await ledger();
        const hooks = payload.collections[eventSlug].config.hooks!.afterChange ??= [];
        let verifiedStage = false;
        hooks.push(async ({ req, doc }) => {
          assert.ok(req.transactionID && payload.db.sessions?.[String(req.transactionID)]);
          assert.equal(doc.sequence, 4);
          const staged = await payload.find({ req, collection: eventSlug, depth: 0, overrideAccess: false,
            where: { eventId: { equals: doc.eventId } } });
          assert.deepEqual(staged.docs.map(row => row.sequence), [4]);
          // A separate connection sees the old commit, not the staged first event or group.
          assert.deepEqual(await ledger(), before);
          await assert.rejects(read('a'), status(503));
          verifiedStage = true;
          throw new Error('fault after first transition event insert');
        });
        try { await assert.rejects(save(transition), status(503)); } finally { hooks.pop(); }
        assert.ok(verifiedStage);
        assert.deepEqual(await ledger(), before);
        assert.equal((await read('a')).readPoint.lastCompletePosition, 3);
        assert.equal((await read('a')).view.batches[0].revision, 2);
        assert.deepEqual(Object.keys(payload.db.sessions ?? {}), []);
        const commit = payload.db.commitTransaction;
        payload.db.commitTransaction = async id => { await commit(id); throw new Error('lost commit response'); };
        try { await assert.rejects(save(transition), status(503)); } finally { payload.db.commitTransaction = commit; }
        const after = await ledger();
        const row = after.groups.find(row => row.request_key === 'transition');
        assert.ok(row);
        const events = after.events.filter(event => event.group_id === row.id);
        assert.deepEqual(events.map(event => event.sequence), [4, 5]);
        assert.deepEqual(events.map(event => JSON.parse(String(event.body)).occurredAt), [instant('08:45'), instant('08:45')]);
        const confirm = (await read('a')).view.batches[0];
        assert.deepEqual(confirm.history.slice(-2).map(event => event.type), ['activity_completed', 'activity_started']);
        assert.equal(confirm.activities[0].elapsedMinutes, 45);
        assert.equal(confirm.labor.closedPersonMinutes, 0);
        assert.notEqual(confirm.history.at(-1)?.recordedAt, instant('08:45'));
        const stored = JSON.parse(String(row.receipt));
        assert.deepEqual(stored.eventIds, events.map(event => event.event_id));
        assert.deepEqual(await save(transition), stored);
        await assert.rejects(save({ ...transition, occurredAt: instant('08:46') }), status(409));
        assert.deepEqual(await ledger(), after);
      });

      await t.test('a held writer is retryable; same batch conflicts but an independent batch commits', async () => {
        await save(start('b', 'b-phase'));
        async function heldRace(first: unknown, contender: unknown) {
          const hooks = payload.collections[eventSlug].config.hooks!.afterChange ??= [];
          let resumed!: () => void;
          let staged!: () => void;
          const hold = new Promise<void>(resolve => { resumed = resolve; });
          const entered = new Promise<void>(resolve => { staged = resolve; });
          const before = await ledger();
          hooks.push(async () => { staged(); await hold; });
          const writing = save(first);
          try {
            await Promise.race([entered, writing]);
            assert.deepEqual(await ledger(), before);
            await assert.rejects(saveProductionRecord(secondHeaders, site, contender), status(503));
          } finally { resumed(); hooks.pop(); await writing; }
          return writing;
        }
        const competingStop = stop('a', 3, 'bulk');
        const winner = await heldRace(stop('a', 3, 'bulk'), competingStop);
        assert.equal(winner.firstSequence, 7);
        await assert.rejects(saveProductionRecord(secondHeaders, site, competingStop), status(409));
        assert.equal((await read()).readPoint.lastCompletePosition, 7);
        const transitionRow = (await ledger()).groups.find(row => row.request_key === 'transition');
        assert.deepEqual(await save(transition), JSON.parse(String(transitionRow?.receipt)));

        const nextOnA = { ...start('a', 'next'), expectedRevision: 4 };
        const stopB = stop('b', 2, 'b-phase');
        const a = await heldRace(nextOnA, stopB);
        const b = await saveProductionRecord(secondHeaders, site, stopB);
        assert.deepEqual([a.firstSequence, b.firstSequence, a.batchRevision, b.batchRevision], [8, 9, 5, 3]);
        const { events, groups } = await ledger();
        assert.deepEqual(events.filter(row => row.site_id === site).map(row => row.sequence), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
        assert.deepEqual(events.filter(row => row.site_id === other).map(row => row.sequence), [1]);
        assert.deepEqual(groups.filter(row => row.site_id === site && row.batch_id === 'b').map(row => row.batch_revision), [1, 2, 3]);
      });

      await t.test('denies foreign scope, changed grants/roles and direct REST/Local API operations', async () => {
        const before = await ledger();
        await assert.rejects(readProductionRecords(new Headers(), site), status(403));
        await assert.rejects(readProductionRecords(viewerHeaders, other), status(403));
        await assert.rejects(readProductionRecords(secondHeaders, other), status(403));
        await assert.rejects(readProductionRecords(viewerHeaders, site, 'b'), status(403));
        await assert.rejects(read('south-only'), status(403));
        const southPoint = (await readProductionRecords(operatorHeaders, other, 'south-only')).readPoint;
        await assert.rejects(readProductionRecords(viewerHeaders, site, JSON.stringify(southPoint)), status(403));
        await assert.rejects(saveProductionRecord(viewerHeaders, site, transition), status(403));
        await assert.rejects(save({ ...transition, batchId: 'south-only' }), status(403));
        await assert.rejects(save({ ...transition, source: 'simulation' }), status(400));
        await assert.rejects(save({ ...transition, kind: 'import' }), status(400));
        await assert.rejects(save({ ...transition, actorId: String(second.id) }), status(400));

        const restricted = structuredClone(sites);
        restricted[0].grants[0] = { accountId: operator.id, role: 'operator', batchIds: ['b'] };
        process.env.PRODUCTION_RECORDS_GRANTS = JSON.stringify(restricted);
        try {
          await assert.rejects(read('a'), status(403));
          await assert.rejects(save(transition), status(403));
          await assert.rejects(save({ ...transition, batchId: 'b' }), status(403));
        } finally { process.env.PRODUCTION_RECORDS_GRANTS = grants; }
        const begin = payload.db.beginTransaction;
        payload.db.beginTransaction = async () => {
          await client.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: ['editor', operator.id] });
          return begin();
        };
        try { await assert.rejects(save(transition), status(403)); }
        finally {
          payload.db.beginTransaction = begin;
          await client.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: ['baker', operator.id] });
        }

        for (const [collection, rows] of [[groupSlug, before.groups], [eventSlug, before.events]] as const) {
          const id = Number(rows[0].id);
          for (const [account, headers] of [[operator, operatorHeaders], [viewer, viewerHeaders]] as const) {
            for (const overrideAccess of [false, true]) {
              const options = { collection, user: account, overrideAccess, context: { productionRecords: {} } };
              await assert.rejects(payload.find(options), status(403));
              await assert.rejects(payload.findByID({ ...options, id }), status(403));
              await assert.rejects(payload.count(options), status(403));
              await assert.rejects(payload.create({ ...options, data: {} as never }), status(403));
              await assert.rejects(payload.update({ ...options, id, data: { batchId: 'b' } }), status(403));
              await assert.rejects(payload.delete({ ...options, id }), status(403));
            }
            for (const [method, suffix] of [['GET', ''], ['GET', `/${id}`], ['POST', ''], ['PATCH', `/${id}`], ['DELETE', `/${id}`]]) {
              const requestHeaders = new Headers(headers);
              requestHeaders.set('content-type', 'application/json');
              const request = new Request(`http://localhost/api/${collection}${suffix}`, { method, headers: requestHeaders,
                body: method === 'POST' || method === 'PATCH' ? '{}' : undefined });
              const response = await handleEndpoints({ config, request });
              assert.equal(response.status, 403, `${method} ${collection}${suffix}: ${await response.text()}`);
            }
          }
        }
        assert.deepEqual(await ledger(), before);
      });

      await t.test('unconfirmed target, missing and closed transaction sessions fail without fallback', async () => {
        const before = await ledger();
        const otherDirectory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-production-records-'));
        try {
          delete process.env.CONFIRM_DATABASE_URI;
          await assert.rejects(read(), status(403));
          const otherPath = join(otherDirectory, 'smoke.db');
          await writeFile(otherPath, '', { flag: 'wx', mode: 0o600 });
          process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = pathToFileURL(otherPath).href;
          await assert.rejects(save(transition), status(403));
        } finally {
          process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = target;
          await rm(otherDirectory, { recursive: true, force: true });
        }
        const begin = payload.db.beginTransaction;
        payload.db.beginTransaction = async () => 'missing-session';
        try {
          await assert.rejects(read(), status(503));
          await assert.rejects(save(stop('a', 5, 'next')), status(503));
        } finally { payload.db.beginTransaction = begin; }

        const hooks = payload.collections[groupSlug].config.hooks!.afterChange ??= [];
        let closed = false;
        hooks.push(async ({ req }) => {
          const id = await req.transactionID;
          assert.ok(id);
          await payload.db.rollbackTransaction(id);
          closed = true;
        });
        try { await assert.rejects(save(stop('a', 5, 'next')), status(503)); } finally { hooks.pop(); }
        assert.ok(closed);
        assert.deepEqual(await ledger(), before);
        assert.deepEqual(Object.keys(payload.db.sessions ?? {}), []);
      });

      await t.test('rejects unknown versions and incomplete history rather than projecting a partial view', async () => {
        await client.execute("UPDATE production_record_groups SET schema_version = 99 WHERE request_key = 'transition'");
        try { await assert.rejects(read('a'), status(503)); } finally {
          await client.execute("UPDATE production_record_groups SET schema_version = 1 WHERE request_key = 'transition'");
        }
        const event = (await ledger()).events.find(row => row.site_id === site && row.sequence === 5);
        assert.ok(event);
        await client.execute({ sql: 'UPDATE production_record_events SET body = ? WHERE id = ?', args: ['{}', event.id] });
        try { await assert.rejects(read('a'), status(503)); } finally {
          await client.execute({ sql: 'UPDATE production_record_events SET body = ? WHERE id = ?', args: [event.body, event.id] });
        }
        assert.equal((await read('a')).view.batches[0].revision, 5);
      });

      await t.test('persists nested work and count segments without deriving attendance, transfer or yield', async () => {
        const startWork = (activityRunId: string, name: string, revision: number, time: string) => ({
          ...key('a', revision, time), kind: 'start_activity', payload: { activityRunId, kind: 'task', classification: 'active', name },
        });
        const stopWork = (activityRunId: string, revision: number, time: string) => ({
          ...key('a', revision, time), kind: 'stop_activity', payload: { activityRunId },
        });
        await save(startWork('fold', 'Składanie', 5, '09:30'));
        await save(stopWork('fold', 6, '09:35'));
        const folded = (await read('a')).view.batches[0];
        assert.equal(folded.activities.find(run => run.activityRunId === 'next')?.status, 'active');
        assert.equal(folded.labor.closedPersonMinutes, 5);
        const shape = startWork('shape', 'Formowanie', 7, '11:40');
        const receipt = await save(shape);
        const count = { ...key('a', 8, '11:50'), kind: 'change_worker_count', payload: { activityRunId: 'shape', workerCount: 2 } };
        await save(count);
        const before = await ledger();
        await assert.rejects(save({ ...count, ...key('a', 9, '11:55'), payload: { ...count.payload, workerCount: -1 } }), status(400));
        await assert.rejects(save(stopWork('shape', 9, '11:49')), status(409));
        assert.deepEqual(await save(shape), receipt);
        assert.deepEqual(await ledger(), before);
        await save(stopWork('shape', 9, '12:10'));
        const card = (await read('a')).view.batches[0];
        const shaped = card.activities.find(run => run.activityRunId === 'shape');
        assert.equal(shaped?.closedPersonMinutes, 50);
        assert.deepEqual(shaped?.segments, [
          { startedAt: instant('11:40'), endedAt: instant('11:50'), workerCount: 1 },
          { startedAt: instant('11:50'), endedAt: instant('12:10'), workerCount: 2 },
        ]);
        assert.deepEqual(card.labor, { basis: 'declared', allocation: 'unreconciled', closedPersonMinutes: 55 });
        assert.deepEqual(card.observation, { actualYield: null, equipment: null, transfers: null, conditions: null });
      });

      await t.test('discards an active batch atomically, retaining exact measured loss and retry receipts', async () => {
        const batchId = 'outcome-discard';
        await save(create(batchId, 'open-discard'));
        const phase = start(batchId, 'discard-phase');
        const phaseReceipt = await save(phase);
        await save({ ...key(batchId, 2, '08:05'), kind: 'record_measurement', payload: { kind: 'input_mass', value: '20000' } });
        const loss = { ...key(batchId, 3, '08:10'), kind: 'record_measurement',
          payload: { kind: 'dough_loss', value: '180', activityRunId: 'discard-phase', reason: 'Dzielenie', location: 'Stół' } };
        await save(loss);
        const command = { ...key(batchId, 4, '08:20'), kind: 'discard_batch',
          payload: { reason: 'Próba syntetyczna', quantity: { unit: 'g', value: '18000' } } };
        const before = await ledger();
        const active = (await read(batchId)).view.batches[0];
        assert.equal(active.status, 'active');
        assert.deepEqual(active.outcome, { usablePieces: null, measuredLossGrams: '180.000', lossPercent: null, lossIncomplete: true });
        await assert.rejects(save({ ...command, expectedRevision: 3 }), status(409));
        await assert.rejects(save({ ...command, occurredAt: instant('08:09') }), status(409));
        const hooks = payload.collections[eventSlug].config.hooks!.afterChange ??= [];
        let staged = false;
        hooks.push(async ({ req, doc }) => {
          assert.ok(req.transactionID);
          assert.equal(doc.batchId, batchId);
          assert.deepEqual(await ledger(), before);
          staged = true;
          throw new Error('fault after terminal event insert');
        });
        try { await assert.rejects(save(command), status(503)); } finally { hooks.pop(); }
        assert.ok(staged);
        assert.deepEqual(await ledger(), before);
        assert.equal((await read(batchId)).view.batches[0].status, 'active');

        const receipt = await save(command);
        assert.equal(receipt.eventIds.length, 1);
        assert.equal(receipt.batchRevision, 5);
        const card = (await read(batchId)).view.batches[0];
        assert.equal(card.status, 'discarded');
        assert.deepEqual(card.outcome, { usablePieces: null, measuredLossGrams: '18180.000', lossPercent: '90.9', lossIncomplete: false });
        assert.deepEqual(card.activities.map(run => [run.status, run.endedAt]), [['completed', instant('08:20')]]);
        const [measured, discarded] = card.history.slice(-2);
        assert.equal(measured.type, 'measurement_recorded');
        assert.deepEqual(measured.payload, loss.payload);
        assert.equal(discarded.type, 'batch_discarded');
        assert.deepEqual(discarded.payload, command.payload);
        assert.equal(discarded.source, 'manual');
        const committed = await ledger();
        assert.deepEqual(await save(phase), phaseReceipt);
        assert.deepEqual(await save({ ...command, payload: { quantity: { value: '18000', unit: 'g' }, reason: command.payload.reason } }), receipt);
        await assert.rejects(save({ ...command, payload: { ...command.payload, reason: 'Inny powód' } }), status(409));
        await assert.rejects(save({ ...start(batchId, 'new-phase'), expectedRevision: 5 }), status(409));
        assert.deepEqual(await ledger(), committed);
      });

      await t.test('persists zero usable pieces without inventing gram loss from missing pieces', async () => {
        const batchId = 'outcome-finish';
        await save(create(batchId, 'open-finish'));
        await save({ ...key(batchId, 1, '08:05'), kind: 'record_measurement', payload: { kind: 'input_mass', value: '18180' } });
        await save({ ...key(batchId, 2, '08:10'), kind: 'record_measurement', payload: { kind: 'dough_loss', value: '180' } });
        const command = { ...key(batchId, 3, '09:00'), kind: 'finish_batch', payload: { beforeBake: 20, afterBake: 19, usable: 0 } };
        const receipt = await save(command);
        const card = (await read(batchId)).view.batches[0];
        assert.equal(card.status, 'finished');
        assert.deepEqual(card.outcome, { usablePieces: 0, measuredLossGrams: '180.000', lossPercent: null, lossIncomplete: true });
        assert.deepEqual(card.history.at(-1)?.payload, command.payload);
        assert.deepEqual(await save(command), receipt);
      });

      await t.test('persists and retries one-tap guided batch startup in a single group', async () => {
        const batchId = 'guided-batch';
        const launch = { ...create(batchId, 'open-guided'), kind: 'start_guided_batch' };
        const receipt = await save(launch);
        assert.equal(receipt.eventIds.length, 2);
        assert.deepEqual(await save(launch), receipt);
        const [card] = (await read(batchId)).view.batches;
        assert.equal(card.activities.length, 1);
        assert.equal(card.status, 'active');
      });

      await t.test('freezes mixed portions from the authorized publication without recording an outcome', async () => {
        const formats = [{ id: 'roll', name: 'Bułki', doughGrams: '60', dividerCapacity: 30 },
          { id: 'toast', name: 'Tostowy', doughGrams: '3200' }];
        const formatted = await payload.create({ collection: 'recipes', user: editor, overrideAccess: false,
          data: { ...recipeData, name: 'Brioche testowe', formats, publishNow: true } });
        const publication = await exactPublication(formatted.id, 1);
        const allowed = structuredClone(sites);
        allowed[0].publicationIds.push(publication.id);
        process.env.PRODUCTION_RECORDS_GRANTS = JSON.stringify(allowed);
        try {
          const batchId = 'mixed-portions';
          const portions = [{ formatId: 'roll', pieces: 55, division: 'extra-cycle' },
            { formatId: 'toast', pieces: 1, division: 'manual-remainder' }];
          const command = { ...create(batchId, 'mixed-portions', publication.id), kind: 'start_guided_batch',
            payload: { publicationId: String(publication.id), plannedPieces: 56, portions } };
          const before = await ledger();
          await assert.rejects(saveProductionRecord(operatorHeaders, other, command), status(403));
          await assert.rejects(saveProductionRecord(viewerHeaders, site, command), status(403));
          for (const kind of ['create_batch', 'start_guided_batch']) {
            await assert.rejects(save({ ...command, kind, payload: { publicationId: String(publication.id), plannedPieces: 56 } }), status(400));
          }
          await assert.rejects(save({ ...command, payload: { ...command.payload, plannedGrams: '1.000' } }), status(400));
          await assert.rejects(save({ ...command, payload: { ...command.payload, plannedPieces: 61 } }), status(400));
          await assert.rejects(save({ ...command, payload: { ...command.payload,
            portions: [{ ...portions[0], formatId: 'unknown' }, portions[1]] } }), status(400));
          assert.deepEqual(await ledger(), before);

          const receipt = await save(command);
          await payload.update({ collection: 'recipes', id: formatted.id, user: editor, overrideAccess: false,
            data: { formats: [{ ...formats[0], doughGrams: '120' }, formats[1]], publishNow: true } });
          assert.deepEqual(await save(command), receipt);
          await assert.rejects(save({ ...command, payload: { ...command.payload,
            portions: [{ ...portions[0], division: 'manual-remainder' }, portions[1]] } }), status(409));
          const [card] = (await read(batchId)).view.batches;
          assert.equal(card.plan.plannedGrams, '6800.000');
          assert.equal(card.plan.plannedPieces, 56);
          assert.deepEqual(card.plan.portionPlan, { plannedPieces: 56, totalGrams: '6800.000', rows: [
            { ...portions[0], name: 'Bułki', doughGrams: '60', dividerCapacity: 30, cycles: 2, manualPieces: 0, excessPieces: 5, excessGrams: '300.000' },
            { ...portions[1], name: 'Tostowy', doughGrams: '3200', cycles: 0, manualPieces: 1, excessPieces: 0, excessGrams: '0.000' },
          ] });
          assert.equal(card.guided?.pieces, null);
          assert.equal(card.outcome.measuredLossGrams, null);
          assert.deepEqual(card.history.map(event => event.type), ['batch_created', 'activity_started']);
        } finally { process.env.PRODUCTION_RECORDS_GRANTS = grants; }
      });

      await t.test('additive migration preserves an owned baseline copy with publications and protected rows', async () => {
        const snapshot = async (name: string) => JSON.parse(await readFile(`src/migrations/${name}.json`, 'utf8')).tables;
        const baseline = await snapshot('20261207_150143_kopiec_intelligence');
        const { production_record_groups: groups, production_record_events: events, ...retained } =
          await snapshot('20261208_131929_production_records');
        assert.ok(groups && events);
        assert.deepEqual(retained, baseline);
        const copyPath = join(directory, 'baseline-copy.db');
        await client.execute({ sql: 'VACUUM INTO ?', args: [copyPath] });
        const copy = createClient({ url: pathToFileURL(copyPath).href });
        try {
          // Materialize the immediately preceding schema, leaving populated existing rows on the copy.
          const args = { db: drizzle(copy), payload, req: await createLocalReq({}, payload) };
          await down(args);
          const migration = '20261208_131929_production_records';
          await copy.execute({ sql: 'DELETE FROM payload_migrations WHERE name = ?', args: [migration] });
          const backupPath = join(directory, 'verified-baseline.db');
          await copy.execute({ sql: 'VACUUM INTO ?', args: [backupPath] });
          const backup = createClient({ url: pathToFileURL(backupPath).href });
          try { assert.equal((await backup.execute('PRAGMA quick_check')).rows[0].quick_check, 'ok'); }
          finally { backup.close(); }
          const legacy = () => Promise.all([
            copy.execute("SELECT name, sql FROM sqlite_master WHERE tbl_name NOT LIKE 'production_record_%' ORDER BY name"),
            copy.execute('SELECT * FROM publications ORDER BY id'),
            copy.execute('SELECT * FROM users ORDER BY id'),
            copy.execute('SELECT * FROM recipes ORDER BY id'),
          ]).then(results => results.map(({ rows }) => rows));
          const before = await legacy();
          assert.ok(before.slice(1).every(rows => rows.length));
          const copyTarget = pathToFileURL(copyPath).href;
          const upgraded = spawnSync(process.execPath, ['scripts/migrate.mjs'], { encoding: 'utf8', env: { ...process.env,
            DATABASE_URI: copyTarget, CONFIRM_DATABASE_URI: copyTarget, VERIFIED_BACKUP_PATH: backupPath } });
          assert.equal(upgraded.status, 0, upgraded.stdout + upgraded.stderr);
          assert.deepEqual(await legacy(), before);
          assert.deepEqual((await copy.execute('PRAGMA foreign_key_check')).rows, []);
          assert.equal((await copy.execute('SELECT COUNT(*) AS n FROM production_record_events')).rows[0].n, 0);
          assert.equal((await copy.execute('PRAGMA index_list(production_record_groups)')).rows.filter(row => row.unique === 1).length, 5);
        } finally { copy.close(); }
      });
      await t.test('catalog sites accept new publications for a granted administrator and exclude archived or private recipes', async () => {
        const catalogSites = [{ ...sites[0], publicationIds: 'catalog', grants: [{ accountId: viewer.id, role: 'admin-operator' }] }, sites[1]];
        process.env.PRODUCTION_RECORDS_GRANTS = JSON.stringify(catalogSites);
        try {
          const v2 = await exactPublication(recipe.id, 2);
          const createAsAdmin = (batchId: string, publicationId: number) => saveProductionRecord(viewerHeaders, site, create(batchId, batchId, publicationId));
          const receipt = await createAsAdmin('catalog-v2', v2.id);
          assert.equal(receipt.batchRevision, 1);
          assert.equal((await readProductionRecords(viewerHeaders, site, 'catalog-v2')).view.batches[0].plan.publication.id, String(v2.id));
          await assert.rejects(createAsAdmin('catalog-private', privatePublication.id), status(403));
          await assert.rejects(saveProductionRecord(viewerHeaders, other, create('catalog-foreign')), status(403));
          await payload.update({ collection: 'recipes', id: recipe.id, user: viewer, overrideAccess: false, data: { archived: true } });
          try {
            await assert.rejects(createAsAdmin('catalog-archived', v2.id), status(403));
            assert.deepEqual(await createAsAdmin('catalog-v2', v2.id), receipt);
          } finally {
            await payload.update({ collection: 'recipes', id: recipe.id, user: viewer, overrideAccess: false, data: { archived: false } });
          }
        } finally { process.env.PRODUCTION_RECORDS_GRANTS = grants; }
      });
      await t.test('uses the reviewed profile revision at baking start and keeps it after a CMS edit', async () => {
        process.env.PRODUCTION_RECORDS_GRANTS = JSON.stringify([{ ...sites[0], publicationIds: 'catalog',
          grants: [{ accountId: viewer.id, role: 'admin-operator' }] }, sites[1]]);
        try {
          const profile = await payload.create({ collection: 'baking-profiles', user: viewer, overrideAccess: false,
            data: { name: 'Wypiek testowy', revision: 1, steps: [{ temperatureC: 230, minutes: 15 }] } });
          const updated = await payload.update({ collection: 'recipes', id: recipe.id, user: viewer, overrideAccess: false,
            data: { bakingProfile: profile.id, publishNow: true } });
          const published = await exactPublication(recipe.id, updated.publicationNumber!);
          const batchId = 'profile-bake';
          const save = (command: RecorderCommand) => saveProductionRecord(viewerHeaders, site, command);
          const read = () => readProductionRecords(viewerHeaders, site, batchId);
          let receipt = await save({ ...create(batchId, 'profile-start', published.id), kind: 'start_guided_batch' });
          const envelope = (requestKey: string) => ({ batchId, requestKey, expectedRevision: receipt.batchRevision, occurredAt: new Date().toISOString() });
          const plan = (await read()).view.batches[0].plan;
          for (let i = 1; i < (plan.guidedStages?.length ?? 0); i++) {
            receipt = await save({ ...envelope(`profile-advance-${i}`), kind: 'advance_guided', payload: {} });
          }
          receipt = await save({ ...envelope('profile-retard'), kind: 'retard_batch', payload: {} });
          assert.equal((await read()).view.bakingProfilePreview?.revision, 1);
          await payload.update({ collection: 'baking-profiles', id: profile.id, user: viewer, overrideAccess: false,
            data: { steps: [{ temperatureC: 225 }] } });
          const resume = { ...envelope('profile-resume'), kind: 'resume_guided_batch' as const };
          await assert.rejects(save({ ...resume, payload: { profileRevision: 1 } }), status(409));
          const refreshed = (await read()).view.bakingProfilePreview;
          assert.equal(refreshed?.revision, 2);
          const accepted = { ...resume, payload: { profileRevision: refreshed?.revision } };
          receipt = await save(accepted);
          await payload.update({ collection: 'baking-profiles', id: profile.id, user: viewer, overrideAccess: false,
            data: { steps: [{ temperatureC: 215 }] } });
          assert.deepEqual(await save(accepted), receipt);
          const activity = (await read()).view.batches[0].activities.at(-1)!;
          assert.equal(activity.bakingProfile?.revision, 2);
          assert.equal(activity.bakingProfile.steps[0].temperatureC, 225);
          const note = { ...envelope('profile-note'), kind: 'record_baking_note' as const,
            payload: { activityRunId: activity.activityRunId, note: 'Dopiek 4 min dłużej' } };
          receipt = await save(note);
          assert.equal((await read()).view.batches[0].history.at(-1)?.type, 'baking_note_recorded');
          receipt = await save({ ...envelope('profile-cooling'), kind: 'advance_guided', payload: {} });
          await assert.rejects(save({ ...note, ...envelope('profile-late-note') }), status(409));
          assert.equal((await read()).view.batches[0].activities.find(run => run.activityRunId === activity.activityRunId)?.bakingProfile?.revision, 2);
        } finally { process.env.PRODUCTION_RECORDS_GRANTS = grants; }
      });
      await t.test('reconstructs Warsaw days by occurrence, with scoped reads and no ledger changes', async () => {
        const batchId = 'calendar-bread';
        let receipt = await save({ ...create(batchId, 'calendar-start'), kind: 'start_guided_batch', occurredAt: '2025-12-10T08:00:00+01:00' });
        const advance = async (kind: 'advance_guided' | 'retard_batch' | 'resume_guided_batch' | 'complete_guided_batch', occurredAt: string) => {
          receipt = await save({ batchId, requestKey: randomUUID(), expectedRevision: receipt.batchRevision, kind, occurredAt, payload: {} });
        };
        const { plan } = (await read(batchId)).view.batches[0];
        for (let i = 1; i < plan.guidedStages!.length; i++) await advance('advance_guided', '2025-12-10T09:00:00+01:00');
        await advance('retard_batch', '2025-12-10T10:00:00+01:00');
        await save({ ...create('calendar-discard', 'calendar-discard'), occurredAt: '2025-12-11T09:00:00+01:00' });
        await save({ ...create('calendar-rolls', 'calendar-rolls'), occurredAt: '2025-12-11T12:00:00+01:00' });
        await save({ ...key('calendar-rolls', 1, '08:00'), kind: 'finish_batch', occurredAt: '2025-12-11T23:59:59.999+01:00', payload: { usable: 20 } });
        await advance('resume_guided_batch', '2025-12-12T00:00:00+01:00');
        await advance('advance_guided', '2025-12-12T01:00:00+01:00');
        await advance('complete_guided_batch', '2025-12-12T02:00:00+01:00');
        await save({ ...key('calendar-discard', 1, '08:00'), kind: 'discard_batch', occurredAt: '2025-12-11T11:00:00+01:00', payload: { reason: 'Próba' } });

        const before = await ledger();
        const thursday = await readProductionBoard(operatorHeaders, site, '2025-12-11');
        assert.deepEqual(thursday.view.batches.map(({ batchId, status }) => [batchId, status]), [
          ['calendar-bread', 'retarded'], ['calendar-rolls', 'finished'], ['calendar-discard', 'discarded'],
        ]);
        assert.equal(thursday.view.canWrite, false);
        assert.ok(!('history' in thursday.view.batches[0]) && !('plan' in thursday.view.batches[0]));
        const friday = await readProductionBoard(operatorHeaders, site, '2025-12-12');
        assert.deepEqual(friday.view.batches.map(batch => batch.batchId), ['calendar-bread']);
        assert.equal(friday.view.batches[0].closedAt, '2025-12-12T02:00:00+01:00');
        const today = await readProductionBoard(operatorHeaders, site);
        assert.equal(today.view.canWrite, true);
        assert.ok(!today.view.batches.some(batch => batch.batchId.startsWith('calendar-')));
        assert.equal(thursday.readPoint.lastCompletePosition, today.readPoint.lastCompletePosition);
        assert.equal((await read(batchId)).view.batches[0].status, 'finished');
        assert.deepEqual((await readProductionBoard(viewerHeaders, site, '2025-12-11')).view.batches, []);
        await assert.rejects(readProductionBoard(viewerHeaders, other, 'invalid'), status(403));
        await assert.rejects(readProductionBoard(operatorHeaders, site, '2025-02-29'), status(400));
        assert.deepEqual(await ledger(), before);
      });

      await t.test('rejects a non-prefix day and validates even source groups after the cutoff', async () => {
        const batchId = 'calendar-late';
        await save({ ...create(batchId, 'calendar-late'), occurredAt: '2025-12-10T08:00:00+01:00' });
        await save({ ...start(batchId, 'calendar-phase'), occurredAt: '2025-12-12T08:00:00+01:00' });
        await save({ ...key(batchId, 2, '08:00'), kind: 'record_measurement', occurredAt: '2025-12-11T08:00:00+01:00', payload: { kind: 'temperature', value: '21' } });
        await assert.rejects(readProductionBoard(operatorHeaders, site, '2025-12-11'), status(503));
        assert.equal((await read(batchId)).view.batches[0].status, 'active');
        // A restricted viewer does not compute history for this batch at all.
        assert.deepEqual((await readProductionBoard(viewerHeaders, site, '2025-12-11')).view.batches, []);

        // Remove a structurally valid suffix group and its event, leaving a gap in the batch/site replay.
        await client.execute({ sql: 'DELETE FROM production_record_events WHERE site_id = ? AND batch_id = ? AND sequence = (SELECT first_sequence FROM production_record_groups WHERE site_id = ? AND batch_id = ? AND batch_revision = 2)', args: [site, batchId, site, batchId] });
        await client.execute({ sql: 'DELETE FROM production_record_groups WHERE site_id = ? AND batch_id = ? AND batch_revision = 2', args: [site, batchId] });
        await assert.rejects(readProductionBoard(operatorHeaders, site, '2025-12-10'), status(503));
        assert.deepEqual((await readProductionBoard(viewerHeaders, site, '2025-12-10')).view.batches, []);
      });
    } finally { client.close(); await payload.destroy(); }
  } finally {
    marker.deregister();
    await rm(directory, { recursive: true, force: true });
  }
});
