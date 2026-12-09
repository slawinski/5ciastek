import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { lstat, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import type * as actions from '../src/features/quality-journal/journal.actions';

const host = '127.0.0.1';
const port = 3190;
const origin = `http://${host}:${port}`;
const route = '/quality-journal';
const names = ['operator', 'viewer', 'ungranted'] as const;
const email = (name: typeof names[number]) => `${name}@example.invalid`;
const password = randomBytes(32).toString('hex');
const directories: string[] = [];
let server: ChildProcess | undefined;
let phase = 'build/target guard';
const shutdown = new AbortController();
const interrupt = () => shutdown.abort();
process.on('SIGINT', interrupt);
process.on('SIGTERM', interrupt);

async function seed() {
  const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-quality-journal-'));
  directories.push(directory);
  const path = join(directory, 'smoke.db');
  await writeFile(path, '', { mode: 0o600, flag: 'wx' });
  const target = pathToFileURL(path).href;
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
    ENABLE_UNFINISHED_FEATURES: 'true',
    NODE_ENV: 'production' as const, DATABASE_URI: target, CONFIRM_DATABASE_URI: target,
    PAYLOAD_SECRET: randomBytes(32).toString('hex'), NEXT_TELEMETRY_DISABLED: '1' };
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/tests/fixtures/quality-journal-smoke.ts'], {
    env: { ...env, QUALITY_JOURNAL_SMOKE_PASSWORD: password }, encoding: 'utf8', timeout: 60_000,
  });
  assert.equal(result.status, 0, 'Owned pre-QLT migration, seed or upgrade failed');
  const grants = /^QLT_SMOKE_GRANTS (\{"operator":[1-9]\d*,"viewer":[1-9]\d*\})$/m.exec(result.stdout)?.[1];
  assert.ok(grants, 'Seeder did not return synthetic grant IDs');
  return { directory, target, env: { ...env, QUALITY_JOURNAL_GRANTS: grants } };
}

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
  let failed = false;
  child.once('error', () => { failed = true; });
  child.stdout.on('data', chunk => { output = (output + chunk).slice(-4096); });
  for (let attempt = 0; attempt < 120; attempt++) {
    assert.ok(!failed && child.exitCode === null && child.signalCode === null, 'Owned server exited');
    shutdown.signal.throwIfAborted();
    // Never send cookies or credentials to a listener that did not start as this child.
    if (output.includes('Ready in')) return;
    await delay(250);
  }
  assert.fail('Owned server did not become ready');
}

async function stop() {
  const child = server;
  server = undefined;
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const closed = once(child, 'close');
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 10_000);
  try { await closed; } finally { clearTimeout(timer); }
}

const cookie = (session?: string) => session ? { Cookie: session } : undefined;
const json = { 'Content-Type': 'application/json' };
function http(path: string, init?: RequestInit) {
  assert.ok(server && server.exitCode === null && server.signalCode === null, 'No owned server');
  return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: AbortSignal.any([shutdown.signal, AbortSignal.timeout(15_000)]) });
}

async function login(name: typeof names[number]) {
  const response = await http('/api/users/login', { method: 'POST', headers: json, body: JSON.stringify({ email: email(name), password }) });
  assert.equal(response.status, 200, 'Synthetic login HTTP');
  const session = response.headers.getSetCookie().find(value => value.startsWith('payload-token='))?.split(';')[0];
  assert.ok(session, 'Missing synthetic session cookie');
  await response.body?.cancel();
  return session;
}

async function page(path: string, session?: string) {
  const response = await http(path, { headers: cookie(session) });
  assert.equal(response.status, 200);
  assert.ok(response.headers.get('content-type')?.includes('text/html'));
  if (path.startsWith(route)) assert.ok(response.headers.get('cache-control')?.includes('no-store'));
  return (await response.text()).replaceAll('<!-- -->', '');
}

