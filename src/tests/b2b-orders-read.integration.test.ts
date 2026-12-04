import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { saveOrder, verifyOrder, confirmOrder, requiredAcknowledgments } from '@/features/b2b-orders/service';
import { listOrders, readOrder, loadOrderMetadata } from '@/features/b2b-orders/read';
import { b2bFixture, b2bSupportedCheck } from './fixtures/b2b-orders';

test('B2B coherent read: pinned lineage, page-20 metadata, current preview and zero append', async () => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-b2b-read-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
  assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
  const payload = await getPayload({ config: (await import('@/payload.config')).default });
  const client = createClient({ url: process.env.DATABASE_URI });
  const rows = async () => Promise.all(['b2b_order_revisions', 'b2b_order_verifications', 'b2b_order_confirmations'].map(async table => (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
  try {
    const admin = await payload.create({ collection: 'users', data: { email: 'read-admin@example.invalid', password: randomBytes(32).toString('hex'), role: 'administrator' } });
    assert.deepEqual((await loadOrderMetadata(payload, admin)).options, []);
    const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
    await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Zamrożona nazwa A', audience: 'bakers', standalone: true, yield: 10, description: 'Syntetyczna.', ingredients: [{ ingredient: flour.id, mass: '500' }], process: [{ instruction: 'Wypiek.' }], publishNow: true } });
    const publication = (await payload.find({ collection: 'publications', user: admin, overrideAccess: false, depth: 0 })).docs[0];
    const input = b2bFixture(); input.agreement.rows[0].publicationId = publication.id; input.source.excerpt = 'PRYWATNA TREŚĆ';
    const command = { orderKey: randomUUID(), requestKey: randomUUID(), expectedRevisionId: null, expectedVerificationId: null, expectedConfirmationId: null, input };
    const first = await saveOrder(payload, admin, command);
    const check = { orderKey: first.orderKey, requestKey: randomUUID(), revisionId: first.id, expectedRevisionId: first.id, expectedVerificationId: null, expectedConfirmationId: null, checks: input.checks, note: 'Pierwsza zapisana weryfikacja.' };
    const frozen = await verifyOrder(payload, admin, check);
    let latest = frozen;
    for (let i = 0; i < 20; i++) latest = await verifyOrder(payload, admin, { ...check, requestKey: randomUUID(), expectedVerificationId: latest.id, note: `Sprawdzenie ${i}` });
    let head = first;
    for (let i = 0; i < 20; i++) head = await saveOrder(payload, admin, { ...command, requestKey: randomUUID(), expectedRevisionId: head.id, expectedVerificationId: latest.id, input: { ...input, customer: { ...input.customer, name: `Nowsza nazwa ${i}` } } });
    const foreign = await saveOrder(payload, admin, { ...command, orderKey: randomUUID(), requestKey: randomUUID(), input: { ...input, source: { ...input.source, orderReference: 'inne' } } });
    const foreignCheck = await verifyOrder(payload, admin, { ...check, orderKey: foreign.orderKey, revisionId: foreign.id, expectedRevisionId: foreign.id, requestKey: randomUUID() });
    const before = await rows();
    const current = await readOrder(payload, admin, { orderKey: first.orderKey });
    assert.equal(current.head.id, head.id); assert.equal(current.latestVerification?.id, latest.id);
    assert.equal(current.headVerification, null); assert.equal(current.confirmationPreview, null);
    assert.equal(current.revisions.docs.length, 20); assert.equal(current.verifications.docs.length, 20);
    assert.equal(current.revisions.hasNextPage, true); assert.equal(current.verifications.hasNextPage, true);
    const pinned = await readOrder(payload, admin, { orderKey: first.orderKey, verificationId: frozen.id, revisionPage: 2, verificationPage: 2 });
    assert.deepEqual(pinned.selectedRevision, first); assert.deepEqual(pinned.selectedVerification, frozen);
    assert.equal(pinned.readOnly, true); assert.equal(pinned.revisions.docs.length, 1); assert.equal(pinned.verifications.docs.length, 1);
    assert.equal(pinned.revisions.docs[0].id, first.id); assert.equal(pinned.verifications.docs[0].id, frozen.id);
    assert.equal(pinned.selectedVerification?.body.snapshot.publicationEvidence.status, 'read');
    for (const selection of [{ revisionId: foreign.id }, { verificationId: foreignCheck.id }, { revisionId: head.id, verificationId: frozen.id }]) await assert.rejects(readOrder(payload, admin, { orderKey: first.orderKey, ...selection }), error => error instanceof Error && 'status' in error && error.status === 404);
    const recent = await listOrders(payload, admin);
    assert.equal(recent.docs.length, 20); assert.equal(recent.hasNextPage, true);
    for (const metadata of [current.revisions, current.verifications, recent]) {
      assert.equal(JSON.stringify(metadata).includes('PRYWATNA'), false);
      assert.equal(JSON.stringify(metadata).includes('contact'), false);
      assert.equal(JSON.stringify(metadata).includes('body'), false);
    }
    // Historical read must not consult current publication sources at all.
    const hooks = payload.collections.publications.config.hooks!.beforeOperation ??= [];
    hooks.push(() => { throw new Error('private source failure'); });
    try {
      assert.deepEqual((await readOrder(payload, admin, { orderKey: first.orderKey, revisionId: first.id, verificationId: frozen.id })).selectedVerification, frozen);
      await assert.rejects(loadOrderMetadata(payload, admin), /Nie udało się odczytać źródła/);
    } finally { hooks.pop(); }
    assert.deepEqual(await rows(), before);
    const now = Date.now(), expires = new Date(now + 1000).toISOString();
    const checked = await verifyOrder(payload, admin, { ...check, revisionId: head.id, expectedRevisionId: head.id, expectedVerificationId: latest.id, requestKey: randomUUID(), checks: { ...input.checks, WRK: { ...b2bSupportedCheck(), checkedAt: new Date(now - 1000).toISOString(), validUntil: expires } } });
    assert.equal(checked.body.snapshot.capacity.checks[0].state, 'supported');
    await new Promise(resolve => setTimeout(resolve, Math.max(0, Date.parse(expires) - Date.now() + 30)));
    const previewBefore = await rows();
    const ready = await readOrder(payload, admin, { orderKey: first.orderKey });
    assert.deepEqual(await rows(), previewBefore);
    assert.equal(ready.confirmationPreview?.capacity.checks[0].state, 'stale');
    assert.equal(ready.headVerification?.body.snapshot.capacity.checks[0].state, 'supported');
    assert.notDeepEqual(ready.confirmationPreview?.requiredAcknowledgments, requiredAcknowledgments(checked.body.snapshot.capacity));
    assert.deepEqual(ready.confirmationPreview?.requiredAcknowledgments, requiredAcknowledgments(ready.confirmationPreview!.capacity));
    assert.deepEqual(ready.selectedRevision.body.input.checks, input.checks);
    assert.deepEqual(ready.headVerification, checked);
    const receipt = await confirmOrder(payload, admin, { orderKey: head.orderKey, requestKey: randomUUID(), revisionId: head.id, verificationId: checked.id, expectedRevisionId: head.id, expectedVerificationId: checked.id, expectedConfirmationId: null, decision: { intent: 'confirm', reason: 'Jawna decyzja.', acknowledgments: ready.confirmationPreview!.requiredAcknowledgments } });
    const confirmedBefore = await rows(), confirmed = await readOrder(payload, admin, { orderKey: head.orderKey });
    assert.deepEqual(confirmed.confirmation, receipt); assert.equal(confirmed.readOnly, true);
    assert.deepEqual(await rows(), confirmedBefore);
    for (const actor of [null, { ...admin, role: 'editor' as const }, { ...admin, role: 'baker' as const }]) {
      await assert.rejects(readOrder(payload, actor, { orderKey: head.orderKey }));
      await assert.rejects(listOrders(payload, actor)); await assert.rejects(loadOrderMetadata(payload, actor));
    }
    assert.deepEqual(await rows(), confirmedBefore);
    assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
  } finally { client.close(); await payload.destroy(); await rm(directory, { recursive: true, force: true }); }
});
