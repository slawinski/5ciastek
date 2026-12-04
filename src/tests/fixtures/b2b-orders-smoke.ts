import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type Client } from '@libsql/client';
import { createLocalReq, getPayload, jwtSign, type Payload, type PayloadRequest } from 'payload';
import { drizzle } from 'drizzle-orm/libsql';
import { down } from '@/migrations/20261203_200444_b2b_orders';
import { saveOrder, verifyOrder, confirmOrder, requiredAcknowledgments, type OrderRevision, type OrderVerification } from '@/features/b2b-orders/service';
import type { SaveOrderCommand, VerifyOrderCommand, ConfirmOrderCommand } from '@/features/b2b-orders/commands';
import { readOrder, type OrderDetail } from '@/features/b2b-orders/read';
import { b2bFixture, b2bSupportedCheck } from './b2b-orders';
import { savePlan, approvePlan } from '@/features/production-plans/service';
import { planItem } from './production-plans';
import { admitSales } from '@/features/operational-balances/admission.service';
import { COLUMNS } from '@/features/operational-balances/csv';
import { saveScenario } from '@/features/investment-scenarios/service';
import { prepareComparisonRun, saveComparison } from '@/features/investment-scenarios/comparison-service';
import { scenarioFixture } from './investment-scenarios';
import { upgradeScenario } from '@/features/investment-scenarios/upgrade';
import { saveWorkforce, publishWorkforce } from '@/features/workforce/service';
import { workforceFixture } from './workforce';

