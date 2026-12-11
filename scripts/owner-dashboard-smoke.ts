import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { lstat, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { assertAppSignIn } from './assert-app-sign-in';

const host = '127.0.0.1';
const port = 3191;
const origin = `http://${host}:${port}`;
const route = '/owner-dashboard';
const password = randomBytes(32).toString('hex');
const email = (name: string) => `${name}@example.invalid`;
const restrictedMarkers = ['ast-restricted-oven-report', 'ast-restricted-revision', '06:43', '75%',
  '360 minut pracy na 480 minut', 'Syntetyczny plan pieca OPT', 'evidence-ovenPlan',
  'demo-main-2026-06-20-waste', 'demo-main-2026-06-20-work', '10 szt.', '12 roboczogodzin',
  '2026-06-19T23:59:00+02:00', 'Brak kosztów dla wybranego dnia', 'Brak wyceny odpadów'];
const otherMarkers = ['ast-other-scope-report', '847 szt.', 'Syntetyczny raport Południe'];
const salesMarkers = ['100 szt.', '1 000,00 PLN', 'evidence-salesUnits', 'demo-main-2026-06-20-sales'];
const assetMarkers = ['ast-restricted-oven-report', 'ast-restricted-revision', 'ast-other-scope-report',
  'demo-main-2026-06-20-sales', 'demo-main-2026-06-20-waste', 'demo-main-2026-06-20-work'];
const modes = ['html', 'flight', 'prefetch'] as const;
type Mode = typeof modes[number];

let server: ChildProcess | undefined;
let directory: string | undefined;
let phase = 'build/target guard';
let stopping = false;
let finishHold: (() => void) | undefined;
const requestStop = () => { stopping = true; finishHold?.(); };
process.on('SIGINT', requestStop);
process.on('SIGTERM', requestStop);

async function start(env: NodeJS.ProcessEnv) {
  const reservation = createServer();
  await new Promise<void>((resolve, reject) => {
    reservation.once('error', reject);
    reservation.listen(port, host, resolve);
  });
  await new Promise<void>((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', host, '-p', String(port)],
    { env, stdio: ['ignore', 'pipe', 'ignore'] });
  server = child;
  let output = '';
  let ready = false;
  child.stdout.on('data', chunk => {
    if (!ready) { output = (output + chunk).slice(-4096); ready = output.includes('Ready in'); }
  });
  // Never send cookies to an existing listener; require this child to report readiness.
  for (let attempt = 0; attempt < 120 && !ready; attempt++) {
    assert.ok(!stopping && child.exitCode === null && child.signalCode === null, 'Owned child exited or was interrupted');
    await delay(250);
  }
  assert.ok(ready && child.exitCode === null && child.signalCode === null, 'Owned child did not become ready');
}

async function stop() {
  const child = server;
  server = undefined;
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const closed = once(child, 'close');
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 10_000);
  try { await closed; } finally { clearTimeout(timer); }
}

const cookie = (session?: string) => session ? { Cookie: session } : undefined;
function request(path: string, init?: RequestInit) {
  assert.ok(!stopping && server && server.exitCode === null && server.signalCode === null, 'No owned server');
  return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15_000) });
}

