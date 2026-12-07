import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { APIError, createLocalReq, getPayload } from 'payload';
import type { QualityJournalCommand } from '@/features/quality-journal/service';
import { down, up } from '@/migrations/20261207_133919_quality_journal';

const status = (code: number) => (error: unknown) => error instanceof APIError && error.status === code;
const alarmId = 'sim:qlt:alarm:v1-range';
const ack = { kind: 'acknowledgment', stepId: 'acknowledge', alarmId, requestKey: 'ack', expectedHead: 0 } as const;
const maintenance = (maintenanceKind: Extract<QualityJournalCommand, { kind: 'maintenance' }>['maintenanceKind'],
  stepId: string, expectedHead: number, evidenceId: Extract<QualityJournalCommand, { kind: 'maintenance' }>['evidenceId']) =>
  ({ kind: 'maintenance', maintenanceKind, stepId, expectedHead, evidenceId, requestKey: randomUUID() }) as const;

test('isolated QLT journal admission, storage and migration', async t => {
  const tmp = await realpath(tmpdir());
  const directory = await mkdtemp(join(tmp, '5ciastek-quality-journal-'));
  const otherDirectory = await mkdtemp(join(tmp, '5ciastek-quality-journal-'));
  const target = pathToFileURL(join(directory, 'smoke.db')).href;
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = target;
  // Next provides this compile-time marker. Neutralize only the marker under the plain Node test runner.
  const marker = registerHooks({ resolve: (specifier, context, next) => specifier === 'server-only'
    ? { url: 'data:text/javascript,export{}', shortCircuit: true } : next(specifier, context) });
  try {
    const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { encoding: 'utf8' });
    assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
    const { readQualityJournal, saveQualityJournal } = await import('@/features/quality-journal/service');
    const payload = await getPayload({ config: (await import('@/payload.config')).default });
    const client = createClient({ url: target });
    const collection = 'quality-journal' as const;
    try {
      const password = randomBytes(24).toString('hex');
      const createUser = (role: 'administrator' | 'baker') => payload.create({ collection: 'users', data: {
        role, email: `${randomUUID()}@example.invalid`, password,
      } });
      const operator = await createUser('baker');
      const viewer = await createUser('administrator');
      const unmapped = await createUser('baker');
      const grants = JSON.stringify({ operator: operator.id, viewer: viewer.id });
      process.env.QUALITY_JOURNAL_GRANTS = grants;
      const login = async (email: string) => {
        const { token } = await payload.login({ collection: 'users', data: { email, password } });
        assert.ok(token);
        return new Headers({ cookie: `payload-token=${token}` });
      };
      const operatorHeaders = await login(operator.email);
      const viewerHeaders = await login(viewer.email);
      const unmappedHeaders = await login(unmapped.email);
      const read = (step?: string) => readQualityJournal(operatorHeaders, step);
      const save = (command: QualityJournalCommand) => saveQualityJournal(operatorHeaders, command);
      const rows = async () => (await client.execute('SELECT id, sequence, request_key FROM quality_journal ORDER BY sequence')).rows;

      await t.test('rejects unconfirmed/mismatched sandbox, ungranted sessions and revoked actors', async () => {
        const denied = async (headers: Headers) => {
          await assert.rejects(readQualityJournal(headers), status(403));
          await assert.rejects(saveQualityJournal(headers, ack), status(403));
        };
        await denied(new Headers());
        await denied(unmappedHeaders);
        const review = await readQualityJournal(viewerHeaders, 'initial');
        assert.equal(review.canWrite, false);
        assert.equal(review.options, null);
        assert.equal(review.view.current.status, 'qualified');
        await assert.rejects(saveQualityJournal(viewerHeaders, ack), status(403));

        delete process.env.CONFIRM_DATABASE_URI;
        await denied(operatorHeaders);
        const otherPath = join(otherDirectory, 'smoke.db');
        await writeFile(otherPath, '', { flag: 'wx' });
        process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = pathToFileURL(otherPath).href;
        await denied(operatorHeaders);
        process.env.DATABASE_URI = process.env.CONFIRM_DATABASE_URI = target;

        process.env.QUALITY_JOURNAL_GRANTS = JSON.stringify({ operator: unmapped.id, viewer: viewer.id });
        await denied(operatorHeaders);
        process.env.QUALITY_JOURNAL_GRANTS = grants;
        // Change the role after session auth and before the transaction reloads the account.
        const begin = payload.db.beginTransaction;
        payload.db.beginTransaction = async () => {
          await client.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: ['editor', operator.id] });
          return begin();
        };
        try { await assert.rejects(save(ack), status(403)); } finally { payload.db.beginTransaction = begin; }
        await denied(operatorHeaders);
        await client.execute({ sql: 'UPDATE users SET role = ? WHERE id = ?', args: ['baker', operator.id] });
        assert.deepEqual(await rows(), []);
      });

      await t.test('rejects unsupported commands, actor overrides, and real, unknown or future references', async () => {
        const inputs = [
          { ...ack, actorId: operator.id }, { ...ack, deviceId: 'real-device' }, { ...ack, kind: 'approve' },
          { ...ack, alarmId: 'real-alarm' }, { ...ack, alarmId: 'sim:qlt:alarm:unknown' }, { ...ack, stepId: 'initial' },
          { ...ack, stepId: 'nonexistent' }, { ...ack, expectedHead: -1 }, { ...ack, requestKey: '' },
          maintenance('cleaning', 'initial', 0, 'sim:qlt:evidence:cleaning'),
          maintenance('cleaning', 'repair', 0, 'sim:qlt:evidence:repair'),
          { ...ack, kind: 'corrective-action', result: 'recorded-follow-up', evidenceId: 'sim:qlt:evidence:follow-up' },
        ];
        for (const input of inputs) await assert.rejects(save(input as QualityJournalCommand), status(400));
        await assert.rejects(read('nonexistent'), status(400));
        const initial = await read();
        assert.deepEqual(initial.options?.acknowledgmentAlarmIds, []);
        assert.deepEqual(initial.options?.correctiveAction.evidenceIds, []);
        assert.deepEqual(initial.options?.maintenance.flatMap(({ evidenceIds }) => evidenceIds), ['sim:qlt:evidence:inspection']);
        assert.deepEqual(initial.view.activeFaults, []);
        assert.deepEqual(initial.view.bakeObservations, []);
        assert.deepEqual(await rows(), []);
      });

      await t.test('one acknowledgment, separate traceable action, and four distinct maintenance facts', async () => {
        assert.equal((await save(ack)).head, 1);
        await assert.rejects(save({ ...ack, requestKey: 'another-ack', expectedHead: 1 }), status(409));
        const acknowledged = await read('acknowledge');
        assert.deepEqual(acknowledged.view.journalEntries.map(entry => entry.kind), ['acknowledgment']);
        assert.deepEqual(acknowledged.view.alarms.find(alarm => alarm.id === alarmId)?.correctiveActionIds, []);

        const fault = await read('connection');
        const faultAction = await save({ kind: 'corrective-action', stepId: 'connection', alarmId: 'sim:qlt:alarm:v1-connection',
          expectedHead: 1, requestKey: 'fault-action', result: 'needs-follow-up', evidenceId: null });
        const handled = await read('connection');
        assert.deepEqual(handled.view.current, fault.view.current);
        assert.equal(handled.view.activeFaults[0].id, fault.view.activeFaults[0].id);
        assert.deepEqual(handled.view.activeFaults[0].correctiveActionIds, [faultAction.entryId]);

        await save(maintenance('inspection', 'initial', 2, 'sim:qlt:evidence:inspection'));
        await save(maintenance('cleaning', 'cleaning', 3, 'sim:qlt:evidence:cleaning'));
        await save(maintenance('repair', 'repair', 4, null));
        await save(maintenance('breakdown', 'connection', 5, 'sim:qlt:evidence:breakdown'));
        const command = { kind: 'corrective-action', stepId: 'corrective-action', alarmId, expectedHead: 6, requestKey: 'range-action',
          result: 'recorded-follow-up', evidenceId: 'sim:qlt:evidence:follow-up' } as const;
        assert.ok((await read(command.stepId)).options?.correctiveAction.alarmIds.includes(alarmId));
        const receipt = await save(command);
        const reread = await readQualityJournal(viewerHeaders, command.stepId);
        assert.equal(reread.head, 7);
        const entries = reread.view.journalEntries;
        assert.deepEqual(entries.filter(entry => entry.kind === 'maintenance').map(entry => [entry.maintenanceKind, entry.occurredAt, entry.evidenceId]), [
          ['inspection', '2026-12-07T08:00:04+01:00', 'sim:qlt:evidence:inspection'],
          ['cleaning', '2026-12-07T09:00:00+01:00', 'sim:qlt:evidence:cleaning'],
          ['repair', '2026-12-07T10:00:00+01:00', null],
          ['breakdown', '2026-12-07T08:10:00+01:00', 'sim:qlt:evidence:breakdown'],
        ]);
        for (const entry of entries) {
          assert.equal(entry.actorId, 'sim:qlt:actor:operator');
          assert.equal(entry.actorAlias, 'Operator demonstracyjny');
          assert.match(entry.recordedAt, /Z$/);
        }
        const action = entries.find(entry => entry.id === receipt.entryId);
        assert.ok(action?.kind === 'corrective-action');
        assert.equal(action.result, 'recorded-follow-up');
        assert.equal(action.evidenceId, 'sim:qlt:evidence:follow-up');
        assert.equal(action.traceability?.status === 'linked' && action.traceability.batch.batchLabel, 'P1');
        const earlier = await read('initial');
        assert.equal(earlier.head, 7);
        assert.deepEqual(earlier.view.journalEntries.map(entry => entry.sequence), [3]);
      });

      await t.test('blocks direct collection operations even for allowed accounts', async () => {
        const id = Number((await rows())[0].id);
        for (const user of [operator, viewer]) {
          for (const overrideAccess of [false, true]) {
            const options = { user, overrideAccess, context: { qualityJournal: {} } };
            await assert.rejects(payload.find({ collection, ...options }), status(403));
            await assert.rejects(payload.count({ collection, ...options }), status(403));
            await assert.rejects(payload.findByID({ collection, id, ...options }), status(403));
            await assert.rejects(payload.create({ collection, data: {} as never, ...options }), status(403));
            await assert.rejects(payload.update({ collection, id, data: { sequence: 999 }, ...options }), status(403));
            await assert.rejects(payload.delete({ collection, id, ...options }), status(403));
          }
        }
        assert.equal((await rows()).length, 7);
      });

      await t.test('rolls back before commit and reconciles a lost response by exact retry', async () => {
        const command = maintenance('cleaning', 'cleaning', 7, null);
        const before = await rows();
        const hooks = payload.collections[collection].config.hooks!.afterChange ??= [];
        hooks.push(() => { throw new Error('injected after insert, before commit'); });
        try { await assert.rejects(save(command), status(503)); } finally { hooks.pop(); }
        assert.deepEqual(await rows(), before);
        assert.equal((await read()).head, 7);
        assert.deepEqual(Object.keys(payload.db.sessions ?? {}), []);

        const commit = payload.db.commitTransaction;
        payload.db.commitTransaction = async id => { await commit(id); throw new Error('injected lost commit response'); };
        try { await assert.rejects(save(command), status(503)); } finally { payload.db.commitTransaction = commit; }
        const committed = await read('cleaning');
        assert.equal(committed.head, 8);
        const entry = committed.view.journalEntries.find(entry => entry.sequence === 8);
        assert.ok(entry);
        assert.deepEqual(await save(command), { requestKey: command.requestKey, entryId: entry.id, head: 8, recordedAt: entry.recordedAt });
        await assert.rejects(save({ ...command, evidenceId: 'sim:qlt:evidence:cleaning' }), status(409));
        assert.equal((await rows()).length, 8);
      });

      await t.test('at most one write per expected head survives concurrent saves', async () => {
        const candidates = [maintenance('repair', 'repair', 8, null), maintenance('cleaning', 'cleaning', 8, null)];
        const outcomes = await Promise.allSettled(candidates.map(save));
        const winningIndex = outcomes.findIndex(result => result.status === 'fulfilled');
        assert.notEqual(winningIndex, -1);
        const winner = outcomes[winningIndex];
        const loser = outcomes[1 - winningIndex];
        assert.ok(winner.status === 'fulfilled');
        assert.ok(loser.status === 'rejected' && (status(412)(loser.reason) || status(503)(loser.reason)));
        assert.equal((await read()).head, 9);
        assert.deepEqual(await save(candidates[winningIndex]), winner.value);
        await assert.rejects(save(candidates[1 - winningIndex]), status(412));
        assert.deepEqual((await rows()).slice(8).map(row => [row.sequence, row.request_key]), [[9, candidates[winningIndex].requestKey]]);
      });

      await t.test('migration and snapshot add only QLT storage', async () => {
        const snapshot = async (name: string) => JSON.parse(await readFile(`src/migrations/${name}.json`, 'utf8')).tables;
        const baseline = await snapshot('20261207_111857_fermentation_observations');
        const { quality_journal: journal, ...retained } = await snapshot('20261207_133919_quality_journal');
        assert.ok(journal);
        assert.deepEqual(retained, baseline);
        const copyPath = join(directory, 'migration-copy.db');
        await client.execute({ sql: 'VACUUM INTO ?', args: [copyPath] });
        const copy = createClient({ url: pathToFileURL(copyPath).href });
        try {
          const legacy = () => Promise.all([
            copy.execute("SELECT name, sql FROM sqlite_master WHERE tbl_name != 'quality_journal' ORDER BY name"),
            copy.execute('SELECT * FROM users ORDER BY id'),
          ]).then(results => results.map(({ rows }) => rows));
          const before = await legacy();
          const args = { db: drizzle(copy), payload, req: await createLocalReq({}, payload) };
          await down(args);
          assert.deepEqual(await legacy(), before);
          await up(args);
          assert.deepEqual(await legacy(), before);
          assert.deepEqual((await copy.execute('PRAGMA foreign_key_check')).rows, []);
          assert.equal((await copy.execute('SELECT COUNT(*) AS n FROM quality_journal')).rows[0].n, 0);
          assert.equal((await copy.execute('PRAGMA index_list(quality_journal)')).rows.filter(row => row.unique === 1).length, 3);
        } finally { copy.close(); }
      });
    } finally { client.close(); await payload.destroy(); }
  } finally {
    marker.deregister();
    await rm(directory, { recursive: true, force: true });
    await rm(otherDirectory, { recursive: true, force: true });
  }
});
