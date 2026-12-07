import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { APIError } from 'payload';
import { approvePlan, readPlan, savePlan } from '@/features/production-plans/service';
import { planBodySchema } from '@/features/production-plans/snapshot';
import { publishWorkforce, readWorkforce, saveWorkforce } from '@/features/workforce/service';
import { snapshotSchema } from '@/features/workforce/snapshot';
import { withConnectedTarget } from '@/features/optimization/connected';
import { reportConnectedScheduler } from '@/features/optimization/report';
import { seedConnectedScheduler } from './fixtures/connected-scheduler';
import { planItem } from './fixtures/production-plans';

test('owned target persists both histories and receipts; failure and adapter mismatch clean only the owned directory', async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'connected-owned-test-'));
  const neighbor = await mkdtemp(join(root, 'neighbor-'));
  const previous = process.env.TMPDIR;
  process.env.TMPDIR = root;
  const remains = async () => assert.deepEqual((await readdir(root)).filter(name => !name.startsWith('tsx-')), [neighbor.split('/').at(-1)]);
  let firstTarget = '';
  try {
    await assert.rejects(withConnectedTarget(async ({ payload, target, read, businessRows }) => {
      firstTarget = target;
      const fixture = await seedConnectedScheduler(payload);
      const rows = await businessRows();
      assert.deepEqual(rows.plans.map(row => [row.plan_key, row.id, row.version]), fixture.plan.map(pin => [pin.planKey, pin.id, pin.version]));
      assert.deepEqual(rows.schedules.map(row => [row.schedule_key, row.id, row.version]), fixture.workforce.map(pin => [pin.scheduleKey, pin.id, pin.version]));
      assert.deepEqual(rows.recipes.map(row => [row.id, row.version_key]), fixture.contacts.map(row => [row.id, row.versionKey]));
      assert.deepEqual(rows.approvals.map(row => [row.id, row.revision_id]), [[fixture.approvalId, fixture.plan[0].id]]);
      assert.deepEqual(rows.publications.map(row => [row.id, row.published_version_id]), [[fixture.publicationReceiptId, fixture.workforce[0].id]]);

      const { plan: [plan1, plan2], workforce: [work1, work2], contacts } = fixture;
      const adminSession = await fixture.loginAdmin(), bakerSession = await fixture.loginBaker();
      const selection = { plan: plan1, workforce: work1 };
      const admin = (await payload.auth({ headers: adminSession })).user;
      const baker = (await payload.auth({ headers: bakerSession })).user;
      assert.equal(admin?.role, 'administrator'); assert.equal(baker?.role, 'baker');
      const baseline = await read(adminSession, selection, contacts);
      assert.ok(baseline.ok);
      assert.equal(baseline.lifecycle.plan.status, 'current_approved');
      assert.equal(baseline.lifecycle.workforce.status, 'official');
      const variants = await read(adminSession, { plan: plan2, workforce: work2 }, contacts);
      assert.ok(variants.ok);
      assert.equal(variants.lifecycle.plan.status, 'draft_variant');
      assert.equal(variants.lifecycle.workforce.status, 'draft_variant');
      assert.equal(variants.lifecycle.plan.current?.revisionId, plan1.id);
      assert.equal(variants.lifecycle.workforce.officialRevisionId, work1.id);
      const { items: storedItems } = planBodySchema.parse(JSON.parse(String(rows.plans[1].body)));
      const storedSchedule = snapshotSchema.parse(JSON.parse(String(rows.schedules[1].body)));
      assert.deepEqual(variants.fixture.planHistory[0].body.items, storedItems.map(
        ({ id, publicationId, versionKey, quantity, deadline }) => ({ id, publicationId, versionKey, quantity, deadline })));
      const contact = variants.fixture.workforceHistory[0].body;
      assert.deepEqual(contact.shifts[1].breaks[0], { id: 'shaping-pause', payment: 'paid',
        startAt: storedSchedule.shifts[1].breaks[0].startAt, endAt: storedSchedule.shifts[1].breaks[0].endAt });
      assert.doesNotMatch(JSON.stringify(variants), /Syntetyczna osoba|positionLabel|paidSeconds|approver|snapshot|example\.invalid/);

      for (const session of [new Headers(), new Headers({ cookie: 'payload-token=invalid' })]) {
        assert.deepEqual(await read(session, selection, contacts), { ok: false, code: 'authentication' });
      }
      assert.equal((await readPlan(payload, baker, plan1.planKey)).current?.revisionId, plan1.id);
      await assert.rejects(readWorkforce(payload, baker, work1.scheduleKey, work1.id), error => error instanceof APIError && error.status === 403);
      assert.deepEqual(await read(bakerSession, selection, contacts), { ok: false, code: 'workforce_source' });
      for (const pin of [{ ...plan1, planKey: 'missing' }, { ...plan1, id: 9999 }, { ...plan1, version: 2 }]) {
        assert.deepEqual(await read(adminSession, { ...selection, plan: pin }, contacts), { ok: false, code: 'plan_source' });
      }
      for (const pin of [{ ...work1, scheduleKey: 'missing' }, { ...work1, id: 9999 }, { ...work1, version: 2 }]) {
        assert.deepEqual(await read(adminSession, { ...selection, workforce: pin }, contacts), { ok: false, code: 'workforce_source' });
      }
      assert.deepEqual(await read(adminSession, selection, [{ ...contacts[0], versionKey: 'incorrect' }, contacts[1]]), { ok: false, code: 'plan_source' });

      const solve = async (pins: typeof selection) => {
        const result = reportConnectedScheduler(await read(adminSession, pins, contacts));
        assert.ok(result.ok && result.receipt.proposal, 'Connected distinguishing proof requires a checked witness');
        assert.equal(result.receipt.coverage.kind, 'known_subset');
        assert.ok(result.receipt.coverage.missing.some(row => row.rule === 'wait_window' && row.scope.operationId === 'bread-bake'));
        assert.deepEqual(result.receipt.sources?.plan, pins.plan);
        assert.deepEqual(result.receipt.sources?.workforce, pins.workforce);
        assert.equal(result.receipt.objective.version, 1);
        return { receipt: result.receipt, proposal: result.receipt.proposal };
      };
      const first = await solve(selection);
      const deadline = await solve({ ...selection, plan: plan2 });
      const staffed = await solve({ ...selection, workforce: work2 });
      const replay = await solve(selection);
      assert.equal(first.receipt.inputId, replay.receipt.inputId);
      assert.deepEqual(first.receipt.connected, replay.receipt.connected);
      assert.deepEqual(first.receipt.sources, replay.receipt.sources);
      assert.notEqual(first.receipt.inputId, deadline.receipt.inputId);
      assert.notEqual(first.receipt.inputId, staffed.receipt.inputId);
      assert.deepEqual(first.receipt.sources?.process, deadline.receipt.sources?.process);
      assert.deepEqual(first.receipt.sources?.process, staffed.receipt.sources?.process);
      assert.deepEqual(first.receipt.sources?.laborPolicy, deadline.receipt.sources?.laborPolicy);
      const completed = (witness: typeof first.proposal) => witness.operations.find(row => row.operationId === 'rolls-bake/1')?.endAt.instant;
      assert.equal(completed(first.proposal), '2026-12-08T06:00:00.000Z');
      assert.equal(completed(deadline.proposal), completed(first.proposal));
      const changedDue = deadline.receipt.connected.items.find(row => row.id === 'rolls')?.deadline.instant;
      assert.equal(changedDue, storedItems.find(row => row.id === 'rolls')?.deadline.instant);
      assert.equal(changedDue, '2026-12-08T05:55:00.000Z');
      assert.equal(deadline.proposal.score.tardinessMinutes - first.proposal.score.tardinessMinutes, 5);
      const shaping = (witness: typeof first.proposal) => witness.operations.find(row => row.operationId === 'rolls-shape')?.labor[0];
      assert.equal(shaping(first.proposal)?.workerId, 'baker-a');
      assert.equal(shaping(staffed.proposal)?.workerId, 'baker-b');
      assert.equal(shaping(staffed.proposal)?.startAt.instant, storedSchedule.shifts[1].breaks[0].startAt);
      assert.equal(shaping(staffed.proposal)?.endAt.instant, storedSchedule.shifts[1].breaks[0].endAt);
      assert.equal(staffed.proposal.score.extraPersonMinutes, 0);
      assert.deepEqual(first.receipt.scope?.pinnedLoads.filter(row => row.itemId === 'bread').map(row => row.pieces), [12, 12]);
      assert.equal(first.proposal.setups.length, 1);
      assert.equal(first.proposal.setups[0].end - first.proposal.setups[0].start, 15);
      assert.deepEqual(first.proposal.reservations.filter(row => row.resourceId === 'cold').map(row => [row.startAt.instant, row.endAt.instant]),
        [['2026-12-07T19:00:00.000Z', '2026-12-08T05:00:00.000Z']]);
      assert.deepEqual(first.proposal.operations.find(row => row.operationId === 'retard')?.labor, []);
      assert.equal(first.proposal.operations.find(row => row.operationId === 'fold')?.labor[0].workerId, 'baker-a');
      assert.deepEqual(await businessRows(), rows);

      const updatedApproval = await approvePlan(payload, admin, { planKey: plan1.planKey, revisionId: plan2.id,
        expectedApprovalId: fixture.approvalId, requestKey: randomUUID() });
      const cancel = await publishWorkforce(payload, admin, { scheduleKey: work1.scheduleKey, revisionId: work1.id,
        expectedVersion: 2, expectedReceiptId: fixture.publicationReceiptId, requestKey: randomUUID(), kind: 'cancel', reason: 'Unprinted fixture reason' });
      const historical = await read(adminSession, selection, contacts);
      assert.ok(historical.ok);
      assert.deepEqual(historical.fixture, baseline.fixture);
      assert.deepEqual(historical.lifecycle.plan, { status: 'historical_approved', selectedApprovalId: fixture.approvalId,
        current: { id: updatedApproval.id, revisionId: plan2.id } });
      assert.deepEqual(historical.lifecycle.workforce, { status: 'historical_cancelled', selectedPublicationId: fixture.publicationReceiptId,
        selectedCancellationId: cancel.id, officialRevisionId: null, current: { id: cancel.id, revisionId: work1.id, kind: 'cancel' } });
      const historicalReport = reportConnectedScheduler(historical);
      assert.ok(historicalReport.ok);
      assert.equal(historicalReport.receipt.inputId, first.receipt.inputId);

      const uncertainty = await saveWorkforce(payload, admin, { scheduleKey: 'uncertain-workforce', expectedVersion: 0,
        expectedReceiptId: null, requestKey: randomUUID(), input: { ...storedSchedule.input, shifts: storedSchedule.input.shifts.filter(shift => shift.workerId === 'baker-a'),
          workers: [{ ...storedSchedule.input.workers[0], skills: [{ id: 'baker', name: 'Wypiek', state: 'unknown' }, { id: 'packer', name: 'Pakowanie', state: 'absent' }],
            availability: { known: false, intervals: [] } }] } });
      const { scheduleKey, id, version } = uncertainty;
      const uncertain = await read(adminSession, { plan: plan1, workforce: { scheduleKey, id, version } }, contacts);
      assert.ok(uncertain.ok);
      assert.deepEqual(uncertain.fixture.workforceHistory[0].body.input.workers, [{ id: 'baker-a',
        skills: [{ id: 'baker', state: 'unknown' }, { id: 'packer', state: 'absent' }], availability: { known: false, intervals: [] } }]);
      const unevaluated = reportConnectedScheduler(uncertain);
      assert.ok(unevaluated.ok);
      assert.equal(unevaluated.receipt.status, 'not_evaluated');
      assert.equal(unevaluated.receipt.coverage.kind, 'not_checked');
      assert.equal(unevaluated.receipt.proof, 'none');
      assert.equal(unevaluated.receipt.proposal, undefined);

      const password = randomBytes(32).toString('hex'), email = 'history-owner@example.invalid';
      const owner = await payload.create({ collection: 'users', data: { email, password, role: 'administrator' } });
      const flour = await payload.create({ collection: 'ingredients', data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
      const recipe = await payload.create({ collection: 'recipes', user: owner, overrideAccess: false, data: {
        name: 'Private fixture marker', audience: 'editors', yield: 1, standalone: true, description: 'Private body',
        ingredients: [{ ingredient: flour.id, mass: '1' }], process: [{ instruction: 'Wypiek' }], publishNow: true,
      } });
      const privatePublication = (await payload.find({ collection: 'publications', user: owner, overrideAccess: false,
        where: { recipe: { equals: recipe.id } } })).docs[0];
      const publicItems = contacts.map(item => ({ ...planItem(item.id), id: item.itemId }));
      const publicV1 = await savePlan(payload, owner, { planKey: 'mixed-history', expectedVersion: 0, requestKey: randomUUID(), items: publicItems });
      await savePlan(payload, owner, { planKey: publicV1.planKey, expectedVersion: 1, requestKey: randomUUID(),
        items: [...publicItems, { ...planItem(privatePublication.id), id: 'private-item' }] });
      const control = await savePlan(payload, owner, { planKey: 'public-control', expectedVersion: 0, requestKey: randomUUID(), items: publicItems });
      const publicPin = { planKey: publicV1.planKey, id: publicV1.id, version: publicV1.version };
      assert.equal((await readPlan(payload, owner, publicPin.planKey)).revisions.length, 2);
      await payload.update({ collection: 'users', id: owner.id, data: { role: 'baker' } });
      const { token } = await payload.login({ collection: 'users', data: { email, password } });
      assert.ok(token);
      const ownerSession = new Headers({ cookie: `payload-token=${token}` });
      const downgraded = (await payload.auth({ headers: ownerSession })).user;
      assert.equal(downgraded?.role, 'baker');
      assert.equal((await readPlan(payload, downgraded, control.planKey)).revisions[0].id, control.id);
      const notFound = (error: Error) => error instanceof APIError && error.status === 404;
      await assert.rejects(readPlan(payload, downgraded, publicPin.planKey), notFound);
      assert.deepEqual(await read(ownerSession, { ...selection, plan: publicPin }, contacts), { ok: false, code: 'plan_source' });
      await assert.rejects(readPlan(payload, downgraded, plan1.planKey), notFound);
      assert.deepEqual(await read(ownerSession, selection, contacts), { ok: false, code: 'plan_source' });
      throw new Error('proof of cleanup after execution failure');
    }), /proof of cleanup/);
    await remains();
    // The pinned config is already loaded for the first target. Recreate that exact
    // path as a neighbor; the next invocation must not treat it as owned.
    const firstPath = fileURLToPath(firstTarget);
    await mkdir(dirname(firstPath));
    const sentinel = createClient({ url: firstTarget });
    try { await sentinel.execute('CREATE TABLE sentinel (value TEXT)'); }
    finally { sentinel.close(); }
    const before = await readFile(firstPath);
    await assert.rejects(withConnectedTarget(async () => assert.fail('mismatched adapter opened')), /not the owned SQLite/);
    assert.deepEqual(await readFile(firstPath), before);
    await rm(dirname(firstPath), { recursive: true });
    await remains();
  } finally {
    if (previous === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = previous;
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI rejects external selections and leaves an ambient SQLite target untouched', async () => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'connected-test-'));
  const path = join(root, 'neighbor.db');
  const target = pathToFileURL(path).href;
  try {
    const sentinel = createClient({ url: target });
    try { await sentinel.execute('CREATE TABLE sentinel (value TEXT)'); }
    finally { sentinel.close(); }
    const before = await readFile(path);
    const env = { ...process.env, TMPDIR: root, DATABASE_URI: target, CONFIRM_DATABASE_URI: target,
      VERIFIED_BACKUP_PATH: path, PAYLOAD_SECRET: 'ambient-secret-not-for-demo' };
    for (const args of [[target], [path], ['https://example.invalid'], ['evidence', path], ['unknown'], []]) {
      const { status, stdout, stderr } = spawnSync(process.execPath,
        ['--import', 'tsx', 'scripts/connected-scheduler-demo.ts', ...args], { env, encoding: 'utf8', timeout: 60_000 });
      assert.equal(status, 1);
      assert.equal(stdout, '');
      assert.equal(stderr.trim(), 'Connected scheduler: invalid case.');
      assert.deepEqual((await readdir(root)).filter(name => !name.startsWith('tsx-')), ['neighbor.db']);
    }
    const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/connected-scheduler-demo.ts', 'evidence'],
      { env, encoding: 'utf8', timeout: 60_000 });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.ok(!result.stdout.includes(root) && !result.stdout.includes(env.PAYLOAD_SECRET));
    const evidence = JSON.parse(result.stdout);
    assert.deepEqual(evidence.denials, { baker: { ok: false, code: 'workforce_source' }, anonymous: { ok: false, code: 'authentication' } });
    assert.equal(evidence.businessRowsUnchanged, true);
    const { baseline, changedPlan, changedWorkforce, replay } = evidence.receipts;
    assert.equal(baseline.inputId, replay.inputId);
    assert.equal(baseline.proposal.score.tardinessMinutes, 0);
    assert.equal(changedPlan.proposal.score.tardinessMinutes, 5);
    assert.equal(changedWorkforce.proposal.operations.find((row: { operationId: string }) => row.operationId === 'rolls-shape').labor[0].workerId, 'baker-b');
    assert.doesNotMatch(result.stdout, /payload-token|example\.invalid|Syntetyczna osoba|Syntetyczny wypiek/);
    assert.deepEqual((await readdir(root)).filter(name => !name.startsWith('tsx-')), ['neighbor.db']);
    assert.deepEqual(await readFile(path), before);
  } finally { await rm(root, { recursive: true, force: true }); }
});