type Flight = string | number | boolean | null | Flight[] | { [key: string]: Flight };
function decode(text: string) {
  const chunks = new Map([...text.matchAll(/^([\da-f]+):(\{.*)$/gm)].map(([, id, chunk]) => [id, chunk]));
  const root = JSON.parse(chunks.get('0')!) as { a: string };
  assert.match(root.a, /^\$@[\da-f]+$/);
  function resolve(value: Flight): unknown {
    if (value === '$undefined') return undefined;
    if (typeof value === 'string' && /^\$[\da-f]+(?::|$)/.test(value)) {
      const [id, ...keys] = value.slice(1).split(':');
      let referenced = JSON.parse(chunks.get(id)!) as Flight;
      for (const key of keys) {
        assert.ok(referenced && typeof referenced === 'object');
        referenced = Array.isArray(referenced) ? referenced[Number(key)] : referenced[key];
      }
      return resolve(referenced);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }
  return resolve(`$${root.a.slice(2)}`);
}

async function main() {
  assert.ok(process.argv.length === 2 && !['DATABASE_URI', 'CONFIRM_DATABASE_URI', 'QUALITY_JOURNAL_GRANTS', 'QUALITY_JOURNAL_SMOKE_PASSWORD']
    .some(key => key in process.env), 'Smoke refuses caller-provided targets, grants, passwords or arguments');
  assert.ok((await readFile('.next/BUILD_ID', 'utf8')).trim());
  const manifest: { node: Record<string, { exportedName: string; workers: Record<string, object> }> } =
    JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  async function action<K extends keyof typeof actions>(name: K, session: string | undefined, ...args: Parameters<typeof actions[K]>): Promise<Awaited<ReturnType<typeof actions[K]>>> {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name && Object.keys(entry.workers).some(path => path.endsWith(`${route}/page`)))?.[0];
    assert.ok(id, 'Action missing from current build');
    const response = await http(route, { method: 'POST', headers: { ...cookie(session), Origin: origin,
      'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) });
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('content-type')?.includes('text/x-component'));
    return decode(await response.text()) as Awaited<ReturnType<typeof actions[K]>>;
  }
  const load = async (session: string, step = 'connection') => {
    const outcome = await action('loadQualityJournalAction', session, step);
    assert.ok(outcome.ok, `Granted load returned ${outcome.ok ? 'success' : outcome.code}`);
    return outcome.workspace;
  };
  const alarmId = 'sim:qlt:alarm:v1-connection';
  const ack = { kind: 'acknowledgment', stepId: 'connection', alarmId, requestKey: 'smoke-ack', expectedHead: 0 } as const;
  async function denied(session?: string) {
    if (session) {
      const html = await page(route, session);
      assert.ok(html.includes('Brak dostępu do dziennika urządzenia.') && !html.includes('sim:qlt:'));
      assert.ok(!html.includes('Przejdź do logowania') && !html.includes('Zaloguj się'));
    } else {
      const response = await http(route);
      const html = await response.text();
      assert.ok(!html.includes('sim:qlt:'));
      const location = response.status === 307 ? response.headers.get('location')
        : /NEXT_REDIRECT;(?:replace|push);([^"\\]+);307;/.exec(html)?.[1];
      assert.ok(location, 'Expected application sign-in redirect');
      assert.equal(new URL(location, origin).href, `${origin}/login?${new URLSearchParams({ returnTo: route })}`);
    }
    assert.equal(await action('loadQualityJournalAction', session).then(result => result.ok ? 'success' : result.code), 'denied');
    assert.equal(await action('saveQualityJournalAction', session, ack).then(result => result.ok ? 'success' : result.code), 'denied');
  }

  phase = 'pre-QLT migration, seed and additive upgrade';
  const { target, env } = await seed();
  phase = 'unbound denial with a valid synthetic operator cookie';
  await start({ ...env, CONFIRM_DATABASE_URI: '', QUALITY_JOURNAL_GRANTS: '' });
  const unboundOperator = await login('operator');
  await denied(unboundOperator);
  assert.ok((await page('/recipes', unboundOperator)).includes('Pobieranie opublikowanych receptur'));
  await stop();

  phase = 'bound anonymous, ungranted, viewer and operator setup';
  await start(env);
  await denied();
  await denied(await login('ungranted'));
  const viewer = await login('viewer');
  const operator = await login('operator');
  const viewerHtml = await page(route, viewer);
  assert.ok(viewerHtml.includes('Dane syntetyczne.') && viewerHtml.includes('Tylko odczyt') && !viewerHtml.includes('Zapisz wpis'));
  assert.ok((await page(route, operator)).includes('Zapisz wpis'));
  const review = await load(viewer);
  assert.equal(review.canWrite, false);
  assert.equal(review.options, null);
  const viewerSave = await action('saveQualityJournalAction', viewer, ack);
  assert.ok(!viewerSave.ok && viewerSave.code === 'denied');
  assert.ok((await page('/recipes', operator)).includes('Pobieranie opublikowanych receptur'));

  phase = 'operator connection fault, acknowledgment and corrective action';
  const before = await load(operator);
  assert.deepEqual(before.view, review.view);
  assert.equal(before.head, 0);
  assert.equal(before.view.current.status, 'unverified');
  assert.equal(before.view.activeFaults[0]?.id, alarmId);
  const acknowledged = await action('saveQualityJournalAction', operator, ack);
  assert.ok(acknowledged.ok);
  assert.equal(acknowledged.receipt.head, 1);
  assert.deepEqual((await load(operator)).view.journalEntries.map(entry => entry.kind), ['acknowledgment']);
  const corrective = { ...ack, kind: 'corrective-action', requestKey: 'smoke-corrective', expectedHead: 1,
    result: 'needs-follow-up', evidenceId: null } as const;
  const outcome = await action('saveQualityJournalAction', operator, corrective);
  assert.ok(outcome.ok);
  assert.equal(outcome.receipt.head, 2);
  const after = await load(operator);
  assert.deepEqual(after.view.current, before.view.current);
  assert.deepEqual(after.view.readings, before.view.readings);
  assert.deepEqual(after.view.activeFaults[0]?.correctiveActionIds, [outcome.receipt.entryId]);
  assert.ok(after.view.journalEntries[1]?.kind === 'corrective-action' && after.view.journalEntries[1].evidenceId === null);
  assert.deepEqual((await load(viewer, 'initial')).view.journalEntries, []);

  phase = 'direct collection REST denials';
  const client = createClient({ url: target });
  try {
    const rows = async () => (await client.execute('SELECT * FROM quality_journal ORDER BY sequence')).rows;
    const records = await rows();
    assert.equal(records.length, 2);
    const api = `/api${route}`;
    const item = `${api}/${records[0].id}`;
    for (const session of [operator, viewer]) {
      for (const [method, path] of [['GET', api], ['GET', item], ['POST', api], ['PATCH', item], ['DELETE', item]]) {
        const response = await http(path, { method, headers: { ...cookie(session), ...json },
          body: ['POST', 'PATCH'].includes(method) ? JSON.stringify({ sequence: 999 }) : undefined });
        assert.equal(response.status, 403, `${method} collection REST denial`);
        assert.ok(!(await response.text()).includes('sim:qlt:'));
      }
    }
    assert.deepEqual(await rows(), records);
  } finally { client.close(); }

  phase = 'new process readback and exact replay';
  const priorPid = server?.pid;
  await stop();
  await start(env);
  assert.notEqual(server?.pid, priorPid);
  const restartedOperator = await login('operator');
  assert.deepEqual(await load(restartedOperator), after);
  assert.deepEqual(await action('saveQualityJournalAction', restartedOperator, corrective), outcome);
  assert.deepEqual(await load(restartedOperator), after);
  await stop();
  console.log('PASS: QLT pre-QLT upgrade, built page/action/REST boundaries, fault and two separate records, restarted readback and exact receipt replay.');

  if (process.env.QUALITY_JOURNAL_BROWSER === '1') {
    phase = 'fresh browser hold';
    const fresh = await seed();
    await start(fresh.env);
    const operator = await login('operator');
    assert.equal((await load(operator)).head, 0);
    assert.ok((await page(route, operator)).includes('Zapisz wpis'));
    const credential = join(fresh.directory, 'browser-credentials.json');
    await writeFile(credential, JSON.stringify({ password, emails: Object.fromEntries(names.map(name => [name, email(name)])) }),
      { mode: 0o600, flag: 'wx' });
    assert.equal((await lstat(credential)).mode & 0o777, 0o600);
    shutdown.signal.throwIfAborted();
    console.log(`BROWSER_READY ${origin}${route} ownerPid=${process.pid} credential=${credential}`);
    await once(shutdown.signal, 'abort');
  }
}

try {
  await main();
} catch (error) {
  const location = error instanceof Error ? error.stack?.split('\n').slice(1).find(line => line.includes('quality-journal-smoke.ts')) : '';
  console.error(`FAIL: QLT smoke — ${phase}; diagnostics withheld.${location ? `\n${location.trim()}` : ''}`);
  process.exitCode = 1;
} finally {
  await stop();
  for (const directory of directories) await rm(directory, { recursive: true, force: true });
  process.off('SIGINT', interrupt);
  process.off('SIGTERM', interrupt);
}