async function login(name: string) {
  const response = await request('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email(name), password }) });
  assert.equal(response.status, 200, 'Synthetic login HTTP');
  const session = response.headers.getSetCookie().find(value => value.startsWith('payload-token='))?.split(';')[0];
  assert.ok(session, 'Missing synthetic session cookie');
  await response.body?.cancel();
  return session;
}

async function page(mode: Mode, session?: string, query = '', needsSignIn = false) {
  const init = { headers: { ...cookie(session), ...(mode === 'html' ? {} : { RSC: '1' }),
    ...(mode === 'prefetch' ? { 'Next-Router-Prefetch': '1' } : {}) } };
  let response = await request(route + query, init);
  if (mode !== 'html' && response.status === 307) {
    // Next normalizes the Flight cache key. Follow only the same owned route/query.
    const location = new URL(response.headers.get('location') ?? '', origin);
    assert.ok(location.origin === origin && !location.username && !location.password && !location.hash);
    if (location.pathname === route) {
      const parameters = new URLSearchParams(location.search);
      assert.ok(parameters.has('_rsc'));
      parameters.delete('_rsc');
      assert.equal(parameters.toString(), new URLSearchParams(query).toString());
      await response.body?.cancel();
      response = await request(location.pathname + location.search, init);
    }
  }
  // Prefetch may stop at the shell without evaluating the page guard.
  if (needsSignIn && (mode !== 'prefetch' || response.status === 307)) {
    const body = await response.text();
    assertAppSignIn(response, body, origin, route + query);
    return body;
  }
  assert.equal(response.status, 200, `${mode} HTTP`);
  assert.ok(response.headers.get('content-type')?.includes(mode === 'html' ? 'text/html' : 'text/x-component'), `${mode} content type`);
  assert.ok(response.headers.get('cache-control')?.includes('no-store'), `${mode} must not be stored`);
  return (await response.text()).replaceAll('<!-- -->', '');
}

function includes(body: string, phrases: string[]) {
  for (const [index, phrase] of phrases.entries()) assert.ok(body.includes(phrase), `Missing expected phrase #${index + 1}`);
}
function excludes(body: string, phrases: string[]) {
  for (const [index, phrase] of phrases.entries()) assert.ok(!body.includes(phrase), `Unexpected disclosure at marker #${index + 1}`);
}
async function denied(session?: string, query = '', needsSignIn = false) {
  for (const mode of modes) {
    const body = await page(mode, session, query, needsSignIn);
    // Prefetch may contain only the shell; HTML and navigational Flight must contain the denial.
    if (!needsSignIn && mode !== 'prefetch') includes(body, ['Brak dostępu do panelu demonstracyjnego.']);
    excludes(body, [...salesMarkers, ...restrictedMarkers, ...otherMarkers, 'owner-dashboard-date']);
  }
}

async function databaseSnapshot(path: string) {
  const files = (await readdir(path)).filter(name => /^smoke\.db(?:-wal|-journal)?$/.test(name)).sort();
  return Promise.all(files.map(async name => `${name}:${createHash('sha256').update(await readFile(join(path, name))).digest('hex')}`));
}

async function main() {
  assert.ok(process.argv.length === 2 && !('DATABASE_URI' in process.env) && !('CONFIRM_DATABASE_URI' in process.env)
    && !('OWNER_DASHBOARD_GRANTS' in process.env), 'Smoke refuses caller-provided targets, grants or arguments');
  assert.ok((await readFile('.next/BUILD_ID', 'utf8')).trim(), 'Build the current source first');
  const paths = Object.keys(JSON.parse(await readFile('.next/server/app-paths-manifest.json', 'utf8')));
  assert.deepEqual(paths.filter(path => path.includes(route)), [`/(app)${route}/page`]);
  const actions: { node: Record<string, { workers: Record<string, object> }>; edge: Record<string, { workers: Record<string, object> }> } =
    JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  assert.ok([...Object.values(actions.node), ...Object.values(actions.edge)].every(entry => Object.keys(entry.workers).every(path => !path.includes(route))), 'Dashboard must not register an action');

  phase = 'migration and account seed';
  directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-owner-dashboard-'));
  const target = pathToFileURL(join(directory, 'smoke.db')).href;
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
    ENABLE_UNFINISHED_FEATURES: 'true',
    NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target,
    PAYLOAD_SECRET: randomBytes(32).toString('hex'), NEXT_TELEMETRY_DISABLED: '1' };
  function run(args: string[], childEnv: NodeJS.ProcessEnv) {
    const result = spawnSync(process.execPath, args, { env: childEnv, encoding: 'utf8', timeout: 60_000 });
    assert.equal(result.status, 0, 'Disposable subprocess failed');
    return result.stdout;
  }
  run(['scripts/migrate.mjs'], env);
  const seeded = run(['--import', 'tsx', 'src/tests/fixtures/owner-dashboard-smoke-users.ts'], { ...env, OWNER_DASHBOARD_SMOKE_PASSWORD: password });
  const grants = /^AST_SMOKE_GRANTS (\{"full":\d+,"restricted":\d+\})$/m.exec(seeded)?.[1];
  assert.ok(grants, 'Seeder did not provide account IDs');
  const grantedEnv = { ...env, OWNER_DASHBOARD_GRANTS: grants };

  phase = 'authorized launch and anonymous/baker/unmapped denials';
  await start(grantedEnv);
  await denied(undefined, '', true);
  await denied('payload-token=invalid', '', true);
  await denied(await login('baker'));
  await denied(await login('unmapped'));
  const full = await login('full');
  const restricted = await login('restricted');
  const beforeReads = await databaseSnapshot(directory);

  phase = 'full owner, coverage, dates and citation targets';
  const sameDay = '?date=2026-06-20';
  const fullHtml = await page('html', full);
  includes(fullHtml, [...salesMarkers, 'Dane syntetyczne', 'Europe/Warsaw', 'Wykonanie w przykładzie', 'id="owner-plan"', '75%',
    '10 szt.', '60 min', '12 roboczogodzin', 'Brak kosztów dla wybranego dnia', '19.06.2026, 23:59',
    'Brak potwierdzonego zajęcia i zwolnienia pieca', '20.06.2026, 12:00', 'Częściowe pokrycie',
    'Ograniczenia:', 'Podstawa:', 'id="evidence-ovenPlan"', 'ast-restricted-oven-report', 'ast-restricted-revision']);
  excludes(fullHtml, otherMarkers);
  const anchors = [...fullHtml.matchAll(/href="#(evidence-[\w]+)"/g)];
  assert.equal(anchors.length, 6, 'Expected one source link per available metric');
  for (const [, anchor] of anchors) assert.ok(fullHtml.includes(`id="${anchor}"`), 'Missing authorized citation target');
  for (const mode of modes) {
    const granted = await page(mode, full, sameDay);
    if (mode !== 'prefetch') includes(granted, [...salesMarkers, '75%', 'ast-restricted-oven-report']);
    const reused = await page(mode, restricted, sameDay);
    if (mode !== 'prefetch') includes(reused, salesMarkers);
    excludes(reused, [...restrictedMarkers, ...otherMarkers]);
    const limited = await page(mode, restricted, sameDay + '&scope=demo-other&source=ovenPlan');
    if (mode !== 'prefetch') includes(limited, [...salesMarkers, 'Brak dostępnych danych']);
    excludes(limited, [...restrictedMarkers, ...otherMarkers]);
  }
  // URL fragments never leave the browser. The reused restricted document has neither link nor target.
  const zero = await page('html', full, '?date=2026-06-21');
  includes(zero, ['0 min', 'href="#evidence-stockout"', 'Pełne pokrycie']);
  const empty = await page('html', full, '?date=2026-06-22');
  includes(empty, ['Brak raportów dla wybranej daty.']);
  excludes(empty, ['0 min', ...salesMarkers, ...restrictedMarkers]);
  for (const query of ['?date=2026-06-31', '?date=2026-06-20&date=2026-06-21']) {
    const invalid = await page('html', full, query);
    includes(invalid, ['Wybierz jedną poprawną datę.']);
    excludes(invalid, [...salesMarkers, ...restrictedMarkers]);
  }
  assert.deepEqual(await databaseSnapshot(directory), beforeReads, 'Dashboard reads changed disposable database contents');

  phase = 'revoked cookie and absent AST REST surface';
  const logout = await request('/api/users/logout', { method: 'POST', headers: cookie(full) });
  assert.equal(logout.status, 200);
  await logout.body?.cancel();
  await denied(full, sameDay, true);
  const api = await request(`/api${route}`, { headers: cookie(restricted) });
  assert.equal(api.status, 404);
  excludes(await api.text(), [...salesMarkers, ...restrictedMarkers, ...otherMarkers]);
  const activeFull = await login('full');
  includes(await page('html', activeFull, sameDay), salesMarkers);
  await stop();

  phase = 'missing and mismatched launch settings';
  for (const settings of [env, { ...grantedEnv, CONFIRM_DATABASE_URI: pathToFileURL(join(directory, 'not-smoke.db')).href }]) {
    await start(settings);
    await denied(activeFull, sameDay);
    await stop();
  }

  phase = 'client assets';
  for (const asset of await readdir('.next/static', { recursive: true })) {
    if (/\.(?:js|json|map)$/.test(asset)) excludes(await readFile(join('.next/static', asset), 'utf8'), assetMarkers);
  }
  console.log('PASS: built AST scoped daily read, citations, zero/empty/invalid dates, HTML/Flight/prefetch denials, revoked cookie, launch guard and client asset isolation.');

  if (process.env.OWNER_DASHBOARD_BROWSER === '1') {
    phase = 'browser hold';
    await start(grantedEnv);
    const credential = join(directory, 'browser-credentials.json');
    await writeFile(credential, JSON.stringify({ password, emails: Object.fromEntries(['full', 'restricted', 'unmapped', 'baker'].map(name => [name, email(name)])) }), { mode: 0o600, flag: 'wx' });
    assert.equal((await lstat(credential)).mode & 0o777, 0o600);
    console.log(`BROWSER_READY ${origin}${route} ownerPid=${process.pid} credential=${credential}`);
    await new Promise<void>(resolve => { if (stopping) resolve(); else finishHold = resolve; });
  }
}

try {
  await main();
} catch (error) {
  const detail = error instanceof Error ? error.stack?.split('\n').slice(1).find(line => line.includes('owner-dashboard-smoke.ts')) : '';
  console.error(`FAIL: AST smoke — ${phase}; diagnostics withheld.${detail ? `\n${detail.trim()}` : ''}`);
  process.exitCode = 1;
} finally {
  await stop();
  if (directory) await rm(directory, { recursive: true, force: true });
  process.off('SIGINT', requestStop);
  process.off('SIGTERM', requestStop);
}
