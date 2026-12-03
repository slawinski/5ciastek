import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { createClient } from '@libsql/client';
import { workforceFixture } from '../src/tests/fixtures/workforce';
import type * as actions from '../src/features/workforce/workforce.actions';
type Wire = string | number | boolean | null | undefined | Wire[] | { [key: string]: Wire };
function decode(text: string) {
  const chunks = new Map(text.split('\n').filter(line => /^[0-9a-f]+:/.test(line)).map(line => { const i = line.indexOf(':'); return [line.slice(0, i), line.slice(i + 1)]; }));
  const root: Wire = JSON.parse(chunks.get('1')!);
  function resolve(value: Wire): Wire {
    if (value === '$undefined') return undefined;
    if (typeof value === 'string' && value.startsWith('$$')) return value.slice(1);
    if (typeof value === 'string' && /^\$[0-9a-f]+(?::|$)/.test(value)) {
      const [id, ...path] = value.slice(1).split(':'); let target: Wire = id === '1' ? root : JSON.parse(chunks.get(id)!);
      for (const key of path) { if (target === null || typeof target !== 'object') throw new Error('Invalid wire reference'); target = Array.isArray(target) ? target[Number(key)] : target[key]; }
      return resolve(target);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }
  return JSON.parse(JSON.stringify(resolve(root)));
}
const directory = await mkdtemp(join(tmpdir(), '5ciastek-wrk-smoke-')), target = `file:${join(directory, 'smoke.db')}`, password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3195'; let server: ChildProcess | undefined, output = '';
const run = (args: string[], extra: Partial<NodeJS.ProcessEnv> = {}) => { const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stdout + result.stderr); };
try {
  run(['scripts/migrate.mjs']); run(['--import', 'tsx', 'src/tests/fixtures/workforce-smoke.ts'], { WORKFORCE_MODE: 'seed' });
  const running = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3195'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); server = running;
  running.stdout!.on('data', chunk => { output += chunk; }); running.stderr!.on('data', chunk => { output += chunk; });
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) { assert.equal(running.exitCode, null, output); await setTimeout(500); } assert.ok(output.includes('Ready in'), output);
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  async function action<K extends keyof typeof actions>(name: K, token: string | null, ...args: Parameters<typeof actions[K]>): Promise<Awaited<ReturnType<typeof actions[K]>>> {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0]; assert.ok(id, name);
    const response = await fetch(`${origin}/workforce`, { method: 'POST', headers: { Origin: origin, 'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8', ...(token ? { Cookie: `payload-token=${token}` } : {}) }, body: JSON.stringify(args) }); const text = await response.text(); assert.equal(response.status, 200, text); return decode(text);
  }
  const login = async (role: string) => { const response = await fetch(`${origin}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${role}@example.invalid`, password }) }); assert.equal(response.status, 200); return String((await response.json()).token); };
  let admin = await login('administrator'); const editor = await login('editor'), baker = await login('baker'), expired = await readFile(join(directory, 'expired-token'), 'utf8');
  const command = { scheduleKey: 'HTTP-G', requestKey: randomUUID(), expectedVersion: 0, expectedReceiptId: null, input: workforceFixture() };
  const saved = await action('saveWorkforceAction', admin, command); assert.ok(saved.ok, JSON.stringify(saved));
  const publish = { scheduleKey: command.scheduleKey, requestKey: randomUUID(), expectedVersion: 1, expectedReceiptId: null, revisionId: saved.result.id, kind: 'publish' as const, reason: '' };
  const official = await action('publishWorkforceAction', admin, publish); assert.ok(official.ok); assert.equal(official.plan.official?.body.input.workers.length, 1);
  const successor = await action('saveWorkforceAction', admin, { ...command, expectedVersion: 1, expectedReceiptId: official.result.id, requestKey: randomUUID(), input: workforceFixture(2) }); assert.ok(successor.ok); assert.equal(successor.plan.official?.version, 1);
  const cancelled = await action('publishWorkforceAction', admin, { ...publish, kind: 'cancel', reason: 'Syntetyczna zmiana organizacji', expectedVersion: 2, expectedReceiptId: official.result.id, requestKey: randomUUID() }); assert.ok(cancelled.ok); assert.equal(cancelled.plan.official, null);
  const old = await action('publishWorkforceAction', admin, publish); assert.ok(old.ok); assert.equal(old.result.id, official.result.id); assert.equal(old.plan.official, null);
  const next = await action('publishWorkforceAction', admin, { ...publish, revisionId: successor.result.id, expectedVersion: 2, expectedReceiptId: cancelled.result.id, requestKey: randomUUID() }); assert.ok(next.ok); assert.equal(next.plan.official?.version, 2);
  for (const token of [null, 'invalid-token', expired, editor, baker]) {
    const denied = await action('loadWorkforceAction', token, command.scheduleKey); assert.equal(denied.ok, false); assert.ok(!JSON.stringify(denied).includes('Osoba 1'));
    assert.equal((await action('saveWorkforceAction', token, command)).ok, false); assert.equal((await action('publishWorkforceAction', token, publish)).ok, false);
    const page = await fetch(`${origin}/workforce/${command.scheduleKey}`, { headers: token ? { Cookie: `payload-token=${token}` } : {} }); assert.ok(!(await page.text()).includes('Osoba 1'));
    for (const collection of ['workforce-plan-versions', 'workforce-publications']) { const response = await fetch(`${origin}/api/${collection}?depth=5`, { headers: token ? { Authorization: `JWT ${token}` } : {} }); assert.equal(response.status, 403); }
  }
  for (const [collection, id] of [['workforce-plan-versions', saved.result.id], ['workforce-publications', official.result.id]] as const) {
    for (const method of ['POST', 'PATCH', 'DELETE']) { const response = await fetch(`${origin}/api/${method === 'POST' ? collection : `${collection}/${id}`}`, { method, headers: { Authorization: `JWT ${admin}`, 'Content-Type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify({ ...command, context: { workforce: true } }) }) }); assert.equal(response.status, 403); }
  }
  const createdManager = await fetch(`${origin}/api/users`, { method: 'POST', headers: { Authorization: `JWT ${admin}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'manager@example.invalid', password, role: 'administrator' }) }); assert.equal(createdManager.status, 201);
  const maintainer = await login('manager');
  for (const role of ['baker', 'administrator']) {
    const changed: Response = await fetch(`${origin}/api/users/${saved.result.actor}`, { method: 'PATCH', headers: { Authorization: `JWT ${maintainer}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) }); assert.equal(changed.status, 200);
    if (role === 'baker') { const revoked = await action('loadWorkforceAction', admin, command.scheduleKey); assert.equal(revoked.ok, false); assert.ok(!JSON.stringify(revoked).includes('Osoba 1')); }
  }
  admin = await login('administrator');
  console.log('PASS: workforce built save/publish/successor/cancel/history, stable retries and role/session/REST denials');
  if (process.env.WORKFORCE_BROWSER === '1') { await writeFile(join(directory, 'browser-credential'), password, { mode: 0o600 }); console.log(`BROWSER_READY ${origin}/workforce ${directory}`); await new Promise<void>(resolve => { process.once('SIGTERM', resolve); process.once('SIGINT', resolve); }); }
  const final = await action('loadWorkforceAction', admin, command.scheduleKey, saved.result.id); assert.ok(final.ok);
  const client = createClient({ url: target });
  try { const rows = { versions: (await client.execute('SELECT * FROM workforce_plan_versions ORDER BY id')).rows, receipts: (await client.execute('SELECT * FROM workforce_publications ORDER BY id')).rows }; await writeFile(join(directory, 'expected.json'), JSON.stringify({ view: final.plan, rows, email: 'administrator@example.invalid', scheduleKey: command.scheduleKey, selectedId: saved.result.id, command, first: saved.result }), { mode: 0o600 }); } finally { client.close(); }
  running.kill('SIGTERM'); await new Promise<void>(resolve => running.once('exit', () => resolve())); await copyFile(join(directory, 'smoke.db'), join(directory, 'restored.db'));
  run(['--import', 'tsx', 'src/tests/fixtures/workforce-smoke.ts'], { DATABASE_URI: `file:${join(directory, 'restored.db')}`, WORKFORCE_MODE: 'check' });
  console.log('PASS: workforce independent restored publication/history and exact replay');
} finally { if (server && server.exitCode === null) { server.kill('SIGTERM'); await new Promise<void>(resolve => server!.once('exit', () => resolve())); } await rm(directory, { recursive: true, force: true }); }
