import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, createLocalReq, getPayload, type PayloadRequest } from 'payload';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { saveOrder, verifyOrder, confirmOrder, requiredAcknowledgments, QualificationConflict, IntakeIdentityConflict, type OrderRevision, type OrderVerification } from '@/features/b2b-orders/service';
import { saveOrderSchema, verifyOrderSchema, confirmOrderSchema, canonical } from '@/features/b2b-orders/commands';
import { orderAppend, orderTransaction } from '@/features/b2b-orders/access';
import { b2bFixture, b2bSupportedCheck } from './fixtures/b2b-orders';
import { down, up } from '@/migrations/20261203_200444_b2b_orders';

test('B2B atomic immutable transitions, exact replay, qualifications, access and races', async t => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-b2b-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
  assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const client = createClient({ url: process.env.DATABASE_URI });
  const rows = async () => Promise.all(['b2b_order_revisions', 'b2b_order_verifications', 'b2b_order_confirmations'].map(async table => (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
  try {
    const admin = await payload.create({ collection: 'users', data: { email: 'admin@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
    const command = { orderKey: randomUUID(), requestKey: randomUUID(), expectedRevisionId: null, expectedVerificationId: null, expectedConfirmationId: null, input: b2bFixture() };
    const before = await rows();
    const hooks = payload.collections['b2b-order-revisions'].config.hooks!.afterChange ??= [];
    hooks.push(() => { throw new Error('injected after INSERT'); });
    try { await assert.rejects(saveOrder(payload, admin, command)); } finally { hooks.pop(); }
    assert.deepEqual(await rows(), before); assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
    const originalBegin = payload.db.beginTransaction; payload.db.beginTransaction = async () => null;
    try { await assert.rejects(saveOrder(payload, admin, command), error => error instanceof APIError && error.status === 503); } finally { payload.db.beginTransaction = originalBegin; }
    payload.db.beginTransaction = async () => 'no-live-session';
    try { await assert.rejects(saveOrder(payload, admin, command), error => error instanceof APIError && error.status === 503); } finally { payload.db.beginTransaction = originalBegin; }
    const locker = createClient({ url: process.env.DATABASE_URI });
    await locker.execute('BEGIN IMMEDIATE');
    try { await assert.rejects(saveOrder(payload, admin, command), error => error instanceof APIError && error.status === 409); } finally { await locker.execute('ROLLBACK'); }
    await locker.execute('BEGIN'); await locker.execute('SELECT * FROM b2b_order_revisions');
    try { await assert.rejects(saveOrder(payload, admin, command), error => error instanceof APIError && error.status === 503); } finally { await locker.execute('ROLLBACK'); locker.close(); }
    assert.deepEqual(await rows(), before); assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
    const revision = await saveOrder(payload, admin, command);
    assert.deepEqual(await saveOrder(payload, admin, command), revision);
    const verification = await verifyOrder(payload, admin, { orderKey: command.orderKey, requestKey: randomUUID(), revisionId: revision.id, expectedRevisionId: revision.id, expectedVerificationId: null, expectedConfirmationId: null, checks: command.input.checks, note: 'Syntetyczna weryfikacja.' });
    assert.equal(verification.body.snapshot.commercial.status, 'failed');
    await assert.rejects(confirmOrder(payload, admin, { orderKey: command.orderKey, requestKey: randomUUID(), revisionId: revision.id, verificationId: verification.id, expectedRevisionId: revision.id, expectedVerificationId: verification.id, expectedConfirmationId: null, decision: { intent: 'confirm', reason: 'Jawna decyzja.', acknowledgments: requiredAcknowledgments(verification.body.snapshot.capacity) } }));
    const req = await createLocalReq({ user: admin, context: { b2b: 'b2b-service' } }, payload);
    const id = await payload.db.beginTransaction(); assert.ok(id); req.transactionID = id;
    try { await assert.rejects(payload.create({ collection: 'b2b-order-revisions', req, overrideAccess: true, data: { ...revision, actor: admin.id, requestKey: randomUUID(), fingerprint: 'forged', schemaVersion: 1 } })); } finally { await payload.db.rollbackTransaction(id); }

    const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
    const recipe = await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Syntetyczny A', audience: 'bakers', standalone: true, yield: 10, description: 'Syntetyczna receptura.', ingredients: [{ ingredient: flour.id, mass: '500' }], process: [{ instruction: 'Wypiek.' }], publishNow: true } });
    const publication = (await payload.find({ collection: 'publications', user: admin, overrideAccess: false, depth: 0 })).docs[0];
    assert.equal(publication.recipe, recipe.id);
    const input = (reference = randomUUID()) => { const draft = b2bFixture(); draft.source.orderReference = reference; draft.agreement.rows[0].publicationId = publication.id; return draft; };
    const newSave = (draft = input()) => ({ ...command, orderKey: randomUUID(), requestKey: randomUUID(), input: draft });
    const check = (target: OrderRevision, previous: OrderVerification | null = null) => ({ orderKey: target.orderKey, requestKey: randomUUID(), revisionId: target.id, expectedRevisionId: target.id, expectedVerificationId: previous?.id ?? null, expectedConfirmationId: null, checks: structuredClone(target.body.input.checks), note: 'Ręczne sprawdzenie.' });
    const confirm = (target: OrderRevision, checked: OrderVerification) => ({ orderKey: target.orderKey, requestKey: randomUUID(), revisionId: target.id, verificationId: checked.id, expectedRevisionId: target.id, expectedVerificationId: checked.id, expectedConfirmationId: null, decision: { intent: 'confirm' as const, reason: 'Akceptuję zapisane ograniczenia na podstawie ręcznej decyzji.', acknowledgments: requiredAcknowledgments(checked.body.snapshot.capacity) } });
    const edit = (target: OrderRevision, checked: OrderVerification | null = null) => ({ ...newSave(target.body.input), orderKey: target.orderKey, expectedRevisionId: target.id, expectedVerificationId: checked?.id ?? null });
    const tables = ['recipes', 'publications', 'plan_revisions', 'plan_approvals', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons', 'sales_admission_rows', 'sales_admission_batches', 'workforce_plan_versions', 'workforce_publications'];
    const legacy = async () => Promise.all(tables.map(async table => (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
    const legacyBefore = await legacy();
    const isConflict = (error: Error) => error instanceof APIError && error.status === 409;

    await t.test('failed and passed verification preserve saved business input, server publications and exact lineage', async () => {
      const bad = input(); bad.items[0].sku = 'B'; bad.items[0].quantity = '10'; bad.items[0].unitPricePLN = '7';
      const save = newSave(bad), first = await saveOrder(payload, admin, save);
      const firstCheckCommand = check(first), failed = await verifyOrder(payload, admin, firstCheckCommand);
      assert.equal(failed.body.snapshot.commercial.status, 'failed');
      assert.deepEqual(failed.body.snapshot.commercial.issues.filter(issue => ['sku', 'moq', 'price-mismatch'].includes(issue.code)).map(issue => issue.code).sort(), ['moq', 'price-mismatch', 'sku']);
      const originalFirst = await payload.findByID({ collection: 'b2b-order-revisions', id: first.id, user: admin, overrideAccess: false, depth: 0 });
      const corrected = structuredClone(first.body.input); corrected.items[0] = { ...input().items[0] };
      const next = await saveOrder(payload, admin, { ...edit(first, failed), input: corrected });
      const verifyCommand = check(next, failed); verifyCommand.checks.WRK = { state: 'unverified', basis: 'Weryfikacja ma własne surowe dane sprawdzenia.' };
      const passed = await verifyOrder(payload, admin, verifyCommand);
      assert.equal(passed.body.snapshot.commercial.status, 'passed');
      assert.deepEqual(passed.body.snapshot.publicationEvidence, { status: 'read', publications: [{ id: publication.id, versionKey: publication.versionKey, name: 'Syntetyczny A' }] });
      assert.deepEqual(passed.body.checks, verifyCommand.checks); assert.notDeepEqual(passed.body.checks, next.body.input.checks);
      assert.deepEqual(passed.body.snapshot.input, { ...next.body.input, checks: verifyCommand.checks });
      assert.equal(passed.actor, admin.id); assert.ok(Date.parse(passed.createdAt)); assert.ok(Date.parse(passed.body.snapshot.evaluatedAt));
      const finalCommand = confirm(next, passed), final = await confirmOrder(payload, admin, finalCommand);
      assert.equal(final.body.capacity.label, 'Wykonalność niezweryfikowana');
      assert.deepEqual(final.body.decision, finalCommand.decision);
      assert.equal(final.revisionId, next.id); assert.equal(final.verificationId, passed.id); assert.equal(final.actor, admin.id);
      assert.equal(final.body.revisionDigest, passed.body.revisionDigest);
      assert.deepEqual(await saveOrder(payload, admin, save), first);
      assert.deepEqual(await verifyOrder(payload, admin, firstCheckCommand), failed);
      assert.deepEqual(await verifyOrder(payload, admin, verifyCommand), passed);
      assert.deepEqual(await confirmOrder(payload, admin, finalCommand), final);
      assert.deepEqual(await confirmOrder(payload, admin, { ...finalCommand, requestKey: randomUUID() }), final);
      await assert.rejects(confirmOrder(payload, admin, { ...finalCommand, requestKey: randomUUID(), decision: { ...finalCommand.decision, reason: 'Inna decyzja.' } }), isConflict);
      await assert.rejects(confirmOrder(payload, admin, { ...finalCommand, requestKey: randomUUID(), verificationId: failed.id }), isConflict);
      await assert.rejects(saveOrder(payload, admin, { ...edit(next, passed), expectedConfirmationId: final.id }), /tylko do odczytu/);
      await assert.rejects(verifyOrder(payload, admin, { ...check(next, passed), expectedConfirmationId: final.id }), /tylko do odczytu/);
      await assert.rejects(saveOrder(payload, admin, { ...save, expectedVerificationId: failed.id }), /Klucz/);
      await assert.rejects(verifyOrder(payload, admin, { ...verifyCommand, note: 'Zmieniona treść.' }), /Klucz/);
      await assert.rejects(confirmOrder(payload, admin, { ...finalCommand, decision: { ...finalCommand.decision, acknowledgments: [] } }), /Klucz/);
      assert.deepEqual(await payload.findByID({ collection: 'b2b-order-revisions', id: first.id, user: admin, overrideAccess: false, depth: 0 }), originalFirst);
      assert.equal((await payload.findByID({ collection: 'b2b-order-revisions', id: next.id, user: admin, overrideAccess: false, depth: 0 })).knownIntakeIdentity, null);
      assert.equal((await payload.findByID({ collection: 'b2b-order-revisions', id: next.id, user: admin, overrideAccess: false, depth: 0 })).previousRevision, first.id);
      const storedCheck = await payload.findByID({ collection: 'b2b-order-verifications', id: passed.id, user: admin, overrideAccess: false, depth: 0 });
      assert.equal(storedCheck.previousVerification, failed.id);
    });

    await t.test('known intake identity is explicit v1-only; identical content with independent references stays independent', async () => {
      const draft = input(), first = await saveOrder(payload, admin, newSave(draft));
      await assert.rejects(saveOrder(payload, admin, newSave(draft)), error => error instanceof IntakeIdentityConflict && error.existingOrderKey === first.orderKey);
      const second = await saveOrder(payload, admin, newSave({ ...draft, source: { ...draft.source, orderReference: 'independent' } }));
      assert.notEqual(first.orderKey, second.orderKey);
      await assert.rejects(saveOrder(payload, admin, { ...edit(first), input: { ...draft, source: { ...draft.source, namespace: 'changed' } } }), /Tożsamość/);
      // Tuples are encoded without delimiter ambiguity.
      const a = input(); a.source.namespace = 'a|b'; a.source.customerReference = 'c';
      const b = structuredClone(a); b.source.namespace = 'a'; b.source.customerReference = 'b|c';
      await saveOrder(payload, admin, newSave(a)); await saveOrder(payload, admin, newSave(b));
    });

    await t.test('stale bases, foreign targets, invalid/unsupported commercial data and missing deliberate decision append nothing', async () => {
      const first = await saveOrder(payload, admin, newSave()), other = await saveOrder(payload, admin, newSave());
      const checked = await verifyOrder(payload, admin, check(first));
      const next = await saveOrder(payload, admin, edit(first, checked));
      const before = await rows();
      await assert.rejects(verifyOrder(payload, admin, check(first, checked)), isConflict);
      await assert.rejects(confirmOrder(payload, admin, confirm(first, checked)), isConflict);
      await assert.rejects(confirmOrder(payload, admin, { ...confirm(next, checked), revisionId: other.id }), isConflict);
      await assert.rejects(confirmOrder(payload, admin, { ...confirm(next, checked), orderKey: other.orderKey }), isConflict);
      await assert.rejects(confirmOrder(payload, admin, { ...confirm(next, checked), decision: { intent: 'confirm', reason: '', acknowledgments: [] } }));
      assert.deepEqual(await rows(), before);
      for (const invalid of ['failed', 'unsupported'] as const) {
        const draft = input(); if (invalid === 'failed') draft.items[0].quantity = '-1'; else draft.agreement.boundary = 'unspecified';
        const target = await saveOrder(payload, admin, newSave(draft)), checkResult = await verifyOrder(payload, admin, check(target));
        assert.equal(checkResult.body.snapshot.commercial.status, invalid);
        const beforeConfirm = await rows(); await assert.rejects(confirmOrder(payload, admin, confirm(target, checkResult)), error => error instanceof APIError && error.status === 400);
        assert.deepEqual(await rows(), beforeConfirm);
      }
    });

    await t.test('source read failure differs from empty; exact replay does not read current source', async () => {
      const target = await saveOrder(payload, admin, newSave()), verifyCommand = check(target);
      const sourceHooks = payload.collections.publications.config.hooks!.beforeOperation ??= [];
      const beforeQueryFault = await rows();
      sourceHooks.push(({ operation }) => { if (operation === 'read') throw new Error('private source failure'); });
      try { await assert.rejects(verifyOrder(payload, admin, verifyCommand), error => error instanceof APIError && error.status === 503); }
      finally { sourceHooks.pop(); }
      assert.deepEqual(await rows(), beforeQueryFault);
      assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
      const readHooks = payload.collections.publications.config.hooks!.afterRead ??= [];
      let sourceCalls = 0;
      readHooks.push(({ doc }) => { sourceCalls++; return { ...doc, snapshot: {} }; });
      let failure: OrderVerification;
      try {
        failure = await verifyOrder(payload, admin, verifyCommand);
        assert.deepEqual(failure.body.snapshot.publicationEvidence, { status: 'failed' });
        assert.ok(failure.body.snapshot.commercial.issues.some(issue => issue.code === 'source-failed'));
        const calls = sourceCalls;
        assert.deepEqual(await verifyOrder(payload, admin, verifyCommand), failure); assert.equal(sourceCalls, calls);
      } finally { readHooks.pop(); }
      const unavailable = input(); unavailable.agreement.rows[0].publicationId = 999999;
      const emptyTarget = await saveOrder(payload, admin, newSave(unavailable));
      const empty = await verifyOrder(payload, admin, check(emptyTarget));
      assert.deepEqual(empty.body.snapshot.publicationEvidence, { status: 'read', publications: [] });
      assert.ok(empty.body.snapshot.commercial.issues.some(issue => issue.code === 'publication-mapping'));
      const passed = await verifyOrder(payload, admin, check(target, failure));
      assert.equal(passed.body.snapshot.commercial.status, 'passed');
      assert.deepEqual(await verifyOrder(payload, admin, verifyCommand), failure);
    });

    await t.test('expiry requires refreshed exact scope acknowledgments and new deliberate intent; confirmed 50 never shrinks', async () => {
      const fifty = input(); fifty.items[0].quantity = '50';
      const old = await saveOrder(payload, admin, newSave(fifty)), oldCheck = await verifyOrder(payload, admin, check(old));
      const oldReceipt = await confirmOrder(payload, admin, confirm(old, oldCheck));
      const oldStored = await payload.findByID({ collection: 'b2b-order-confirmations', id: oldReceipt.id, user: admin, overrideAccess: false, depth: 0 });
      const target = await saveOrder(payload, admin, newSave());
      const now = Date.now(), expires = new Date(now + 800).toISOString();
      const supported = { ...b2bSupportedCheck(), checkedAt: new Date(now - 1000).toISOString(), validUntil: expires };
      const checked = await verifyOrder(payload, admin, { ...check(target), checks: { WRK: supported, OPT: { ...supported, state: 'limited', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] }, STK: { state: 'missing', basis: 'Brak STK.' } } });
      assert.equal(checked.body.snapshot.capacity.checks[0].state, 'supported');
      assert.equal(checked.body.snapshot.capacity.bounds[0].maximum, '20');
      const pending = confirm(target, checked), before = await rows();
      await new Promise(resolve => setTimeout(resolve, Math.max(0, Date.parse(expires) - Date.now() + 30)));
      let refreshed;
      try { await confirmOrder(payload, admin, pending); assert.fail('expired confirmation must not succeed'); }
      catch (error) { assert.ok(error instanceof QualificationConflict); refreshed = error.capacity; }
      assert.deepEqual(await rows(), before);
      assert.equal(refreshed.checks[0].state, 'stale'); assert.equal(refreshed.checks[1].state, 'stale');
      const receipt = await confirmOrder(payload, admin, { ...pending, requestKey: randomUUID(), decision: { ...pending.decision, acknowledgments: requiredAcknowledgments(refreshed) } });
      assert.equal(receipt.body.capacity.label, 'Wykonalność niezweryfikowana');
      assert.equal(receipt.body.capacity.checks[0].state, 'stale');
      assert.deepEqual(await payload.findByID({ collection: 'b2b-order-confirmations', id: oldReceipt.id, user: admin, overrideAccess: false, depth: 0 }), oldStored);
      assert.equal(old.body.input.items[0].quantity, '50');
      const limitedTarget = await saveOrder(payload, admin, newSave());
      const limited = await verifyOrder(payload, admin, { ...check(limitedTarget), checks: { ...limitedTarget.body.input.checks, OPT: { ...supported, validUntil: new Date(Date.now() + 60000).toISOString(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] } } });
      const limitedReceipt = await confirmOrder(payload, admin, confirm(limitedTarget, limited));
      assert.equal(limitedReceipt.body.capacity.bounds[0].maximum, '20'); assert.equal(limitedTarget.body.input.items[0].quantity, '30');
      assert.deepEqual(await payload.findByID({ collection: 'b2b-order-confirmations', id: oldReceipt.id, user: admin, overrideAccess: false, depth: 0 }), oldStored);
    });

    await t.test('actual SQL races commit one competing intent and preserve cardinality', async () => {
      const oneWinner = async (operations: Promise<object>[]) => {
        const results = await Promise.allSettled(operations);
        assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
        for (const result of results) if (result.status === 'rejected') assert.ok(isConflict(result.reason));
      };
      const first = await saveOrder(payload, admin, newSave());
      await oneWinner([saveOrder(payload, admin, edit(first)), saveOrder(payload, admin, edit(first))]);
      const second = await saveOrder(payload, admin, newSave());
      await oneWinner([saveOrder(payload, admin, edit(second)), verifyOrder(payload, admin, check(second))]);
      const third = await saveOrder(payload, admin, newSave()), thirdCheck = await verifyOrder(payload, admin, check(third));
      await oneWinner([verifyOrder(payload, admin, check(third, thirdCheck)), confirmOrder(payload, admin, confirm(third, thirdCheck))]);
      const fourth = await saveOrder(payload, admin, newSave()), fourthCheck = await verifyOrder(payload, admin, check(fourth));
      const confirmation = confirm(fourth, fourthCheck);
      await oneWinner([confirmOrder(payload, admin, confirmation), confirmOrder(payload, admin, { ...confirmation, requestKey: randomUUID(), decision: { ...confirmation.decision, reason: 'Inna decyzja konkurenta.' } })]);
      assert.equal((await payload.count({ collection: 'b2b-order-confirmations', user: admin, overrideAccess: false, where: { orderKey: { equals: fourth.orderKey } } })).totalDocs, 1);
      const fifth = await saveOrder(payload, admin, newSave()), fifthCheck = await verifyOrder(payload, admin, check(fifth));
      const same = confirm(fifth, fifthCheck);
      const results = await Promise.allSettled([confirmOrder(payload, admin, same), confirmOrder(payload, admin, same)]);
      assert.ok(results.some(result => result.status === 'fulfilled'));
      const receipt = await confirmOrder(payload, admin, same);
      assert.equal((await payload.count({ collection: 'b2b-order-confirmations', user: admin, overrideAccess: false, where: { orderKey: { equals: fifth.orderKey } } })).totalDocs, 1);
      for (const result of results) if (result.status === 'fulfilled') assert.deepEqual(result.value, receipt);
    });

    await t.test('the supported 100-line scope remains deliberately confirmable within command bounds', async () => {
      const draft = input();
      draft.items = Array.from({ length: 100 }, (_, i) => ({ ...draft.items[0], id: `${String(i).padStart(3, '0')}${'L'.repeat(125)}` }));
      const target = await saveOrder(payload, admin, newSave(draft));
      const scoped = { ...b2bSupportedCheck(), state: 'limited' as const, checkedAt: new Date(Date.now() - 1000).toISOString(), validUntil: new Date(Date.now() + 60000).toISOString(), lineIds: draft.items.map(item => item.id), residuals: draft.items.map(item => ({ lineId: item.id, quantity: '20', unit: 'piece' as const })) };
      const checked = await verifyOrder(payload, admin, { ...check(target), checks: { ...draft.checks, OPT: scoped } });
      assert.equal(checked.body.snapshot.commercial.status, 'passed');
      assert.equal(checked.body.snapshot.capacity.bounds.length, 100);
      const receipt = await confirmOrder(payload, admin, confirm(target, checked));
      assert.equal(receipt.body.capacity.bounds.length, 100);
    });

    await t.test('verification and confirmation after-INSERT/COMMIT faults leave every B2B row unchanged', async () => {
      const target = await saveOrder(payload, admin, newSave()), verifyCommand = check(target);
      const verifyHooks = payload.collections['b2b-order-verifications'].config.hooks!.afterChange ??= [];
      const before = await rows(); verifyHooks.push(() => { throw new Error('verification INSERT fault'); });
      try { await assert.rejects(verifyOrder(payload, admin, verifyCommand)); } finally { verifyHooks.pop(); }
      assert.deepEqual(await rows(), before);
      const reader = createClient({ url: process.env.DATABASE_URI! });
      const commitFault = async (operation: () => Promise<object>) => {
        const beforeFault = await rows(); await reader.execute('BEGIN'); await reader.execute('SELECT * FROM b2b_order_revisions');
        try { await assert.rejects(operation(), error => error instanceof APIError && error.status === 503); } finally { await reader.execute('ROLLBACK'); }
        assert.deepEqual(await rows(), beforeFault); assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
      };
      try {
        await commitFault(() => verifyOrder(payload, admin, verifyCommand));
        const checked = await verifyOrder(payload, admin, verifyCommand), confirmation = confirm(target, checked);
        const confirmationHooks = payload.collections['b2b-order-confirmations'].config.hooks!.afterChange ??= [];
        const beforeConfirm = await rows(); confirmationHooks.push(() => { throw new Error('confirmation INSERT fault'); });
        try { await assert.rejects(confirmOrder(payload, admin, confirmation)); } finally { confirmationHooks.pop(); }
        assert.deepEqual(await rows(), beforeConfirm);
        await commitFault(() => confirmOrder(payload, admin, confirmation));
        const receipt = await confirmOrder(payload, admin, confirmation); assert.deepEqual(await confirmOrder(payload, admin, confirmation), receipt);
      } finally { reader.close(); }
    });

    await t.test('all collections reject direct/bypass/forged writes and private reads for nonadministrators; audit-only actors cannot be deleted', async () => {
      const editor = await payload.create({ collection: 'users', data: { email: 'editor@example.invalid', password: randomBytes(32).toString('hex'), role: 'editor' } });
      const baker = await payload.create({ collection: 'users', data: { email: 'baker@example.invalid', password: randomBytes(32).toString('hex'), role: 'baker' } });
      const verifier = await payload.create({ collection: 'users', data: { email: 'verifier@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
      const confirmer = await payload.create({ collection: 'users', data: { email: 'confirmer@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
      const target = await saveOrder(payload, admin, newSave()), checked = await verifyOrder(payload, verifier, check(target)), receipt = await confirmOrder(payload, confirmer, confirm(target, checked));
      for (const actor of [admin, verifier, confirmer]) await assert.rejects(payload.delete({ collection: 'users', id: actor.id, user: admin, overrideAccess: true }), /retencji/);
      const before = await rows();
      for (const actor of [null, editor, baker]) {
        await assert.rejects(saveOrder(payload, actor, newSave()), error => error instanceof APIError && error.status === 403);
        await assert.rejects(verifyOrder(payload, actor, check(target)), error => error instanceof APIError && error.status === 403);
        await assert.rejects(confirmOrder(payload, actor, confirm(target, checked)), error => error instanceof APIError && error.status === 403);
        for (const [collection, id] of [['b2b-order-revisions', target.id], ['b2b-order-verifications', checked.id], ['b2b-order-confirmations', receipt.id]] as const) {
          await assert.rejects(payload.find({ collection, user: actor, overrideAccess: false, depth: 5 }));
          await assert.rejects(payload.findByID({ collection, id, user: actor, overrideAccess: false, depth: 5 }));
        }
      }
      for (const [collection, id] of [['b2b-order-revisions', target.id], ['b2b-order-verifications', checked.id], ['b2b-order-confirmations', receipt.id]] as const) {
        const doc = await payload.findByID({ collection, id, user: admin, overrideAccess: false, depth: 0 });
        for (const overrideAccess of [false, true]) {
          const data = { ...doc, id: undefined, createdAt: undefined, updatedAt: undefined, actor: admin.id, requestKey: randomUUID(), orderKey: randomUUID(), knownIntakeIdentity: undefined };
          await assert.rejects(payload.create({ collection, user: admin, overrideAccess, data }), error => error instanceof APIError && error.status === 403);
          await assert.rejects(payload.update({ collection, id, user: admin, overrideAccess, data: {} }), error => error instanceof APIError && error.status === 403);
          await assert.rejects(payload.delete({ collection, id, user: admin, overrideAccess }), error => error instanceof APIError && error.status === 403);
        }
        const forgedReq = await createLocalReq({ user: admin, context: { b2b: true, authority: 'b2b-service' } }, payload);
        const transactionId = await payload.db.beginTransaction(); assert.ok(transactionId); forgedReq.transactionID = transactionId;
        try { await assert.rejects(payload.create({ collection, req: forgedReq, overrideAccess: true, data: { ...doc, id: undefined, actor: admin.id, orderKey: randomUUID(), knownIntakeIdentity: undefined, requestKey: randomUUID() } }), error => error instanceof APIError && error.status === 403); }
        finally { await payload.db.rollbackTransaction(transactionId); }
      }
      let completedReq: PayloadRequest | null = null;
      await orderTransaction(payload, admin, async req => {
        completedReq = req;
        assert.equal(orderAppend({ req }), true);
        req.user = verifier;
        assert.equal(orderAppend({ req }), false, 'authority must stay bound to the original actor');
        req.user = admin;
        const transactionId = req.transactionID;
        req.transactionID = 'not-a-live-session';
        assert.equal(orderAppend({ req }), false, 'a private capability alone is not a transaction');
        req.transactionID = transactionId;
      });
      assert.ok(completedReq);
      assert.equal(orderAppend({ req: completedReq }), false, 'completed request must lose append authority');
      assert.deepEqual(await rows(), before);
      // Same key is actor-scoped, not a way to disclose another actor's receipt.
      const reused = randomUUID();
      const a = await saveOrder(payload, admin, { ...newSave(), requestKey: reused });
      const b = await saveOrder(payload, verifier, { ...newSave(), requestKey: reused });
      assert.notEqual(a.id, b.id);
    });

    await t.test('strict whole-command schemas reject injected authority/results and envelope overflow', async () => {
      const save = newSave(), target = await saveOrder(payload, admin, save), verify = check(target), checked = await verifyOrder(payload, admin, verify), confirmation = confirm(target, checked);
      const before = await rows();
      for (const injected of [{ actor: admin.id }, { context: { b2b: true } }, { result: { status: 'passed' } }, { createdAt: new Date().toISOString() }]) {
        assert.equal(saveOrderSchema.safeParse({ ...save, ...injected }).success, false);
        assert.equal(verifyOrderSchema.safeParse({ ...verify, ...injected }).success, false);
        assert.equal(confirmOrderSchema.safeParse({ ...confirmation, ...injected }).success, false);
      }
      const large = input();
      large.items = Array.from({ length: 100 }, (_, i) => ({ ...large.items[0], id: `L${i}`, sku: 'S'.repeat(128), contractRowId: 'R'.repeat(128) }));
      large.agreement.rows = Array.from({ length: 100 }, (_, i) => ({ ...large.agreement.rows[0], id: `R${i}`, sku: 'S'.repeat(128), gramsPerPiece: { grams: '1', sourceReference: 'R'.repeat(128), sourceVersion: 'V'.repeat(128) } }));
      // Every field is bounded; total encoded UTF-8 envelope must still be bounded.
      const sourced = { ...b2bSupportedCheck(), basis: '漢'.repeat(2000), accountedCommitments: '漢'.repeat(2000), lineIds: Array.from({ length: 100 }, () => '漢'.repeat(128)), residuals: Array.from({ length: 100 }, () => ({ lineId: '漢'.repeat(128), quantity: '1', unit: 'piece' as const })) };
      large.checks = { WRK: sourced, OPT: sourced, STK: sourced };
      await assert.rejects(saveOrder(payload, admin, { ...save, input: large }), /256 KiB/);
      await assert.rejects(verifyOrder(payload, admin, { ...verify, checks: large.checks, note: 'ą'.repeat(2000) }), /256 KiB/);
      assert.deepEqual(await rows(), before);
    });

    assert.deepEqual(await legacy(), legacyBefore, 'B2B must not write recipe/PLN/INV/OPS/WRK tables');
    await t.test('new additive migration roundtrip preserves legacy schema/rows and matches declared indexes', async () => {
      interface Snapshot { tables: Record<string, { indexes: Record<string, { name: string; columns: string[]; isUnique: boolean }> }> }
      const oldSnapshot: Snapshot = JSON.parse(await readFile('src/migrations/20261203_121312_workforce.json', 'utf8'));
      const newSnapshot: Snapshot = JSON.parse(await readFile('src/migrations/20261203_200444_b2b_orders.json', 'utf8'));
      for (const [table, definition] of Object.entries(oldSnapshot.tables)) assert.deepEqual(newSnapshot.tables[table], definition, `unrelated snapshot drift: ${table}`);
      assert.deepEqual(Object.keys(newSnapshot.tables).filter(table => !oldSnapshot.tables[table]).sort(), ['b2b_order_confirmations', 'b2b_order_revisions', 'b2b_order_verifications']);
      const backupPath = join(directory, 'migration.db');
      await client.execute({ sql: 'VACUUM INTO ?', args: [backupPath] });
      const copy = createClient({ url: `file:${backupPath}` });
      try {
        const beforeFK = (await copy.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows;
        const beforeLegacy = await Promise.all(tables.map(async table => (await copy.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
        const args = { db: drizzle(copy), payload, req: await createLocalReq({ user: admin }, payload) };
        await down(args); await up(args);
        assert.deepEqual((await copy.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows, beforeFK);
        assert.deepEqual(await Promise.all(tables.map(async table => (await copy.execute(`SELECT * FROM ${table} ORDER BY id`)).rows)), beforeLegacy);
        assert.deepEqual((await copy.execute('PRAGMA foreign_key_check')).rows, []);
        for (const [collection, table] of [['b2b-order-revisions', 'b2b_order_revisions'], ['b2b-order-verifications', 'b2b_order_verifications'], ['b2b-order-confirmations', 'b2b_order_confirmations']] as const) {
          const indexes = (await copy.execute(`PRAGMA index_list(${table})`)).rows;
          for (const index of Object.values(newSnapshot.tables[table].indexes)) {
            assert.ok(indexes.some(row => row.name === index.name && Boolean(row.unique) === index.isUnique), `snapshot index missing: ${index.name}`);
            assert.deepEqual((await copy.execute(`PRAGMA index_info("${index.name}")`)).rows.map(row => row.name), index.columns);
          }
          const actual = await Promise.all(indexes.filter(row => row.unique === 1).map(async row => (await copy.execute(`PRAGMA index_info("${row.name}")`)).rows.map(column => String(column.name))));
          for (const index of payload.collections[collection].config.indexes ?? []) if (index.unique) {
            const columns = index.fields.map(field => field === 'actor' ? 'actor_id' : field.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`));
            assert.ok(actual.some(indexColumns => canonical(indexColumns) === canonical(columns)), `missing unique ${collection}:${columns}`);
          }
        }
      } finally { copy.close(); }
    });
  } finally { client.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
