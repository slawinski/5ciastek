import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { createClient } from '@libsql/client';
import { planItem } from '../src/tests/fixtures/production-plans';
import type * as actions from '../src/features/production-plans/plan.actions';

type FlightValue = string | number | boolean | null | undefined | FlightValue[] | { [key: string]: FlightValue };
// These actions return plain JSON DTOs. Flight can deduplicate objects inside
// that JSON (e.g. current === approvals[0]); resolve those references for checks.
function decodeAction(text: string) {
  const chunks = new Map(text.split('\n').filter(line => /^[0-9a-f]+:/.test(line)).map(line => {
    const separator = line.indexOf(':'); return [line.slice(0, separator), line.slice(separator + 1)];
  }));
  const root: FlightValue = JSON.parse(chunks.get('1')!);
  function resolve(value: FlightValue): FlightValue {
    if (value === '$undefined') return undefined;
    if (typeof value === 'string' && /^\$[0-9a-f]+(?::|$)/.test(value)) {
      const [chunk, ...path] = value.slice(1).split(':');
      let target: FlightValue = chunk === '1' ? root : JSON.parse(chunks.get(chunk)!);
      for (const key of path) {
        if (target === null || typeof target !== 'object') throw new Error('Invalid Flight reference');
        target = Array.isArray(target) ? target[Number(key)] : target[key];
      }
      return resolve(target);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }
  return resolve(root);
}

const directory = await mkdtemp(join(tmpdir(), '5ciastek-plans-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`;
const browser = process.env.PLANS_BROWSER === '1';
const password = process.env.SMOKE_PASSWORD ?? randomBytes(24).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3197';
let server: ChildProcess | undefined;
let output = '';
const run = (args: string[], extra: Partial<NodeJS.ProcessEnv> = {}) => { const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stdout + result.stderr); };
async function rest(path: string, token: string | null = null, method = 'GET', data?: object) {
  return fetch(`${origin}/api/${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
}
async function success(path: string, token: string | null = null, method = 'GET', data?: object) {
  const response = await rest(path, token, method, data); assert.ok(response.ok, `${method} ${path}: ${response.status} ${await response.clone().text()}`); return response.json();
}
async function planRows() {
  const client = createClient({ url: target });
  try {
    const rows: Record<string, object[]> = {};
    for (const table of ['plan_revisions', 'plan_revisions_rels', 'plan_approvals']) rows[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    return rows;
  } finally { client.close(); }
}
try {
  run(['scripts/migrate.mjs']); run(['--import', 'tsx', 'src/tests/fixtures/production-plans-smoke.ts'], { PLANS_FIXTURE_MODE: 'users' });
  const running = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3197'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); server = running;
  running.stdout!.on('data', chunk => { output += chunk; }); running.stderr!.on('data', chunk => { output += chunk; });
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) { assert.equal(running.exitCode, null, output); await setTimeout(500); }
  assert.ok(output.includes('Ready in'), output);
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  async function action<K extends keyof typeof actions>(name: K, token: string | null, ...args: Parameters<typeof actions[K]>): Promise<Awaited<ReturnType<typeof actions[K]>>> {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0]; assert.ok(id, `Built action ${name}`);
    const response = await fetch(`${origin}/production-plans`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Next-Action': id, Origin: origin, ...(token ? { Cookie: `payload-token=${token}` } : {}) }, body: JSON.stringify(args) });
    const text = await response.text(); assert.equal(response.status, 200, text);
    assert.ok(text.split('\n').some(line => /^1:/.test(line)), text);
    // JSON round-trip removes undefined properties, matching HTTP JSON DTOs.
    return JSON.parse(JSON.stringify(decodeAction(text)));
  }
  const login = async (role: string) => String((await success('users/login', null, 'POST', { email: `${role}@example.invalid`, password })).token);
  const admin = await login('administrator'), baker = await login('baker'), editor = await login('editor');
  const expired = await readFile(join(directory, 'expired-token'), 'utf8');
  await success('users', admin, 'POST', { email: 'other@example.invalid', password, role: 'baker' }); const other = await login('other');
  const flour = (await success('ingredients', admin, 'POST', { name: 'Mąka syntetyczna', kind: 'flour', flourType: 'pszenna' })).doc;
  const recipe = (await success('recipes', admin, 'POST', { name: 'Chleb syntetyczny PLN', audience: 'bakers', yield: 10, standalone: true, description: 'Wyłącznie syntetyczny test', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true })).doc;
  const publication = (await success('publications?depth=0', admin)).docs[0];
  const command = { planKey: 'connected-plan', expectedVersion: 0, requestKey: randomUUID(), items: [planItem(publication.id)] };
  const saved = await action('savePlanAction', baker, command); assert.ok(saved.ok, JSON.stringify(saved));
  assert.equal(saved.revision.body.items[0].scaled.totalGrams, '1000.000');
  const replay = await action('savePlanAction', baker, command); assert.ok(replay.ok); assert.equal(replay.revision.id, saved.revision.id);
  const approvalCommand = { planKey: command.planKey, revisionId: saved.revision.id, expectedApprovalId: null, requestKey: randomUUID() };
  const firstApproval = await action('approvePlanAction', admin, approvalCommand); assert.ok(firstApproval.ok, JSON.stringify(firstApproval));
  const next = await action('savePlanAction', baker, { ...command, expectedVersion: 1, requestKey: randomUUID(), items: [{ ...command.items[0], quantity: 30 }] }); assert.ok(next.ok);
  assert.equal(next.plan.current?.revisionId, saved.revision.id);
  for (const changed of [{ ...approvalCommand, revisionId: next.revision.id }, { ...approvalCommand, expectedApprovalId: firstApproval.approval.id }]) {
    const beforeConflict = await planRows();
    const conflict = await action('approvePlanAction', admin, changed);
    assert.ok(!conflict.ok); assert.equal(conflict.category, 'conflict');
    assert.deepEqual(await planRows(), beforeConflict);
    const current = await action('loadPlanWorkspaceAction', baker, command.planKey); assert.ok(current.ok);
    assert.deepEqual(current.plan?.current, firstApproval.approval);
    const identical = await action('approvePlanAction', admin, approvalCommand); assert.ok(identical.ok);
    assert.deepEqual(identical.approval, firstApproval.approval);
    assert.deepEqual(identical.plan.current, firstApproval.approval);
    assert.deepEqual(await planRows(), beforeConflict);
  }
  const secondApproval = await action('approvePlanAction', admin, { ...approvalCommand, revisionId: next.revision.id, expectedApprovalId: firstApproval.approval.id, requestKey: randomUUID() }); assert.ok(secondApproval.ok);
  assert.equal(secondApproval.plan.current?.revisionId, next.revision.id);
  const beforeOldRetry = await planRows();
  const oldRetry = await action('approvePlanAction', admin, approvalCommand); assert.ok(oldRetry.ok); assert.deepEqual(oldRetry.approval, firstApproval.approval); assert.deepEqual(oldRetry.plan.current, secondApproval.approval);
  assert.deepEqual(await planRows(), beforeOldRetry);
  await success(`recipes/${recipe.id}`, admin, 'PATCH', { name: 'Chleb v2', publishNow: true });
  const reopened = await action('loadPlanWorkspaceAction', baker, command.planKey); assert.ok(reopened.ok); assert.deepEqual(reopened.plan?.revisions.at(-1)?.body, saved.revision.body);
  const client = createClient({ url: target });
  try {
    const counts = async () => (await client.execute('SELECT (SELECT count(*) FROM plan_revisions) revisions, (SELECT count(*) FROM plan_approvals) approvals')).rows;
    const beforeReads = await counts();
    for (let index = 0; index < 3; index++) {
      assert.ok((await action('loadPlanWorkspaceAction', baker, command.planKey)).ok);
      const page: Response = await fetch(`${origin}/production-plans/${command.planKey}?revision=${saved.revision.id}`, { headers: { Cookie: `payload-token=${baker}` }, redirect: 'manual' });
      assert.equal(page.status, 200);
      assert.ok(!(await page.text()).includes('NEXT_REDIRECT;'), 'Signed-in pinned plan page must not redirect');
    }
    assert.deepEqual(await counts(), beforeReads); assert.equal(beforeReads[0].revisions, 2); assert.equal(beforeReads[0].approvals, 2);
    for (const quantity of [0, -1, 1.5]) { const invalid = await action('savePlanAction', baker, { ...command, requestKey: randomUUID(), expectedVersion: 2, items: [{ ...command.items[0], quantity }] }); assert.ok(!invalid.ok); assert.equal(invalid.category, 'validation'); }
    for (const token of [null, 'invalid-token', expired, editor, other]) {
      assert.ok(!(await action('loadPlanWorkspaceAction', token, command.planKey)).ok);
      assert.ok(!(await action('savePlanAction', token, { ...command, expectedVersion: 2, requestKey: randomUUID() })).ok);
      assert.ok(!(await action('approvePlanAction', token, approvalCommand)).ok);
      for (const path of [`plan-revisions/${saved.revision.id}?depth=5`, `plan-approvals/${firstApproval.approval.id}?depth=5`]) { const denied = await rest(path, token); assert.ok([403, 404].includes(denied.status)); assert.ok(!(await denied.text()).includes('Chleb syntetyczny PLN')); }
      for (const path of ['plan-revisions?depth=5', 'plan-approvals?depth=5']) { const result = await rest(path, token); if (result.ok) assert.equal((await result.json()).docs.length, 0); else assert.ok([403, 404].includes(result.status)); }
    }
    assert.ok(!(await action('approvePlanAction', baker, approvalCommand)).ok);
    for (const token of [admin, baker, other, editor, null]) for (const collection of ['plan-revisions', 'plan-approvals']) {
      assert.equal((await rest(collection, token, 'POST', { ...command, context: { planAppend: true } })).status, 403);
      const id: number = collection === 'plan-revisions' ? saved.revision.id : firstApproval.approval.id;
      assert.equal((await rest(`${collection}/${id}`, token, 'PATCH', { planKey: 'forged' })).status, 403);
      assert.equal((await rest(`${collection}?where[id][equals]=${id}`, token, 'PATCH', { planKey: 'forged' })).status, 403);
      assert.equal((await rest(`${collection}/${id}`, token, 'DELETE')).status, 403);
      assert.equal((await rest(`${collection}?where[id][equals]=${id}`, token, 'DELETE')).status, 403);
    }
    assert.deepEqual(await counts(), beforeReads);
    // Publication visibility is checked again for stored bodies and populated
    // relationships after the actor's role changes, not only on initial save.
    const restrictedUser = (await success('users', admin, 'POST', { email: 'restricted@example.invalid', password, role: 'administrator' })).doc;
    const restricted = await login('restricted');
    const privateRecipe = (await success('recipes', admin, 'POST', { name: 'Private PLN source', audience: 'editors', yield: 1, standalone: true, description: 'Private synthetic source', process: [{ instruction: 'Etap' }], ingredients: [{ ingredient: flour.id, mass: '1' }], publishNow: true })).doc;
    const privatePublication = (await success(`publications?where[recipe][equals]=${privateRecipe.id}`, admin)).docs[0];
    const privateSaved = await action('savePlanAction', restricted, { ...command, planKey: 'private-plan', requestKey: randomUUID(), items: [planItem(privatePublication.id)] }); assert.ok(privateSaved.ok);
    const privateApproval = await action('approvePlanAction', restricted, { planKey: 'private-plan', requestKey: randomUUID(), revisionId: privateSaved.revision.id, expectedApprovalId: null }); assert.ok(privateApproval.ok);
    await success(`users/${restrictedUser.id}`, admin, 'PATCH', { role: 'baker' });
    const downgraded = await login('restricted');
    assert.ok(!(await action('loadPlanWorkspaceAction', downgraded, 'private-plan')).ok);
    for (const path of [`plan-revisions/${privateSaved.revision.id}?depth=5`, `plan-approvals/${privateApproval.approval.id}?depth=5`]) { const response = await rest(path, downgraded); assert.ok([403, 404].includes(response.status)); assert.ok(!(await response.text()).includes('Private synthetic source')); }
    for (const path of ['plan-revisions?depth=5', 'plan-approvals?depth=5']) assert.equal((await success(path, downgraded)).docs.length, 0);
    const mixedUser = (await success('users', admin, 'POST', { email: 'mixed-owner@example.invalid', password, role: 'administrator' })).doc;
    const mixedOwner = await login('mixed-owner');
    const mixedCommand = { ...command, planKey: 'mixed-history', requestKey: randomUUID(), items: [{ ...planItem(publication.id), sku: 'mixed-public-v1-only' }] };
    const publicV1 = await action('savePlanAction', mixedOwner, mixedCommand); assert.ok(publicV1.ok);
    const publicApproval = await action('approvePlanAction', mixedOwner, { planKey: mixedCommand.planKey, revisionId: publicV1.revision.id, expectedApprovalId: null, requestKey: randomUUID() }); assert.ok(publicApproval.ok);
    const mixedV2 = await action('savePlanAction', mixedOwner, { ...mixedCommand, expectedVersion: 1, requestKey: randomUUID(), items: [...mixedCommand.items, { ...planItem(privatePublication.id), id: 'private-item', sku: 'mixed-private-v2-only' }] }); assert.ok(mixedV2.ok);
    const mixedApproval = await action('approvePlanAction', mixedOwner, { planKey: mixedCommand.planKey, revisionId: mixedV2.revision.id, expectedApprovalId: publicApproval.approval.id, requestKey: randomUUID() }); assert.ok(mixedApproval.ok);
    const control = await action('savePlanAction', mixedOwner, { ...command, planKey: 'public-control', requestKey: randomUUID() }); assert.ok(control.ok);
    const controlApproval = await action('approvePlanAction', mixedOwner, { planKey: 'public-control', revisionId: control.revision.id, expectedApprovalId: null, requestKey: randomUUID() }); assert.ok(controlApproval.ok);
    const beforeMixedReads = await planRows();
    const mixedBefore = await action('loadPlanWorkspaceAction', mixedOwner, mixedCommand.planKey); assert.ok(mixedBefore.ok);
    assert.deepEqual(mixedBefore.plan?.current, mixedApproval.approval);
    assert.deepEqual(mixedBefore.plan?.approvals, [mixedApproval.approval, publicApproval.approval]);
    assert.deepEqual(mixedBefore.plan?.revisions.map(row => row.body), [mixedV2.revision.body, publicV1.revision.body]);
    for (const approval of [publicApproval.approval, mixedApproval.approval]) {
      const populated = await success(`plan-approvals/${approval.id}?depth=5`, mixedOwner);
      assert.equal(typeof populated.revision, 'object'); assert.equal(populated.revision.id, approval.revisionId);
      assert.deepEqual(populated.revision.body, approval.id === publicApproval.approval.id ? publicV1.revision.body : mixedV2.revision.body);
    }
    await success(`users/${mixedUser.id}`, admin, 'PATCH', { role: 'baker' });
    const mixedBaker = await login('mixed-owner');
    const noMixedLeak = (value: object | string) => {
      for (const marker of [mixedCommand.planKey, 'mixed-public-v1-only', 'mixed-private-v2-only']) assert.ok(!JSON.stringify(value).includes(marker), marker);
    };
    const deniedPlan = await action('loadPlanWorkspaceAction', mixedBaker, mixedCommand.planKey); assert.ok(!deniedPlan.ok); noMixedLeak(deniedPlan);
    const visiblePlans = await action('loadPlanWorkspaceAction', mixedBaker, null); assert.ok(visiblePlans.ok);
    assert.deepEqual(visiblePlans.plans, [{ planKey: 'public-control', version: 1 }]); assert.equal(visiblePlans.plan, null); noMixedLeak(visiblePlans);
    const allowedPlan = await action('loadPlanWorkspaceAction', mixedBaker, 'public-control'); assert.ok(allowedPlan.ok);
    assert.deepEqual(allowedPlan.plan?.current, controlApproval.approval); noMixedLeak(allowedPlan);
    for (const depth of [0, 5]) {
      for (const collection of ['plan-revisions', 'plan-approvals']) {
        const visible = await success(`${collection}?depth=${depth}`, mixedBaker);
        assert.equal(visible.docs.length, 1); assert.equal(visible.docs[0].planKey, 'public-control'); noMixedLeak(visible);
        const filtered = await success(`${collection}?depth=${depth}&where[planKey][equals]=mixed-history`, mixedBaker);
        assert.deepEqual(filtered.docs, []); noMixedLeak(filtered);
        for (const id of collection === 'plan-revisions' ? [publicV1.revision.id, mixedV2.revision.id] : [publicApproval.approval.id, mixedApproval.approval.id]) {
          const denied = await rest(`${collection}/${id}?depth=${depth}`, mixedBaker);
          assert.ok([403, 404].includes(denied.status)); noMixedLeak(await denied.text());
        }
        const allowed = await success(`${collection}/${collection === 'plan-revisions' ? control.revision.id : controlApproval.approval.id}?depth=${depth}`, mixedBaker);
        assert.equal(allowed.planKey, 'public-control'); noMixedLeak(allowed);
        if (collection === 'plan-approvals' && depth === 5) {
          assert.equal(typeof allowed.revision, 'object'); assert.equal(allowed.revision.id, control.revision.id);
          assert.deepEqual(allowed.revision.body, control.revision.body);
        }
      }
    }
    const retained = await action('loadPlanWorkspaceAction', admin, mixedCommand.planKey); assert.ok(retained.ok);
    assert.deepEqual(retained.plan, mixedBefore.plan);
    assert.deepEqual(await planRows(), beforeMixedReads);
    assert.equal((await rest('graphql', admin, 'POST', { query: '{ PlanRevisions { docs { id } } }' })).status, 404);
    const legacy: Record<string, object[]> = {};
    for (const table of ['publications', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons']) legacy[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    const plan = secondApproval.plan;
    await writeFile(join(directory, 'expected.json'), JSON.stringify({ email: 'administrator@example.invalid', planKey: command.planKey, plan, legacy }));
  } finally { client.close(); }
  console.log('PASS: built cookie-session PLN publication/save/reopen/approve/successor/history, pinned retries, independent counts, field errors and action/REST denials');
  if (browser) {
    assert.ok(process.env.SMOKE_PASSWORD, 'Browser hold requires an explicit disposable SMOKE_PASSWORD; credentials are not printed.');
    console.log(`BROWSER_READY ${origin}/production-plans/${command.planKey} ${directory}`);
    await new Promise<void>(resolve => { process.once('SIGTERM', resolve); process.once('SIGINT', resolve); });
    // Browser QA may deliberately save successors. Restore must preserve the
    // final confirmed state, rather than compare it to the pre-interaction seed.
    const final = await action('loadPlanWorkspaceAction', admin, command.planKey); assert.ok(final.ok);
    const client = createClient({ url: target });
    try {
      const legacy: Record<string, object[]> = {};
      for (const table of ['publications', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons']) legacy[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
      await writeFile(join(directory, 'expected.json'), JSON.stringify({ email: 'administrator@example.invalid', planKey: command.planKey, plan: final.plan, legacy }));
    } finally { client.close(); }
  }
  running.kill('SIGTERM'); await new Promise<void>(resolve => running.once('exit', () => resolve()));
  await copyFile(join(directory, 'smoke.db'), join(directory, 'restored.db'));
  run(['--import', 'tsx', 'src/tests/fixtures/production-plans-smoke.ts'], { DATABASE_URI: `file:${join(directory, 'restored.db')}`, PLANS_EXPECTED: join(directory, 'expected.json') });
  console.log('PASS: stopped built-server database restored and independently read after restart');
} finally {
  if (server && server.exitCode === null) { server.kill('SIGTERM'); await new Promise<void>(resolve => server!.once('exit', () => resolve())); }
  await rm(directory, { recursive: true, force: true });
}
