import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { APIError, getPayload, readMigrationFiles } from 'payload';
import { ZodError } from 'zod';
import { captureEvidence, listDrafts, listEvidence, readDraft, reviewEvidence, storeDraft } from '@/features/kopiec-intelligence/service';
import { readRevision, readRuns, runScenario, saveScenario } from '@/features/investment-scenarios/service';
import { scenarioFixture } from './fixtures/investment-scenarios';

const status = (code: number) => (error: unknown) => error instanceof APIError && error.status === code;
function latch() {
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  return { ready, release };
}
const evidence = {
  kind: 'excerpt', title: 'Próba pieca', url: 'https://example.invalid/oven',
  text: '12 blach na wsad <test>.', locator: 's. 2', coverage: 'Jeden wsad',
  rightsAttested: true, claim: 'Piec mieści 12 blach', limits: 'Tylko ten model',
} as const;

test('private evidence and decision persistence with clean and upgrade migrations', async t => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-intelligence-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = pathToFileURL(join(directory, 'clean.db')).href;
  t.after(() => rm(directory, { recursive: true, force: true }));
  const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
    encoding: 'utf8', env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI },
  });
  assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
  const clean = createClient({ url: process.env.DATABASE_URI });
  try { assert.equal((await clean.execute('SELECT * FROM kopiec_intelligence')).rows.length, 0); }
  finally { clean.close(); }
  process.env.DATABASE_URI = pathToFileURL(join(directory, 'upgrade.db')).href;
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const client = createClient({ url: process.env.DATABASE_URI });
  try {
    const migrations = await readMigrationFiles({ payload });
    const migration = migrations.find(item => item.name.endsWith('_kopiec_intelligence'));
    assert.ok(migration);
    await payload.db.migrate({ migrations: migrations.slice(0, migrations.indexOf(migration)) });
    const createUser = (role: 'administrator' | 'baker') => payload.create({ collection: 'users', data: {
      role, email: `${randomUUID()}@example.invalid`, password: randomBytes(24).toString('hex'),
    } });
    const owner = await createUser('administrator');
    const other = await createUser('administrator');
    const baker = await createUser('baker');

    const ingredient = await payload.create({ collection: 'ingredients', user: owner, overrideAccess: false,
      data: { name: 'Mąka', kind: 'flour', flourType: 'pszenna' } });
    const publications = [];
    for (const name of ['A', 'B']) {
      const recipe = await payload.create({ collection: 'recipes', user: owner, overrideAccess: false, data: {
        name, audience: 'bakers', yield: 1, standalone: true, description: name, process: [{ instruction: 'Etap' }],
        ingredients: [{ ingredient: ingredient.id, mass: '500' }], publishNow: true,
      } });
      const { docs: [publication] } = await payload.find({ collection: 'publications', user: owner, overrideAccess: false,
        where: { recipe: { equals: recipe.id } } });
      publications.push(publication.id);
    }
    const scenarioKey = 'fixture';
    const revision = await saveScenario(payload, owner, {
      scenarioKey, expectedRevision: 0, requestKey: randomUUID(), input: scenarioFixture(publications[0], publications[1]),
    });
    const run = await runScenario(payload, owner, { revisionId: revision.id, requestKey: randomUUID() });
    const baseline = () => Promise.all([
      client.execute("SELECT name, sql FROM sqlite_master WHERE tbl_name != 'kopiec_intelligence' ORDER BY name"),
      client.execute('SELECT * FROM scenario_revisions ORDER BY id'),
      client.execute('SELECT * FROM scenario_runs ORDER BY id'),
    ]).then(results => results.map(({ rows }) => rows));
    const before = await baseline();
    await t.test('adds only Intelligence storage to the prior schema with existing scenario history', async () => {
      assert.equal((await client.execute("SELECT name FROM sqlite_master WHERE name = 'kopiec_intelligence'")).rows.length, 0);
      await payload.db.migrate({ migrations });
      assert.deepEqual(await baseline(), before);
      assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
      assert.deepEqual(await readRevision(payload, owner, scenarioKey, revision.id), revision);
      assert.deepEqual((await readRuns(payload, owner, revision.id)).docs, [run]);
    });

    const first = await captureEvidence(payload, owner, evidence);
    await t.test('identical captures converge only for the same owner', async () => {
      const { title, ...rest } = evidence;
      assert.deepEqual(await captureEvidence(payload, owner, { ...rest, title }), first);
      const parallel = await Promise.all([1, 2].map(() => captureEvidence(payload, owner, { ...evidence, title: 'Concurrent retry' })));
      assert.equal(parallel[0].id, parallel[1].id);
      const peer = await captureEvidence(payload, other, evidence);
      assert.notEqual(peer.id, first.id);
      assert.deepEqual((await listEvidence(payload, other)).map(row => row.id), [peer.id]);
      await assert.rejects(reviewEvidence(payload, other, { evidenceId: first.id, action: 'withdraw' }), status(404));
      await assert.rejects(listEvidence(payload, null), status(403));
      await assert.rejects(captureEvidence(payload, baker, evidence), status(403));
      await assert.rejects(captureEvidence(payload, owner, { ...evidence, text: 'a'.repeat(100_000) }), ZodError);
      await assert.rejects(captureEvidence(payload, owner, { ...evidence, url: 'file:///tmp/fixture' }), ZodError);
      await assert.rejects(captureEvidence(payload, owner, { ...evidence, rightsAttested: false }), ZodError);
    });

    await t.test('approval and rejection are durable; withdrawal wins over review and replay', async () => {
      assert.equal(first.status, 'pending');
      const approve = { evidenceId: first.id, action: 'approve', reason: 'Zweryfikowano zakres' } as const;
      const approved = await reviewEvidence(payload, owner, approve);
      assert.equal(approved.status, 'approved');
      assert.deepEqual(await reviewEvidence(payload, owner, approve), approved);
      await assert.rejects(reviewEvidence(payload, owner, { ...approve, action: 'reject' }), status(409));
      const rejected = await captureEvidence(payload, owner, { ...evidence, kind: 'note', title: 'Odrzucona notatka' });
      const reason = 'Brak porównywalności';
      assert.equal((await reviewEvidence(payload, owner, { evidenceId: rejected.id, action: 'reject', reason })).status, 'rejected');
      assert.equal((await listEvidence(payload, owner)).find(row => row.id === rejected.id)?.history[0]?.reason, reason);
      assert.equal((await reviewEvidence(payload, owner, { evidenceId: rejected.id, action: 'withdraw' })).status, 'withdrawn');

      const raced = await captureEvidence(payload, owner, { ...evidence, title: 'Równoległe wycofanie' });
      const beforeInsert = latch();
      const resume = latch();
      const hooks = payload.collections['kopiec-intelligence'].config.hooks!.beforeChange!;
      hooks.push(async ({ data }) => {
        if (data.evidenceId === raced.id && data.body?.action === 'approve') { beforeInsert.release(); await resume.ready; }
        return data;
      });
      const review = reviewEvidence(payload, owner, { ...approve, evidenceId: raced.id });
      try {
        await Promise.race([beforeInsert.ready, review.then(() => assert.fail('Review committed before withdrawal'))]);
        assert.equal((await reviewEvidence(payload, owner, { evidenceId: raced.id, action: 'withdraw' })).status, 'withdrawn');
      } finally { resume.release(); hooks.pop(); }
      assert.equal((await review).status, 'withdrawn');
      const withdrawn = await captureEvidence(payload, owner, { ...evidence, title: 'Równoległe wycofanie' });
      assert.equal(withdrawn.id, raced.id);
      assert.equal(withdrawn.status, 'withdrawn');
      assert.equal(withdrawn.content, null);
      assert.deepEqual(withdrawn.history.map(event => [event.action, event.actorId]), [['withdraw', owner.id], ['approve', owner.id]]);
      assert.deepEqual(await reviewEvidence(payload, owner, { evidenceId: raced.id, action: 'withdraw' }), withdrawn);
      await assert.rejects(reviewEvidence(payload, owner, { ...approve, evidenceId: raced.id }), status(409));
      assert.ok(!(await listEvidence(payload, owner, { status: 'approved' })).some(row => row.id === raced.id));
    });

    await t.test('private immutable drafts store only IDs, human text and the optional exact pin', async () => {
      const command = { requestKey: randomUUID(), draft: {
        question: 'Czy potrzebny jest większy piec?', citationIds: [first.id],
        runPin: { scenarioKey, revisionId: revision.id, runId: run.id },
        hypothesis: 'Przepustowość wzrośnie.', measurementPlan: 'Policz wsady na zmianę.',
      } };
      const draft = await storeDraft(payload, owner, command);
      assert.deepEqual(draft.content, command.draft);
      assert.deepEqual(await storeDraft(payload, owner, command), draft);
      await assert.rejects(storeDraft(payload, owner, { ...command, draft: { ...command.draft, question: 'Inne pytanie?' } }), status(409));
      await assert.rejects(storeDraft(payload, other, command), status(404));
      await assert.rejects(readDraft(payload, other, draft.id), status(404));
      assert.deepEqual(await listDrafts(payload, other), []);
      assert.notEqual((await storeDraft(payload, other, { ...command, draft: { ...command.draft, citationIds: [] } })).id, draft.id);
      await reviewEvidence(payload, owner, { evidenceId: first.id, action: 'withdraw' });
      assert.deepEqual(await storeDraft(payload, owner, command), draft);
      assert.deepEqual(await readDraft(payload, owner, draft.id), draft);
      assert.deepEqual(await listDrafts(payload, owner), [draft]);
      await assert.rejects(storeDraft(payload, owner, { ...command, requestKey: randomUUID() }), status(404));
      const after = await captureEvidence(payload, owner, evidence);
      assert.equal(after.id, first.id);
      assert.equal(after.content, null);
      assert.deepEqual(after.history.map(({ action }) => action), ['approve', 'withdraw']);
    });

    await t.test('generic operations cannot read, append or mutate the collection', async () => {
      const collection = 'kopiec-intelligence' as const;
      for (const overrideAccess of [false, true]) {
        const args = { collection, user: owner, overrideAccess };
        await assert.rejects(payload.find(args), status(403));
        await assert.rejects(payload.count(args), status(403));
        await assert.rejects(payload.findByID({ ...args, id: first.id }), status(403));
        await assert.rejects(payload.create({ ...args, data: { owner: owner.id, kind: 'evidence', key: 'forged', body: evidence } }), status(403));
        await assert.rejects(payload.update({ ...args, id: first.id, data: { body: { ...evidence, text: 'Changed' } } }), status(403));
        await assert.rejects(payload.delete({ ...args, id: first.id }), status(403));
      }
    });
    assert.deepEqual(await baseline(), before, 'Intelligence operations do not change scenario history or other schemas');
  } finally { client.close(); await payload.destroy(); }
});
