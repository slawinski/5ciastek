import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { createClient } from '@libsql/client';
import { b2bTables, privateMarkers, smokeDraft, saveCommand, verifyCommand, confirmCommand, limitedChecks, sqlSnapshot, type Replay } from '../src/tests/fixtures/b2b-orders-smoke';
import type * as actions from '../src/features/b2b-orders/order.actions';

type Wire = string | number | boolean | null | undefined | Wire[] | { [key: string]: Wire };
// Match the WRK/OPS Flight decoder, resolving both chunk and outlined-path references.
function decode(text: string) {
  const chunks = new Map(text.split('\n').filter(line => /^[0-9a-f]+:/.test(line)).map(line => { const i = line.indexOf(':'); return [line.slice(0, i), line.slice(i + 1)]; }));
  assert.ok(chunks.has('1'), 'Missing server action result');
  const root: Wire = JSON.parse(chunks.get('1')!);
  function resolve(value: Wire): Wire {
    if (value === '$undefined') return undefined;
    if (typeof value === 'string' && value.startsWith('$$')) return value.slice(1);
    if (typeof value === 'string' && /^\$[0-9a-f]+(?::|$)/.test(value)) {
      const [id, ...path] = value.slice(1).split(':'); let target: Wire = id === '1' ? root : JSON.parse(chunks.get(id)!);
      for (const key of path) { assert.ok(target !== null && typeof target === 'object'); target = Array.isArray(target) ? target[Number(key)] : target[key]; }
      return resolve(target);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }
  return JSON.parse(JSON.stringify(resolve(root)));
}
const directory = await mkdtemp(join(tmpdir(), '5ciastek-b2b-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`, password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3194';
let server: ChildProcess | undefined;
const run = (args: string[], extra: Partial<NodeJS.ProcessEnv> = {}) => {
  const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stdout + result.stderr);
};
const fixture = (mode: string, extra: Partial<NodeJS.ProcessEnv> = {}) => run(['--import', 'tsx', 'src/tests/fixtures/b2b-orders-smoke.ts'], { B2B_MODE: mode, ...extra });
const noDisclosure = (text: string) => { for (const marker of privateMarkers) assert.ok(!text.includes(marker), 'Protected B2B body leaked'); };
async function stop() {
  if (server && server.exitCode === null) { const exited = new Promise<void>(resolve => server!.once('exit', () => resolve())); server.kill('SIGTERM'); await exited; }
}
async function start() {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3194'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let ready = false; server.stdout!.on('data', chunk => { if (String(chunk).includes('Ready in')) ready = true; });
  server.stderr!.on('data', () => { /* Keep server diagnostics/credentials out of shared output. */ });
  for (let attempt = 0; attempt < 60 && !ready; attempt++) { assert.equal(server.exitCode, null, 'Built server exited'); await setTimeout(500); }
  assert.ok(ready, 'Built server did not start');
}
try {
  // No build here: action IDs and all HTTP proofs must use the caller's current build.
  const manifestText = await readFile('.next/server/server-reference-manifest.json', 'utf8');
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(manifestText);
  const sha = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }); assert.equal(sha.status, 0);
  const dirty = spawnSync('git', ['diff', '--', 'src', 'scripts', 'package.json', '.github/workflows/verify.yml'], { encoding: 'utf8' }); assert.equal(dirty.status, 0);
  console.log(`SOURCE ${sha.stdout.trim()} tracked-diff-sha256=${createHash('sha256').update(dirty.stdout).digest('hex')} build=${(await readFile('.next/BUILD_ID', 'utf8')).trim()} actions-sha256=${createHash('sha256').update(manifestText).digest('hex')}`);
  run(['scripts/migrate.mjs']); fixture('seed');
  await start();
  async function action<K extends keyof typeof actions>(name: K, cookie: string | null, ...args: Parameters<typeof actions[K]>): Promise<Awaited<ReturnType<typeof actions[K]>>> {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0]; assert.ok(id, `Missing built action ${name}`);
    const response = await fetch(`${origin}/b2b-orders`, { method: 'POST', headers: { Origin: origin, 'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(args) });
    assert.equal(response.status, 200, `Action transport ${name}`); return decode(await response.text());
  }
  const login = async (role: string) => {
    const response = await fetch(`${origin}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${role}@example.invalid`, password }) });
    assert.equal(response.status, 200); const cookie = response.headers.get('set-cookie')?.match(/payload-token=([^;]+)/)?.[0]; assert.ok(cookie, 'Login must issue an actual session cookie'); return cookie;
  };
  const admin = await login('administrator'), editor = await login('editor'), baker = await login('baker'), manager = await login('manager');
  const expired = `payload-token=${await readFile(join(directory, 'expired-token'), 'utf8')}`;
  const metadata = await action('loadOrderMetadataAction', admin); assert.ok(metadata.ok); assert.equal(metadata.metadata.options.length, 1);
  const publication = metadata.metadata.options[0]; assert.equal(publication.name, 'Syntetyczny A');
  const replays: Replay[] = [];
  const bad = smokeDraft(publication.id); Object.assign(bad.items[0], { sku: 'B', quantity: '10', unitPricePLN: '7' });
  const save = saveCommand(bad), first = await action('saveOrderAction', admin, save); assert.ok(first.ok); replays.push({ kind: 'save', command: save, result: first.result });
  assert.equal(first.order.confirmation, null); assert.equal(first.order.headVerification, null);
  const verify = verifyCommand(first.result), failed = await action('verifyOrderAction', admin, verify); assert.ok(failed.ok); replays.push({ kind: 'verify', command: verify, result: failed.result });
  assert.equal(failed.result.body.snapshot.commercial.status, 'failed');
  assert.deepEqual(failed.result.body.snapshot.commercial.issues.filter(issue => ['sku', 'moq', 'price-mismatch'].includes(issue.code)).map(issue => issue.code).sort(), ['moq', 'price-mismatch', 'sku']);
  const invalidConfirm = await action('confirmOrderAction', admin, confirmCommand(first.result, failed.result)); assert.equal(invalidConfirm.ok, false);
  const corrected = structuredClone(bad); Object.assign(corrected.items[0], { sku: 'A', quantity: '30', unitPricePLN: '8' });
  const edit = { ...save, requestKey: randomUUID(), expectedRevisionId: first.result.id, expectedVerificationId: failed.result.id, input: corrected };
  const next = await action('saveOrderAction', admin, edit); assert.ok(next.ok); replays.push({ kind: 'save', command: edit, result: next.result });
  const check = verifyCommand(next.result, failed.result), checked = await action('verifyOrderAction', admin, check); assert.ok(checked.ok); replays.push({ kind: 'verify', command: check, result: checked.result });
  assert.equal(checked.result.body.snapshot.commercial.status, 'passed'); assert.equal(checked.order.confirmation, null);
  assert.deepEqual(checked.result.body.snapshot.publicationEvidence, { status: 'read', publications: [publication] });
  assert.deepEqual(checked.result.body.snapshot.commercial.normalized, {
    deadline: { local: '2026-12-04T06:00:00', zone: 'Europe/Warsaw', offset: '+01:00', instant: '2026-12-04T05:00:00.000Z' },
    items: [{ id: 'L1', contractRowId: 'R1', sku: 'A', quantity: '30', unit: 'piece', unitPriceGrosz: '800', currency: 'PLN', basis: 'net', publication }],
  });
  assert.deepEqual(next.result.body.input, corrected);
  const confirm = confirmCommand(next.result, checked.result), receipt = await action('confirmOrderAction', admin, confirm); assert.ok(receipt.ok); replays.push({ kind: 'confirm', command: confirm, result: receipt.result });
  assert.equal(receipt.result.body.capacity.label, 'Wykonalność niezweryfikowana');
  assert.deepEqual(receipt.result.body.capacity.checks.map(check => check.state), ['missing', 'missing', 'missing']); assert.deepEqual(receipt.result.body.decision, confirm.decision);
  const reopened = await action('loadOrderAction', admin, { orderKey: save.orderKey }); assert.ok(reopened.ok); assert.deepEqual(reopened.order?.confirmation, receipt.result);
  const pinned = await action('loadOrderAction', admin, { orderKey: save.orderKey, revisionId: first.result.id, verificationId: failed.result.id }); assert.ok(pinned.ok);
  assert.deepEqual(pinned.order?.selectedRevision, first.result); assert.deepEqual(pinned.order?.selectedVerification, failed.result); assert.equal(pinned.order?.readOnly, true);
  noDisclosure(JSON.stringify(reopened.recent));
  for (const path of ['/b2b-orders', `/b2b-orders/${save.orderKey}`, `/b2b-orders/${save.orderKey}?revision=${first.result.id}&verification=${failed.result.id}`]) {
    const page = await fetch(`${origin}${path}`, { headers: { Cookie: admin } }); assert.equal(page.status, 200);
    const text = await page.text(); if (path !== '/b2b-orders') for (const marker of privateMarkers) assert.ok(text.includes(marker), 'Authorized detail must display saved source/contact');
  }
  for (const replay of replays) {
    const result = replay.kind === 'save' ? await action('saveOrderAction', admin, replay.command) : replay.kind === 'verify' ? await action('verifyOrderAction', admin, replay.command) : await action('confirmOrderAction', admin, replay.command);
    assert.ok(result.ok); assert.deepEqual(result.result, replay.result);
  }
  for (const result of [await action('saveOrderAction', admin, { ...save, input: corrected }), await action('verifyOrderAction', admin, { ...verify, note: 'Inna treść' }), await action('confirmOrderAction', admin, { ...confirm, decision: { ...confirm.decision, reason: 'Inna decyzja' } })]) { assert.equal(result.ok, false); if (!result.ok) assert.equal(result.category, 'conflict'); }
  async function complete(quantity: string, limited = false) {
    const draft = smokeDraft(publication.id); draft.items[0].quantity = quantity; if (limited) draft.checks = limitedChecks();
    const command = saveCommand(draft), saved = await action('saveOrderAction', admin, command); assert.ok(saved.ok); replays.push({ kind: 'save', command, result: saved.result });
    const verification = verifyCommand(saved.result), verified = await action('verifyOrderAction', admin, verification); assert.ok(verified.ok); replays.push({ kind: 'verify', command: verification, result: verified.result });
    const confirmation = confirmCommand(saved.result, verified.result), confirmed = await action('confirmOrderAction', admin, confirmation); assert.ok(confirmed.ok); replays.push({ kind: 'confirm', command: confirmation, result: confirmed.result });
    return confirmed;
  }
  const fifty = await complete('50'), thirty = await complete('30', true);
  assert.equal(thirty.order.head.body.input.items[0].quantity, '30'); assert.deepEqual(thirty.result.body.capacity.bounds, [{ lineId: 'L1', maximum: '20', unit: 'piece', sources: ['OPT'], exceeded: true }]);
  const fiftyAgain = await action('loadOrderAction', admin, { orderKey: fifty.result.orderKey }); assert.ok(fiftyAgain.ok); assert.deepEqual(fiftyAgain.order?.confirmation, fifty.result); assert.equal(fiftyAgain.order?.head.body.input.items[0].quantity, '50');
  const racing = await action('saveOrderAction', admin, saveCommand(smokeDraft(publication.id))); assert.ok(racing.ok);
  const base = { ...saveCommand(racing.result.body.input), orderKey: racing.result.orderKey, expectedRevisionId: racing.result.id };
  const race = await Promise.all([action('saveOrderAction', admin, base), action('saveOrderAction', admin, { ...base, requestKey: randomUUID() })]);
  assert.equal(race.filter(result => result.ok).length, 1); for (const result of race) if (!result.ok) assert.equal(result.category, 'conflict');
  const raceCheck = await action('verifyOrderAction', admin, verifyCommand(racing.result)); assert.equal(raceCheck.ok, false);
  const confirming = await action('saveOrderAction', admin, saveCommand(smokeDraft(publication.id))); assert.ok(confirming.ok);
  const confirmCheck = await action('verifyOrderAction', admin, verifyCommand(confirming.result)); assert.ok(confirmCheck.ok);
  const confirmBase = confirmCommand(confirming.result, confirmCheck.result);
  const confirmRace = await Promise.all([action('confirmOrderAction', admin, confirmBase), action('confirmOrderAction', admin, { ...confirmBase, requestKey: randomUUID(), decision: { ...confirmBase.decision, reason: 'Konkurencyjna decyzja' } })]);
  assert.equal(confirmRace.filter(result => result.ok).length, 1); for (const result of confirmRace) if (!result.ok) assert.equal(result.category, 'conflict');
  const collections = [['b2b-order-revisions', first.result.id], ['b2b-order-verifications', failed.result.id], ['b2b-order-confirmations', receipt.result.id]] as const;
  const firstId = first.result.id, failedId = failed.result.id;
  const client = createClient({ url: target });
  try {
    const before = await sqlSnapshot(client, b2bTables);
    async function deny(cookie: string | null) {
      const results = [await action('loadOrderAction', cookie, null), await action('loadOrderAction', cookie, { orderKey: save.orderKey }), await action('loadOrderAction', cookie, { orderKey: save.orderKey, revisionId: firstId, verificationId: failedId }), await action('loadOrderMetadataAction', cookie), await action('saveOrderAction', cookie, save), await action('verifyOrderAction', cookie, verify), await action('confirmOrderAction', cookie, confirm)];
      for (const result of results) { assert.equal(result.ok, false); if (!result.ok) assert.equal(result.category, 'denied'); noDisclosure(JSON.stringify(result)); }
      for (const path of ['/b2b-orders', `/b2b-orders/${save.orderKey}`, `/b2b-orders/${save.orderKey}?revision=${firstId}&verification=${failedId}`]) {
        const page = await fetch(`${origin}${path}`, { headers: cookie ? { Cookie: cookie } : {} }); noDisclosure(await page.text());
      }
      for (const [collection, id] of collections) for (const path of [`${collection}?depth=5`, `${collection}/${id}?depth=5`, `${collection}?depth=5&select[body]=true&populate[users][email]=true`]) {
        const response = await fetch(`${origin}/api/${path}`, { headers: cookie ? { Cookie: cookie } : {} }); assert.equal(response.status, 403); noDisclosure(await response.text());
      }
    }
    for (const cookie of [null, 'payload-token=invalid-token', expired, editor, baker]) await deny(cookie);
    const revoke = await fetch(`${origin}/api/users/${first.result.actor}`, { method: 'PATCH', headers: { Cookie: manager, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'baker' }) }); assert.equal(revoke.status, 200);
    await deny(admin); // Same issued administrator cookie, not a new lower-role login.
    const restore = await fetch(`${origin}/api/users/${first.result.actor}`, { method: 'PATCH', headers: { Cookie: manager, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'administrator' }) }); assert.equal(restore.status, 200);
    for (const cookie of [null, 'payload-token=invalid-token', expired, editor, baker, admin]) for (const [collection, id] of collections) for (const method of ['POST', 'PATCH', 'DELETE']) {
      const paths = method === 'POST' ? [collection] : [`${collection}/${id}`, `${collection}?where[id][equals]=${id}`];
      for (const path of paths) {
        const response: Response = await fetch(`${origin}/api/${path}`, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify({ body: first.result.body, context: { b2b: true }, actor: first.result.actor }) }) });
        assert.equal(response.status, 403, `${method} ${path}`); noDisclosure(await response.text());
      }
    }
    const graphql = await fetch(`${origin}/api/graphql`, { method: 'POST', headers: { Cookie: admin, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: '{ __schema { types { name } } }' }) }); assert.equal(graphql.status, 404); noDisclosure(await graphql.text());
    assert.deepEqual(await sqlSnapshot(client, b2bTables), before, 'Denials and reads must append/change nothing');
  } finally { client.close(); }
  // Independent unconfirmed fixture: the operator can edit/type without touching proof receipts.
  const editable = await action('saveOrderAction', admin, saveCommand(smokeDraft(publication.id))); assert.ok(editable.ok); assert.equal(editable.order.readOnly, false);
  await writeFile(join(directory, 'replays.json'), JSON.stringify(replays), { mode: 0o600 });
  console.log('PASS: built cookie B2B lifecycle, failed/corrected checks, qualified 50/30/20, all-kind replay/conflict, HTTP races and complete session/REST denials');
  if (process.env.B2B_BROWSER === '1') {
    await stop(); fixture('capture'); fixture('check', { DATABASE_URI: `file:${join(directory, 'restored.db')}` });
    await start();
    const credential = join(directory, 'browser-credential');
    await writeFile(credential, JSON.stringify({ email: 'administrator@example.invalid', password, login: `${origin}/recipes`, editable: `${origin}/b2b-orders/${editable.result.orderKey}`, blank: `${origin}/b2b-orders` }), { mode: 0o600 });
    console.log(`BROWSER_READY ${origin}/b2b-orders credential=${credential} ownerPid=${process.pid}`);
    await new Promise<void>(resolve => { process.once('SIGTERM', resolve); process.once('SIGINT', resolve); });
  }
  // Capture after stopping the writer, including every browser-added revision/check/receipt.
  await stop(); fixture('capture'); fixture('check', { DATABASE_URI: `file:${join(directory, 'restored.db')}` });
  console.log('PASS: stopped-server final capture and separate-process restored readback (including browser changes when held)');
} finally { await stop(); await rm(directory, { recursive: true, force: true }); }
