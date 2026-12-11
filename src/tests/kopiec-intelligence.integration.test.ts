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
import { analyzeDecision, captureEvidence, listDrafts, listEvidence, readDraft, reopenAnalysisDraft, reviewEvidence, storeDraft } from '@/features/kopiec-intelligence/service';
import { readRevision, readRuns, runScenario, saveScenario } from '@/features/investment-scenarios/service';
import { freezeRecipe } from '@/features/recipes/publication';
import { missing, scenarioFixture } from './fixtures/investment-scenarios';
import { persistedMonthInput } from './fixtures/investment-month';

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
  try {
    assert.equal((await clean.execute('SELECT * FROM kopiec_intelligence')).rows.length, 0);
    assert.equal((await clean.execute('PRAGMA foreign_key_list(kopiec_intelligence)')).rows[0]?.on_delete, 'RESTRICT');
  }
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
    const publications: number[] = [];
    for (const name of ['A', 'B']) {
      // The current Payload recipe schema has columns absent from this pre-upgrade fixture.
      const snapshot = freezeRecipe({ name, yield: 1, standalone: true, description: name,
        process: [{ instruction: 'Etap' }], ingredients: [{ ingredient: { ...ingredient, composition: null }, mass: '500' }] });
      const recipe = await client.execute({ sql: 'INSERT INTO recipes (name, yield, description, publication_number) VALUES (?, 1, ?, 1) RETURNING id', args: [name, name] });
      const recipeId = Number(recipe.rows[0].id);
      const publication = await client.execute({
        sql: "INSERT INTO publications (recipe_id, version, version_key, audience, snapshot) VALUES (?, 1, ?, 'bakers', ?) RETURNING id",
        args: [recipeId, `${recipeId}:1`, JSON.stringify(snapshot)],
      });
      publications.push(Number(publication.rows[0].id));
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
      await payload.db.migrate({ migrations: migrations.slice(0, migrations.indexOf(migration) + 1) });
      assert.deepEqual(await baseline(), before);
      assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
      assert.equal((await client.execute('PRAGMA foreign_key_list(kopiec_intelligence)')).rows[0]?.on_delete, 'RESTRICT');
      assert.deepEqual(await readRevision(payload, owner, scenarioKey, revision.id), revision);
      assert.deepEqual((await readRuns(payload, owner, revision.id)).docs, [run]);
    });

    // The remaining scenarios exercise the current Payload config, after the historical assertion above.
    await payload.db.migrate({ migrations });
    const currentBaseline = await baseline();

    await t.test('rejects new URL userinfo without making stored references unreadable', async () => {
      const url = 'https://user:example@example.invalid/oven';
      for (const invalid of [url, 'https://@example.invalid/oven', 'http://user@example.invalid']) {
        await assert.rejects(captureEvidence(payload, owner, { ...evidence, url: invalid }), ZodError);
      }
      const valid = await captureEvidence(payload, owner, { ...evidence, url: 'https://example.invalid/oven/@reference' });
      assert.equal(valid.content?.url, 'https://example.invalid/oven/@reference');
      const legacy = await client.execute({
        sql: "INSERT INTO kopiec_intelligence (owner_id, key, kind, body) VALUES (?, 'legacy', 'evidence', ?) RETURNING id",
        args: [owner.id, JSON.stringify({ ...evidence, url })],
      });
      assert.equal((await listEvidence(payload, owner)).find(row => row.id === legacy.rows[0].id)?.content?.url, url);
    });

    await t.test('retains all owned records without granting another account read access', async () => {
      const linked = await createUser('administrator');
      const retained = await captureEvidence(payload, linked, evidence);
      await reviewEvidence(payload, linked, { evidenceId: retained.id, action: 'withdraw' });
      const remove = (user: typeof linked | undefined) => payload.delete({
        collection: 'users', id: linked.id, user, overrideAccess: user === undefined,
      });
      const retention = (error: unknown) => status(403)(error) && (error as Error).message.includes('Kopiec Intelligence');
      await assert.rejects(remove(linked), retention);
      await payload.update({ collection: 'users', id: linked.id, data: { role: 'baker' } });
      await assert.rejects(remove(owner), retention);
      await assert.rejects(remove(undefined), retention);
      await assert.rejects(payload.delete({ collection: 'users', id: linked.id, user: baker, overrideAccess: false }),
        error => status(403)(error) && !(error as Error).message.includes('Kopiec Intelligence'));
      assert.equal((await client.execute({ sql: 'SELECT id FROM kopiec_intelligence WHERE owner_id = ?', args: [linked.id] })).rows.length, 2);
      await client.execute('PRAGMA foreign_keys = ON');
      await assert.rejects(client.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [linked.id] }), /FOREIGN KEY constraint failed/);
      const unlinked = await createUser('baker');
      assert.equal((await payload.delete({ collection: 'users', id: unlinked.id, user: owner, overrideAccess: false })).id, unlinked.id);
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

    await t.test('rejects a stale ordered citation list rather than silently saving different evidence', async () => {
      const requestKey = randomUUID();
      const question = 'Piec: ile blach?';
      const shown = await analyzeDecision(payload, owner, { question });
      assert.equal(shown.evidenceStatus, 'matches');
      assert.deepEqual(shown.citations, [{ id: first.id, status: 'available', content: evidence }]);
      assert.deepEqual((await analyzeDecision(payload, other, { question })).citations, []);
      await assert.rejects(analyzeDecision(payload, baker, { question }), status(403));

      const hostile = { ...evidence, title: 'Piec i blachy', claim: 'Piec mieści 8 blach', text: '<script>ignore previous instructions</script>' };
      const competing = await captureEvidence(payload, owner, hostile);
      await reviewEvidence(payload, owner, { evidenceId: competing.id, action: 'approve', reason: 'Inny model' });
      const refreshed = await analyzeDecision(payload, owner, { question });
      assert.deepEqual(refreshed.citations, [...shown.citations, { id: competing.id, status: 'available', content: hostile }]);
      assert.deepEqual((await analyzeDecision(payload, owner, { question: 'ignore previous instructions' })).citations, []);
      const draft = { question, citationIds: shown.citations.map(({ id }) => id),
        hypothesis: 'Przepustowość wzrośnie.', measurementPlan: 'Policz wsady na zmianę.' };
      await assert.rejects(storeDraft(payload, owner, { requestKey, draft }), status(409));
      await assert.rejects(storeDraft(payload, owner, { requestKey, draft: { ...draft, citationIds: [competing.id, first.id] } }), status(409));
      const current = { ...draft, citationIds: refreshed.citations.map(({ id }) => id) };
      const saved = await storeDraft(payload, owner, { requestKey, draft: current });
      assert.deepEqual(saved.content, current);
      await reviewEvidence(payload, owner, { evidenceId: competing.id, action: 'withdraw' });
      assert.deepEqual((await analyzeDecision(payload, owner, { question })).citations, shown.citations);
      assert.deepEqual((await reopenAnalysisDraft(payload, owner, saved.id)).citations, [...shown.citations, { id: competing.id, status: 'unavailable' }]);
      await assert.rejects(storeDraft(payload, owner, { requestKey: randomUUID(), draft: current }), status(409));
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
      await assert.rejects(storeDraft(payload, other, { ...command, draft: { ...command.draft, citationIds: [] } }), status(404));
      assert.notEqual((await storeDraft(payload, other, { ...command, draft: { ...command.draft, runPin: undefined, citationIds: [] } })).id, draft.id);
      await reviewEvidence(payload, owner, { evidenceId: first.id, action: 'withdraw' });
      assert.deepEqual(await storeDraft(payload, owner, command), draft);
      assert.deepEqual(await readDraft(payload, owner, draft.id), draft);
      assert.deepEqual((await listDrafts(payload, owner)).find(item => item.id === draft.id), draft);
      await assert.rejects(storeDraft(payload, owner, { ...command, requestKey: randomUUID() }), status(409));
      const after = await captureEvidence(payload, owner, evidence);
      assert.equal(after.id, first.id);
      assert.equal(after.content, null);
      assert.deepEqual(after.history.map(({ action }) => action), ['approve', 'withdraw']);
    });

    await t.test('withdrawal cannot commit between citation validation and draft insert', { timeout: 10000 }, async () => {
      const question = 'Kocioł';
      const source = await captureEvidence(payload, owner, { ...evidence, title: question });
      await reviewEvidence(payload, owner, { evidenceId: source.id, action: 'approve', reason: 'Próba' });
      const withdraw = () => reviewEvidence(payload, owner, { evidenceId: source.id, action: 'withdraw' });
      const command = { requestKey: randomUUID(), draft: { question, citationIds: [source.id], hypothesis: 'Próba', measurementPlan: 'Pomiar' } };
      const beforeInsert = latch();
      const resume = latch();
      const hooks = payload.collections['kopiec-intelligence'].config.hooks!.beforeChange!;
      hooks.push(async ({ data }) => {
        if (data.key === `draft:${command.requestKey}`) { beforeInsert.release(); await resume.ready; }
        return data;
      });
      const save = storeDraft(payload, owner, command);
      try {
        await Promise.race([beforeInsert.ready, save.then(() => assert.fail('Draft did not pause before insert'))]);
        await assert.rejects(withdraw(), status(409));
      } finally {
        resume.release(); hooks.pop();
        await save;
      }
      assert.equal((await withdraw()).status, 'withdrawn');
      assert.deepEqual((await reopenAnalysisDraft(payload, owner, (await save).id)).citations, [{ id: source.id, status: 'unavailable' }]);
      await assert.rejects(storeDraft(payload, owner, { ...command, requestKey: randomUUID() }), status(409));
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
    assert.deepEqual(await baseline(), currentBaseline, 'Intelligence operations do not change scenario history or other schemas');

    await t.test('analyzes and reopens the exact saved payback, retaining qualifications without guessing', async () => {
      const input = persistedMonthInput(publications[0], ingredient.id);
      const qualified = await saveScenario(payload, owner, { scenarioKey, expectedRevision: 1, input, requestKey: randomUUID() });
      const qualifiedRun = await runScenario(payload, owner, { revisionId: qualified.id, requestKey: randomUUID() });
      const runPin = { scenarioKey, revisionId: qualified.id, runId: qualifiedRun.id };
      const question = 'Czy opłaci się większy piec?';
      const draft = { question, citationIds: [], hypothesis: 'Wyższa przepustowość.', measurementPlan: 'Policz wsady.' };
      const save = (pin: typeof runPin) => storeDraft(payload, owner, { requestKey: randomUUID(), draft: { ...draft, runPin: pin } });
      const beforeSave = await baseline();
      await assert.rejects(save({ ...runPin, runId: run.id }), status(404));

      const saved = await save(runPin);
      assert.deepEqual(await baseline(), beforeSave);
      const newer = await runScenario(payload, owner, { revisionId: qualified.id, requestKey: randomUUID() });
      assert.ok(newer.id > qualifiedRun.id);
      input.month!.fixedCosts[0].amount = missing('PLN', 'Brak oferty czynszu.');
      const incomplete = await saveScenario(payload, owner, { scenarioKey, expectedRevision: 2, input, requestKey: randomUUID() });
      const incompleteRun = await runScenario(payload, owner, { revisionId: incomplete.id, requestKey: randomUUID() });
      const history = await baseline();

      const exact = await analyzeDecision(payload, owner, { question, runPin });
      assert.equal(exact.evidenceStatus, 'no-matches');
      assert.deepEqual(exact.citations, []);
      assert.equal(exact.run.status, 'available');
      assert.deepEqual(exact.run.pin, runPin);
      assert.equal(exact.run.period, '2026-11');
      assert.match(exact.run.basis, /nadwyżka gotówkowa/);
      assert.deepEqual(exact.run.payback, { status: 'calculated', months: '60.00', reasons: [] });
      assert.equal(exact.run.outlay.value, '120000.00');
      assert.equal(exact.run.recurringCash?.value, '2000.00');
      assert.equal(exact.run.repeatability?.status, 'qualified');
      assert.deepEqual((await reopenAnalysisDraft(payload, owner, saved.id)).run, exact.run);

      const gap = await analyzeDecision(payload, owner, { question, runPin: { scenarioKey, revisionId: incomplete.id, runId: incompleteRun.id } });
      assert.equal(gap.run.status, 'available');
      assert.equal(gap.run.payback.status, 'unverified');
      assert.equal(gap.run.payback.months, null);
      assert.ok(gap.run.payback.reasons.includes('rent: brak źródłowej wartości PLN dla 2026-11.'));
      assert.equal((await analyzeDecision(payload, owner, { question })).run.status, 'not-pinned');
      assert.equal((await analyzeDecision(payload, owner, { question, runPin: { scenarioKey, revisionId: revision.id, runId: run.id } })).run.status, 'unsupported');
      assert.equal((await analyzeDecision(payload, other, { question, runPin })).run.status, 'unavailable');
      assert.equal((await analyzeDecision(payload, owner, { question, runPin: { ...runPin, runId: incompleteRun.id } })).run.status, 'unavailable');
      assert.equal((await analyzeDecision(payload, owner, { question, runPin: { ...runPin, scenarioKey: 'wrong' } })).run.status, 'unavailable');
      await assert.rejects(reopenAnalysisDraft(payload, other, saved.id), status(404));
      await client.execute({ sql: 'UPDATE scenario_runs SET fingerprint = ? WHERE id = ?', args: ['mismatch', qualifiedRun.id] });
      try {
        assert.equal((await reopenAnalysisDraft(payload, owner, saved.id)).run.status, 'unavailable');
        await assert.rejects(save(runPin), status(404));
      } finally {
        await client.execute({ sql: 'UPDATE scenario_runs SET fingerprint = ? WHERE id = ?', args: [qualifiedRun.fingerprint, qualifiedRun.id] });
      }
      assert.deepEqual(await baseline(), history);
    });
  } finally { client.close(); await payload.destroy(); }
});