export const privateMarkers = ['Kontakt testowy', 'synthetic@example.invalid', 'B2B_PRIVATE_EXCERPT'];
export const b2bTables = ['b2b_order_revisions', 'b2b_order_verifications', 'b2b_order_confirmations'];
export function smokeDraft(publicationId: number, reference = randomUUID()) {
  const input = b2bFixture(); input.source.orderReference = reference;
  input.source.kind = 'email'; input.source.excerpt = 'B2B_PRIVATE_EXCERPT: syntetyczne 30 szt. A, odbiór 06:00.';
  input.agreement.rows[0].publicationId = publicationId; return input;
}
export const saveCommand = (input: SaveOrderCommand['input']): SaveOrderCommand => ({ orderKey: randomUUID(), requestKey: randomUUID(), expectedRevisionId: null, expectedVerificationId: null, expectedConfirmationId: null, input });
export const verifyCommand = (revision: OrderRevision, previous: OrderVerification | null = null): VerifyOrderCommand => ({ orderKey: revision.orderKey, requestKey: randomUUID(), revisionId: revision.id, expectedRevisionId: revision.id, expectedVerificationId: previous?.id ?? null, expectedConfirmationId: null, checks: revision.body.input.checks, note: 'Syntetyczna ręczna weryfikacja.' });
export const confirmCommand = (revision: OrderRevision, checked: OrderVerification): ConfirmOrderCommand => ({ orderKey: revision.orderKey, requestKey: randomUUID(), revisionId: revision.id, verificationId: checked.id, expectedRevisionId: revision.id, expectedVerificationId: checked.id, expectedConfirmationId: null, decision: { intent: 'confirm', reason: 'Jawna syntetyczna decyzja z zachowaniem braków i ograniczeń.', acknowledgments: requiredAcknowledgments(checked.body.snapshot.capacity) } });
export function limitedChecks() {
  return { ...b2bFixture().checks, OPT: { ...b2bSupportedCheck(), state: 'limited' as const, checkedAt: new Date(Date.now() - 1000).toISOString(), validUntil: '2099-12-31T23:59:59.000Z', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' as const }] } };
}
export type Replay =
  | { kind: 'save'; command: SaveOrderCommand; result: Awaited<ReturnType<typeof saveOrder>> }
  | { kind: 'verify'; command: VerifyOrderCommand; result: Awaited<ReturnType<typeof verifyOrder>> }
  | { kind: 'confirm'; command: ConfirmOrderCommand; result: Awaited<ReturnType<typeof confirmOrder>> };
export async function sqlSnapshot(client: Client, tables?: string[]) {
  const names = tables ?? (await client.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")).rows.map(row => String(row.name));
  const rows: Record<string, object[]> = {};
  for (const table of names) { assert.match(table, /^[a-z_][a-z0-9_]*$/); rows[table] = (await client.execute(`SELECT * FROM "${table}" ORDER BY rowid`)).rows; }
  return rows;
}
const json = async <T>(directory: string, name: string): Promise<T> => JSON.parse(await readFile(join(directory, name), 'utf8'));
const store = (directory: string, name: string, value: object) => writeFile(join(directory, name), JSON.stringify(value), { mode: 0o600 });
function stableView(view: OrderDetail) {
  // Only the live preview clock is not durable evidence. Frozen bodies remain exact.
  return { ...view, confirmationPreview: view.confirmationPreview ? { ...view.confirmationPreview, capacity: { ...view.confirmationPreview.capacity, evaluatedAt: '<live-clock>' } } : null };
}
async function views(payload: Payload, admin: PayloadRequest['user']) {
  const result = [];
  const revisions = await payload.find({ collection: 'b2b-order-revisions', pagination: false, depth: 0, sort: 'id' });
  for (const revision of revisions.docs) {
    result.push(stableView(await readOrder(payload, admin, { orderKey: revision.orderKey, revisionId: revision.id })));
    const checks = await payload.find({ collection: 'b2b-order-verifications', where: { revision: { equals: revision.id } }, pagination: false, depth: 0, sort: 'id' });
    for (const check of checks.docs) result.push(stableView(await readOrder(payload, admin, { orderKey: revision.orderKey, revisionId: revision.id, verificationId: check.id })));
  }
  return result;
}
async function seed(payload: Payload, directory: string) {
  assert.ok(process.env.SMOKE_PASSWORD && process.env.SMOKE_PASSWORD.length >= 32);
  assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
  for (const role of ['administrator', 'editor', 'baker'] as const) await payload.create({ collection: 'users', data: { email: `${role}@example.invalid`, role, password: process.env.SMOKE_PASSWORD } });
  await payload.create({ collection: 'users', data: { email: 'manager@example.invalid', role: 'administrator', password: process.env.SMOKE_PASSWORD } });
  const admin = (await payload.find({ collection: 'users', where: { role: { equals: 'administrator' } } })).docs[0];
  const login = await payload.login({ collection: 'users', data: { email: admin.email, password: process.env.SMOKE_PASSWORD } }); assert.ok(login.token);
  const fieldsToSign = JSON.parse(Buffer.from(login.token.split('.')[1], 'base64url').toString());
  const expired = await jwtSign({ fieldsToSign, secret: payload.secret, tokenExpiration: -60 });
  await writeFile(join(directory, 'expired-token'), expired.token, { mode: 0o600 });
  const flour = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Syntetyczna mąka', kind: 'flour', flourType: 'pszenna' } });
  const recipe = await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { name: 'Syntetyczny A', yield: 10, standalone: true, audience: 'bakers', description: 'Syntetyczna receptura', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
  const publication = (await payload.find({ collection: 'publications', depth: 0 })).docs[0]; assert.equal(publication.recipe, recipe.id);
  const plan = await savePlan(payload, admin, { planKey: 'legacy', requestKey: randomUUID(), expectedVersion: 0, items: [planItem(publication.id)] });
  await approvePlan(payload, admin, { planKey: 'legacy', requestKey: randomUUID(), revisionId: plan.id, expectedApprovalId: null });
  await admitSales(payload, admin, { requestKey: randomUUID(), zone: 'Europe/Warsaw', mappings: [{ source: 'P', sourceSku: 'CH', publicationId: publication.id }], text: `${COLUMNS}\nP,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross` });
  const runs = [];
  for (const scenarioKey of ['legacy-A', 'legacy-B']) {
    const revision = await saveScenario(payload, admin, { scenarioKey, requestKey: randomUUID(), expectedRevision: 0, input: upgradeScenario(scenarioFixture(publication.id, publication.id)) });
    runs.push(await prepareComparisonRun(payload, admin, { revisionId: revision.id, requestKey: randomUUID() }));
  }
  await saveComparison(payload, admin, { comparisonKey: randomUUID(), requestKey: randomUUID(), runIds: runs.map(run => run.runId) });
  const workforce = await saveWorkforce(payload, admin, { scheduleKey: 'legacy', requestKey: randomUUID(), expectedVersion: 0, expectedReceiptId: null, input: workforceFixture() });
  await publishWorkforce(payload, admin, { scheduleKey: 'legacy', requestKey: randomUUID(), revisionId: workforce.id, expectedVersion: 1, expectedReceiptId: null, kind: 'publish', reason: '' });
  await store(directory, 'seed.json', { publicationId: publication.id, versionKey: publication.versionKey, name: 'Syntetyczny A' });
}
async function exercise(payload: Payload, admin: PayloadRequest['user'], directory: string) {
  const { publicationId, versionKey, name } = await json<{ publicationId: number; versionKey: string; name: string }>(directory, 'seed.json');
  const replays: Replay[] = [];
  const bad = smokeDraft(publicationId); Object.assign(bad.items[0], { sku: 'B', quantity: '10', unitPricePLN: '7' });
  const save = saveCommand(bad), first = await saveOrder(payload, admin, save); replays.push({ kind: 'save', command: save, result: first });
  const verify = verifyCommand(first), failed = await verifyOrder(payload, admin, verify); replays.push({ kind: 'verify', command: verify, result: failed });
  assert.equal(failed.body.snapshot.commercial.status, 'failed');
  assert.deepEqual(failed.body.snapshot.commercial.issues.filter(issue => ['sku', 'moq', 'price-mismatch'].includes(issue.code)).map(issue => issue.code).sort(), ['moq', 'price-mismatch', 'sku']);
  const corrected = structuredClone(bad); Object.assign(corrected.items[0], { sku: 'A', quantity: '30', unitPricePLN: '8' });
  const nextCommand = { ...save, requestKey: randomUUID(), expectedRevisionId: first.id, expectedVerificationId: failed.id, input: corrected };
  const next = await saveOrder(payload, admin, nextCommand); replays.push({ kind: 'save', command: nextCommand, result: next });
  const checkCommand = verifyCommand(next, failed), checked = await verifyOrder(payload, admin, checkCommand); replays.push({ kind: 'verify', command: checkCommand, result: checked });
  assert.equal(checked.body.snapshot.commercial.status, 'passed');
  assert.deepEqual(checked.body.snapshot.publicationEvidence, { status: 'read', publications: [{ id: publicationId, versionKey, name }] });
  assert.deepEqual(checked.body.snapshot.commercial.normalized, {
    deadline: { local: '2026-12-04T06:00:00', zone: 'Europe/Warsaw', offset: '+01:00', instant: '2026-12-04T05:00:00.000Z' },
    items: [{ id: 'L1', contractRowId: 'R1', sku: 'A', quantity: '30', unit: 'piece', unitPriceGrosz: '800', currency: 'PLN', basis: 'net', publication: { id: publicationId, versionKey, name } }],
  });
  assert.equal((await readOrder(payload, admin, { orderKey: next.orderKey })).confirmation, null);
  const confirmation = confirmCommand(next, checked), receipt = await confirmOrder(payload, admin, confirmation); replays.push({ kind: 'confirm', command: confirmation, result: receipt });
  assert.equal(receipt.body.capacity.label, 'Wykonalność niezweryfikowana');
  assert.deepEqual(receipt.body.capacity.checks.map(check => check.state), ['missing', 'missing', 'missing']);
  assert.deepEqual(receipt.body.decision, confirmation.decision);
  assert.deepEqual(next.body.input, corrected); assert.deepEqual(first.body.input, bad);
  await store(directory, 'replays.json', replays);
}
interface Legacy { rows: Record<string, object[]>; lockFKs: object[] }
async function assertLegacy(client: Client, directory: string) {
  const old = await json<Legacy>(directory, 'legacy.json');
  assert.deepEqual(await sqlSnapshot(client, Object.keys(old.rows)), old.rows);
  assert.deepEqual((await client.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows, old.lockFKs);
  assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
}
async function main() {
  const target = process.env.DATABASE_URI ?? '';
  assert.match(target, /\/5ciastek-b2b-smoke-[^/]+\/(?:source|smoke|restored|pre-restored)\.db$/);
  const directory = dirname(fileURLToPath(target)), mode = process.env.B2B_MODE;
  if (mode === 'legacy-check' || mode === 'upgraded') {
    const client = createClient({ url: target }); try { await assertLegacy(client, directory); } finally { client.close(); } return;
  }
  if (mode === 'migration-failure') {
    // Fail the real migrator on an owned copy, never on the backup or writer.
    const failurePath = join(directory, 'failure.db'); await copyFile(join(directory, 'pre-backup.db'), failurePath);
    const client = createClient({ url: `file:${failurePath}` });
    try { await client.execute('CREATE TABLE b2b_order_revisions (id integer primary key)'); } finally { client.close(); }
    const result = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URI: `file:${failurePath}`, CONFIRM_DATABASE_URI: `file:${failurePath}`, VERIFIED_BACKUP_PATH: join(directory, 'pre-backup.db') }, encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.match(result.stdout + result.stderr, /already exists/i);
    const backup = createClient({ url: `file:${join(directory, 'pre-backup.db')}` }); try { await assertLegacy(backup, directory); } finally { backup.close(); }
    return;
  }
  const payload = await getPayload({ config: (await import('@/payload.config')).default }); const client = createClient({ url: target });
  try {
    if (mode === 'seed' || mode === 'legacy') {
      if (mode === 'legacy') {
        await down({ db: drizzle(client), payload, req: await createLocalReq({}, payload) });
        await client.execute("DELETE FROM payload_migrations WHERE name = '20261203_200444_b2b_orders'");
        assert.deepEqual((await client.execute("SELECT name FROM sqlite_master WHERE name LIKE 'b2b_order_%'")).rows, []);
      }
      await seed(payload, directory);
      const all = await sqlSnapshot(client);
      const rows = Object.fromEntries(Object.entries(all).filter(([table]) => !b2bTables.includes(table) && table !== 'payload_migrations' && (mode === 'legacy' || !table.startsWith('users'))));
      for (const table of ['publications', 'plan_revisions', 'plan_approvals', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons', 'sales_admission_batches', 'sales_admission_rows', 'workforce_plan_versions', 'workforce_publications']) assert.ok(rows[table]?.length, `empty legacy fixture: ${table}`);
      await store(directory, 'legacy.json', { rows, lockFKs: (await client.execute('PRAGMA foreign_key_list(payload_locked_documents_rels)')).rows });
      if (mode === 'legacy') {
        await client.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'pre-backup.db')] });
        await copyFile(join(directory, 'pre-backup.db'), join(directory, 'pre-restored.db'));
      }
    } else {
      const admin = (await payload.find({ collection: 'users', where: { email: { equals: 'administrator@example.invalid' } } })).docs[0]; assert.ok(admin);
      if (mode === 'exercise') await exercise(payload, admin, directory);
      else if (mode === 'capture') {
        await assertLegacy(client, directory);
        await store(directory, 'expected.json', { rows: await sqlSnapshot(client, b2bTables), views: await views(payload, admin) });
        // Only this fixture's owned restored file, after its prior checker exited.
        await rm(join(directory, 'restored.db'), { force: true });
        await client.execute({ sql: 'VACUUM INTO ?', args: [join(directory, 'restored.db')] });
      } else if (mode === 'check') {
        const expected = await json<{ rows: Record<string, object[]>; views: object[] }>(directory, 'expected.json');
        assert.ok(expected.rows.b2b_order_confirmations.length > 0);
        assert.deepEqual(await sqlSnapshot(client, b2bTables), expected.rows);
        assert.deepEqual(await views(payload, admin), expected.views);
        const replays = await json<Replay[]>(directory, 'replays.json');
        assert.deepEqual([...new Set(replays.map(replay => replay.kind))].sort(), ['confirm', 'save', 'verify']);
        for (const replay of replays) {
          const actual = replay.kind === 'save' ? await saveOrder(payload, admin, replay.command) : replay.kind === 'verify' ? await verifyOrder(payload, admin, replay.command) : await confirmOrder(payload, admin, replay.command);
          assert.deepEqual(actual, replay.result);
        }
        assert.deepEqual(await sqlSnapshot(client, b2bTables), expected.rows);
        await assertLegacy(client, directory);
        console.log('PASS: independent exact B2B history, frozen bodies, all-kind old replay and legacy foreign keys');
      } else if (mode === 'down-copy') {
        const copyPath = join(directory, 'down.db'); await client.execute({ sql: 'VACUUM INTO ?', args: [copyPath] }); const copy = createClient({ url: `file:${copyPath}` });
        try { await down({ db: drizzle(copy), payload, req: await createLocalReq({ user: admin }, payload) }); await assertLegacy(copy, directory); } finally { copy.close(); }
      } else assert.fail('Unknown B2B fixture mode');
    }
  } finally { client.close(); await payload.destroy(); }
}
if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) await main();
