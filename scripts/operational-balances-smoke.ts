import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { createClient } from '@libsql/client';
import { COLUMNS } from '../src/features/operational-balances/csv';
import { assertAppSignIn } from './assert-app-sign-in';

const directory = await mkdtemp(join(tmpdir(), '5ciastek-sales-smoke-'));
const target = `file:${join(directory, 'preview.db')}`, password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3196';
let server: ChildProcess | undefined, output = '';
const run = (args: string[], extra: Record<string, string> = {}) => { const result = spawnSync(process.execPath, args, { env: { ...env, ...extra }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stdout + result.stderr); };
try {
  run(['scripts/migrate.mjs']); run(['--import', 'tsx', 'src/tests/fixtures/operational-balances-smoke.ts']);
  const running = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3196'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); server = running;
  running.stdout!.on('data', chunk => { output += chunk; }); running.stderr!.on('data', chunk => { output += chunk; });
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) { assert.equal(running.exitCode, null, output); await setTimeout(500); }
  assert.ok(output.includes('Ready in'), output);
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  const actionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === 'loadSalesMetadataAction')?.[0];
  assert.ok(actionId, 'Built metadata action must be discoverable');
  const tokens = new Map<string, string>();
  let publicationId = 0;
  for (const role of [null, 'invalid', 'editor', 'baker', 'administrator']) {
    let token = role === 'invalid' ? 'invalid-token' : '';
    if (role && role !== 'invalid') {
      const response = await fetch(`${origin}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${role}@example.invalid`, password }) });
      assert.equal(response.status, 200); token = (await response.json()).token;
      tokens.set(role, token);
    }
    const cookie: Record<string, string> = token ? { Cookie: `payload-token=${token}` } : {};
    const page = await fetch(`${origin}/operational-balances`, { headers: cookie, redirect: 'manual' });
    const html = await page.text();
    const needsSignIn = role === null || role === 'invalid';
    if (needsSignIn) assertAppSignIn(page, html, origin, '/operational-balances');
    else assert.equal(page.status, 200);
    const response: Response = await fetch(`${origin}/operational-balances`, { method: 'POST', headers: { ...cookie, Origin: origin, 'Next-Action': actionId, 'Content-Type': 'text/plain;charset=UTF-8' }, body: '[]' });
    const flight = await response.text(); assert.equal(response.status, 200);
    const chunk = flight.split('\n').find(line => line.startsWith('1:')); assert.ok(chunk);
    const result = JSON.parse(chunk.slice(2));
    for (const text of [html, flight]) for (const marker of ['CONFIDENTIAL_RECIPE_PROCESS', 'CONFIDENTIAL_RECIPE_STEP', 'CONFIDENTIAL_DRAFT_ONLY']) assert.ok(!text.includes(marker), marker);
    if (role === 'administrator') {
      assert.equal(result.ok, true); assert.equal(result.publications.length, 1);
      assert.deepEqual(Object.keys(result.publications[0]).sort(), ['id', 'name', 'versionKey']);
      assert.equal(result.publications[0].name, 'Chleb CSV'); publicationId = result.publications[0].id; assert.ok(html.includes('Podgląd jest lokalny do potwierdzenia'));
    } else {
      assert.equal(result.ok, false); assert.equal(result.category, 'denied');
      assert.ok(!html.includes('Chleb CSV')); assert.ok(!flight.includes('Chleb CSV'));
      if (!needsSignIn) assert.ok(html.includes('wymaga konta administratora'));
    }
  }
  console.log('PASS: built sales-preview page/action administrator-only metadata, role/session denials and minimal DTO');
  async function action(name: string, token: string | null, args: object[] | number[]) {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0]; assert.ok(id, name);
    const response = await fetch(`${origin}/operational-balances`, { method: 'POST', headers: { Origin: origin, 'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8', ...(token ? { Cookie: `payload-token=${token}` } : {}) }, body: JSON.stringify(args) });
    const text = await response.text(); assert.equal(response.status, 200, text);
    const chunk = text.split('\n').find(line => line.startsWith('1:')); assert.ok(chunk, text); return JSON.parse(chunk.slice(2));
  }
  const admin = tokens.get('administrator')!;
  const command = { requestKey: 'http-command-1', text: `${COLUMNS}\nHTTP,1,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross`, zone: 'Europe/Warsaw', mappings: [{ source: 'HTTP', sourceSku: 'CH', publicationId }] };
  const first = await action('admitSalesAction', admin, [command]); assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(first.receipt.body.summary.total.cents, '5400');
  assert.deepEqual((await action('admitSalesAction', admin, [command])).receipt, first.receipt);
  const duplicate = await action('admitSalesAction', admin, [{ ...command, requestKey: 'http-command-2' }]); assert.equal(duplicate.ok, true); assert.equal(duplicate.receipt.body.summary.duplicate, 1); assert.equal(duplicate.receipt.body.summary.total.cents, '0');
  const conflict = await action('admitSalesAction', admin, [{ ...command, requestKey: 'http-command-3', text: command.text.replace(',3,', ',4,') }]); assert.equal(conflict.ok, true); assert.equal(conflict.receipt.body.summary.conflict, 1);
  assert.equal((await action('admitSalesAction', admin, [{ ...command, zone: 'Europe/Paris' }])).category, 'conflict');
  assert.equal((await action('admitSalesAction', admin, [{ ...command, requestKey: 'oversized', text: 'x'.repeat(1024 * 1024 + 1) }])).category, 'validation');
  const saved = await action('readSalesAdmissionAction', admin, [first.receipt.id]); assert.deepEqual(saved.receipt, first.receipt);
  const history = await action('listSalesAdmissionsAction', admin, [1]); assert.equal(history.ok, true); assert.equal(history.history.docs.length, 3);
  assert.ok((await (await fetch(`${origin}/operational-balances/${first.receipt.id}`, { headers: { Cookie: `payload-token=${admin}` } })).text()).includes('Zapisane rozliczenie'));
  for (const token of [null, 'invalid-token', tokens.get('editor')!, tokens.get('baker')!]) {
    for (const [name, args] of [['admitSalesAction', [command]], ['readSalesAdmissionAction', [first.receipt.id]], ['listSalesAdmissionsAction', [1]]] as const) {
      const denied = await action(name, token, [...args]); assert.equal(denied.ok, false); assert.equal(denied.category, 'denied'); assert.ok(!JSON.stringify(denied).includes('HTTP'));
    }
    const path = `/operational-balances/${first.receipt.id}`;
    const page = await fetch(`${origin}${path}`, { headers: token ? { Cookie: `payload-token=${token}` } : {}, redirect: 'manual' });
    const deniedPage = await page.text();
    if (!token || token === 'invalid-token') assertAppSignIn(page, deniedPage, origin, path);
    else assert.equal(page.status, 200);
    assert.ok(!deniedPage.includes('HTTP')); assert.ok(!deniedPage.includes('5400'));
    for (const collection of ['sales-admission-rows', 'sales-admission-batches']) {
      const response = await fetch(`${origin}/api/${collection}?depth=5`, { headers: token ? { Authorization: `JWT ${token}` } : {} }); assert.equal(response.status, 403);
    }
  }
  for (const collection of ['sales-admission-rows', 'sales-admission-batches']) {
    const response = await fetch(`${origin}/api/${collection}?depth=0`, { headers: { Authorization: `JWT ${admin}` } }); assert.equal(response.status, 200);
    const documents = await response.json(); assert.ok(documents.docs.length);
    for (const method of ['POST', 'PATCH', 'DELETE']) {
      const path = method === 'POST' ? collection : `${collection}/${documents.docs[0].id}`;
      const denied = await fetch(`${origin}/api/${path}`, { method, headers: { Authorization: `JWT ${admin}`, 'Content-Type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify({ ...command, context: { salesAdmission: true } }) }) }); assert.equal(denied.status, 403);
    }
  }
  await writeFile(join(directory, 'admission-command.json'), JSON.stringify({ command, receipt: first.receipt }), { mode: 0o600 });
  console.log('PASS: built atomic sales admission, stable receipt replay, global duplicate/conflict history, action/page/REST denials');
  if (process.env.SALES_BROWSER === '1') {
    await writeFile(join(directory, 'browser-credential'), password, { mode: 0o600 });
    console.log(`BROWSER_READY ${origin}/operational-balances ${directory}`);
    await new Promise<void>(resolve => { process.once('SIGTERM', resolve); process.once('SIGINT', resolve); });
  }
  running.kill('SIGTERM'); await new Promise<void>(resolve => running.once('exit', () => resolve()));
  const client = createClient({ url: target });
  try {
    const expected: Record<string, object[]> = {};
    for (const table of ['sales_admission_rows', 'sales_admission_batches']) expected[table] = (await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows;
    await writeFile(join(directory, 'admission-rows.json'), JSON.stringify(expected), { mode: 0o600 });
  } finally { client.close(); }
  await copyFile(join(directory, 'preview.db'), join(directory, 'restored.db'));
  run(['--import', 'tsx', 'src/tests/fixtures/operational-balances-smoke.ts'], { SALES_CHECK: '1', DATABASE_URI: `file:${join(directory, 'restored.db')}` });
  run(['--import', 'tsx', 'src/tests/fixtures/operational-balances-smoke.ts'], { SALES_CHECK: '1' });
  console.log('PASS: separate-process restored admission receipt replay, exact frozen rows and unchanged legacy business records');
} finally {
  if (server && server.exitCode === null) { server.kill('SIGTERM'); await new Promise<void>(resolve => server!.once('exit', () => resolve())); }
  await rm(directory, { recursive: true, force: true });
}
