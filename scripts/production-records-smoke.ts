import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { chmod, copyFile, lstat, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import type * as actions from '../src/features/production-records/record.actions';
import type { RecorderCommand, StoredEvent } from '../src/features/production-records/schema';
import type { ProductionRecordReceipt } from '../src/features/production-records/service';

const host = '127.0.0.1';
const route = '/production-records';
const north = 'sim-north', south = 'sim-south';
const batch = 'obs-smoke-main', other = 'obs-smoke-independent', foreign = 'obs-smoke-foreign';
const card = `${route}/${north}/${batch}`;
const label = 'Chleb syntetyczny OBS v1';
const v2Label = 'Chleb syntetyczny OBS v2';
const roles = { operator: 'baker', contender: 'baker', viewer: 'administrator', editor: 'editor' } as const;
type Account = keyof typeof roles;
const email = (name: Account) => `obs-${name}@example.invalid`;
const instant = (time: string) => `2026-12-08T${time}:00+01:00`;
const fields = (batchId: string, expectedRevision: number, time: string, requestKey: string) =>
  ({ batchId, expectedRevision, occurredAt: instant(time), requestKey });
const transition: RecorderCommand = { ...fields(batch, 2, '08:45', 'smoke-transition'), kind: 'transition_phase',
  payload: { activityRunId: 'auto', next: { activityRunId: 'bulk', name: 'Fermentacja w masie', classification: 'passive' } } };
const json = { 'Content-Type': 'application/json' };
const cookie = (session?: string): Record<string, string> => session ? { Cookie: session } : {};
const sha = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');
const timeout = () => AbortSignal.any([shutdown.signal, AbortSignal.timeout(20_000)]);
const shutdown = new AbortController();
const directories: string[] = [];
let phase = 'build/target guard';
let server: ChildProcess | undefined;
let origin: string;

type Seed = { operator: number; contender: number; viewer: number; editor: number; recipe: number; publication: number; versionKey: string };

async function worker(mode: 'seed' | 'stage') {
  // Internal process only: require IPC and the exact private OS-temp target before loading Payload.
  assert.ok(process.send && process.connected);
  if (mode === 'stage') process.once('disconnect', () => process.exit(1));
  const { DATABASE_URI, CONFIRM_DATABASE_URI } = process.env;
  assert.ok(DATABASE_URI && DATABASE_URI === CONFIRM_DATABASE_URI);
  const path = fileURLToPath(DATABASE_URI), parent = dirname(path);
  assert.equal(pathToFileURL(path).href, DATABASE_URI);
  assert.equal(dirname(parent), await realpath(tmpdir()));
  assert.match(path.slice(dirname(parent).length), /^\/5ciastek-production-records-[A-Za-z0-9]+\/smoke\.db$/);
  const dir = await lstat(parent), db = await lstat(path);
  assert.ok(dir.isDirectory() && dir.uid === process.getuid?.() && (dir.mode & 0o777) === 0o700);
  assert.ok(db.isFile() && db.uid === dir.uid && db.nlink === 1 && (db.mode & 0o777) === 0o600);
  registerHooks({ resolve: (specifier, context, next) => specifier === 'server-only'
    ? { url: 'data:text/javascript,export{}', shortCircuit: true } : next(specifier, context) });
  const { getPayload } = await import('payload');
  const { default: config } = await import('../src/payload.config');
  const payload = await getPayload({ config });
  if (mode === 'stage') {
    const { saveProductionRecord } = await import('../src/features/production-records/service');
    const hooks = payload.collections['production-record-events'].config.hooks!.afterChange ??= [];
    hooks.push(async ({ req, doc }) => {
      assert.ok(req.transactionID && payload.db.sessions?.[String(req.transactionID)]);
      const { docs } = await payload.find({ req, collection: 'production-record-events', depth: 0, overrideAccess: false,
        where: { group: { equals: typeof doc.group === 'object' ? doc.group.id : doc.group } } });
      assert.deepEqual(docs.map(row => row.sequence), [3]);
      assert.equal(doc.body.type, 'activity_completed');
      process.send!({ stagedSequence: 3 });
      // Do not return to the service. Only the parent can terminate this worker.
      await once(process, 'disconnect');
    });
    const message = once(process, 'message', { signal: AbortSignal.timeout(20_000) });
    process.send('ready');
    const [session] = await message;
    assert.equal(typeof session, 'string');
    await saveProductionRecord(new Headers(cookie(session)), north, transition);
    assert.fail('Crash worker unexpectedly returned from save');
  }
  const password = process.env.OBS_SMOKE_PASSWORD;
  assert.ok(password);
  const user = (name: Account) => payload.create({ collection: 'users', data: { email: email(name), password, role: roles[name] } });
  // Payload bootstraps the first account as administrator.
  const viewer = await user('viewer'), operator = await user('operator'), contender = await user('contender'), editor = await user('editor');
  assert.deepEqual([viewer.role, operator.role, contender.role, editor.role], ['administrator', 'baker', 'baker', 'editor']);
  const flour = await payload.create({ collection: 'ingredients', user: editor, overrideAccess: false,
    data: { name: 'Mąka syntetyczna OBS', kind: 'flour', flourType: 'pszenna' } });
  const recipe = await payload.create({ collection: 'recipes', user: editor, overrideAccess: false,
    data: { name: label, audience: 'bakers', standalone: true, yield: 5, description: 'Syntetyczne',
      process: [{ instruction: 'Test' }], ingredients: [{ ingredient: flour.id, mass: '3000' }], publishNow: true } });
  const { docs: [publication] } = await payload.find({ collection: 'publications', user: editor, overrideAccess: false,
    where: { versionKey: { equals: `${recipe.id}:1` } }, depth: 0 });
  assert.ok(publication);
  await payload.destroy();
  process.send({ operator: operator.id, contender: contender.id, viewer: viewer.id, editor: editor.id,
    recipe: recipe.id, publication: publication.id, versionKey: publication.versionKey } satisfies Seed);
  process.disconnect();
}

async function target() {
  const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-production-records-'));
  directories.push(directory);
  const path = join(directory, 'smoke.db');
  const url = pathToFileURL(path).href;
  return { directory, path, url, env: { DATABASE_URI: url, CONFIRM_DATABASE_URI: url } };
}

async function terminate(child: ChildProcess | undefined, signal: NodeJS.Signals = 'SIGTERM') {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const closed = once(child, 'close');
  child.kill(signal);
  const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
  try { await closed; } finally { clearTimeout(timer); }
}

async function listening(listener: ReturnType<typeof createServer>) {
  const ready = once(listener, 'listening');
  listener.listen(0, host);
  await ready;
  const address = listener.address();
  assert.ok(address && typeof address === 'object');
  return address.port;
}

async function start(env: NodeJS.ProcessEnv) {
  assert.equal(server, undefined);
  const reservation = createServer();
  const port = await listening(reservation);
  await new Promise<void>((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', host, '-p', String(port)],
    { env, stdio: ['ignore', 'pipe', 'ignore'] });
  server = child;
  let output = '', failed = false;
  child.once('error', () => { failed = true; });
  child.stdout.on('data', chunk => { output = (output + chunk).slice(-4096); });
  for (let attempt = 0; attempt < 120; attempt++) {
    assert.ok(!failed && child.exitCode === null && child.signalCode === null, 'Owned server exited');
    if (output.includes('Ready in')) {
      origin = `http://${host}:${port}`;
      return child.pid;
    }
    await delay(250, undefined, { signal: shutdown.signal });
  }
  assert.fail('Owned server did not start');
}

async function stop() {
  await terminate(server);
  server = undefined;
}

function http(path: string, init?: RequestInit) {
  assert.ok(path.startsWith('/') && !path.startsWith('//'));
  assert.ok(server && server.exitCode === null && server.signalCode === null);
  return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: timeout() });
}

type Flight = string | number | boolean | null | Flight[] | { [key: string]: Flight };
function decodeAction(text: string) {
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

async function ledger(url: string) {
  const client = createClient({ url });
  try {
    return {
      groups: (await client.execute('SELECT * FROM production_record_groups ORDER BY site_id, first_sequence')).rows,
      events: (await client.execute('SELECT * FROM production_record_events ORDER BY site_id, sequence')).rows,
    };
  } finally { client.close(); }
}

function childWorker(env: NodeJS.ProcessEnv, mode: 'seed' | 'stage') {
  return spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), mode],
    { env, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
}

async function message(child: ChildProcess) {
  const controller = new AbortController();
  const signal = AbortSignal.any([timeout(), controller.signal]);
  try {
    return await Promise.race([
      once(child, 'message', { signal }).then(([value]) => value as unknown),
      once(child, 'exit', { signal }).then(() => assert.fail('Fixture child exited before checkpoint')),
    ]);
  } finally { controller.abort(); }
}

// Test-only loopback transport: the caller receives no headers or body. The
// server gets the normal action; the parent releases the drop only after DB readback.
async function dropReply(body: string, deliver: (body: string) => Promise<Response>, observe: () => Promise<void>) {
  let finish!: () => void, fail!: (error: unknown) => void;
  const checkpoint = new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; });
  const relay = createServer();
  relay.once('request', (req, downstream) => {
    void (async () => {
      try {
        req.setEncoding('utf8');
        let received = '';
        for await (const chunk of req) {
          received += chunk;
          assert.ok(received.length <= body.length);
        }
        assert.equal(received, body);
        const upstream = await deliver(received);
        assert.equal(upstream.status, 200);
        await upstream.arrayBuffer();
        await observe();
        finish();
      } catch (error) { fail(error); }
      finally { downstream.destroy(); }
    })();
  });
  const port = await listening(relay);
  try {
    await Promise.all([checkpoint, assert.rejects(fetch(`http://${host}:${port}`, { method: 'POST', body, signal: timeout() }),
      error => error instanceof TypeError && (error.cause as { code?: string })?.code === 'UND_ERR_SOCKET')]);
  } finally {
    const closed = once(relay, 'close');
    relay.close();
    relay.closeAllConnections();
    await closed;
  }
}

async function main() {
  assert.ok(process.argv.length === 2 && !['DATABASE_URI', 'CONFIRM_DATABASE_URI', 'VERIFIED_BACKUP_PATH',
    'PRODUCTION_RECORDS_GRANTS', 'OBS_SMOKE_PASSWORD'].some(key => key in process.env), 'External targets, grants and arguments are refused');
  assert.ok((await readFile('.next/BUILD_ID', 'utf8')).trim());
  const manifest: { node: Record<string, { exportedName: string; workers: Record<string, object> }> } =
    JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  function send(name: keyof typeof actions, session: string | undefined, body: string) {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name &&
      Object.keys(entry.workers).some(path => path.endsWith(`${route}/page`)))?.[0];
    assert.ok(id, `Missing built action ${name}`);
    return http(route, { method: 'POST', headers: { ...cookie(session), Origin: origin,
      'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8' }, body });
  }
  async function action<K extends keyof typeof actions>(name: K, session: string | undefined, ...args: Parameters<typeof actions[K]>) {
    const response = await send(name, session, JSON.stringify(args));
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('content-type')?.includes('text/x-component'));
    return decodeAction(await response.text()) as Awaited<ReturnType<typeof actions[K]>>;
  }
  const read = (session: string | undefined, site = north, id?: string) => id === undefined
    ? action('loadProductionRecordsAction', session, site) : action('loadProductionRecordsAction', session, site, id);
  const save = (session: string | undefined, command: RecorderCommand, site = north) => action('saveProductionRecordAction', session, site, command);
  async function receipt(session: string, command: RecorderCommand, site = north) {
    const result = await save(session, command, site);
    assert.ok(result.ok, result.ok ? undefined : result.code);
    return result.receipt;
  }
  async function view(session: string, site = north, id?: string) {
    const result = await read(session, site, id);
    assert.ok(result.ok, result.ok ? undefined : result.code);
    return result.view;
  }
  const failure = (result: { ok: true } | { ok: false; code: string }, code: string) => {
    assert.ok(!result.ok);
    assert.equal(result.code, code);
  };
  const password = randomBytes(32).toString('hex');
  async function login(name: Account) {
    const response = await http('/api/users/login', { method: 'POST', headers: json, body: JSON.stringify({ email: email(name), password }) });
    assert.equal(response.status, 200);
    const session = response.headers.getSetCookie().find(value => value.startsWith('payload-token='))?.split(';')[0];
    assert.ok(session);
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
  async function hidden(path: string, session: string) {
    const html = await page(path, session);
    assert.ok(html.includes('Brak dostępu do rejestru produkcji.') && !html.includes(label));
  }

  phase = 'owned fresh migration and synthetic seed';
  const source = await target();
  const base = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, NODE_ENV: 'production' as const,
    ENABLE_UNFINISHED_FEATURES: 'true',
    NEXT_TELEMETRY_DISABLED: '1', PAYLOAD_SECRET: randomBytes(32).toString('hex') };
  const migration = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...base, ...source.env }, timeout: 60_000 });
  assert.equal(migration.status, 0, 'Fresh migration failed');
  await chmod(source.path, 0o600);
  const seedChild = childWorker({ ...base, ...source.env, OBS_SMOKE_PASSWORD: password }, 'seed');
  let seed: Seed;
  try {
    const [data, [status]] = await Promise.all([message(seedChild), once(seedChild, 'close', { signal: timeout() })]);
    assert.equal(status, 0);
    seed = data as Seed;
  } finally { await terminate(seedChild); }
  const sites = [
    { id: north, label: 'Syntetyczny Północ', publicationIds: [seed.publication], grants: [
      { accountId: seed.operator, role: 'operator' }, { accountId: seed.contender, role: 'operator' },
      { accountId: seed.viewer, role: 'viewer', batchIds: [batch] }, { accountId: seed.editor, role: 'operator' },
    ] },
    { id: south, label: 'Syntetyczny Południe', publicationIds: [seed.publication], grants: [{ accountId: seed.operator, role: 'operator' }] },
  ];
  const settings = { ...base, PRODUCTION_RECORDS_GRANTS: JSON.stringify(sites) };
  const env = { ...settings, ...source.env };

  phase = 'built pages, create and start';
  const originalPid = await start(env);
  const operator = await login('operator');
  const viewer = await login('viewer'), editor = await login('editor');
  const create = (id: string): RecorderCommand => ({ ...fields(id, 0, '08:00', 'smoke-create'), kind: 'create_batch',
    payload: { publicationId: String(seed.publication), plannedPieces: 20 } });
  const begin = (id: string, revision: number, time: string, activityRunId: string, name: string, kind: 'phase' | 'task'): RecorderCommand =>
    ({ ...fields(id, revision, time, `start-${activityRunId}`), kind: 'start_activity',
      payload: { activityRunId, kind, name, classification: kind === 'phase' ? 'passive' : 'active' } });
  const end = (id: string, revision: number, time: string, activityRunId: string, suffix = ''): RecorderCommand =>
    ({ ...fields(id, revision, time, `stop-${activityRunId}${suffix}`), kind: 'stop_activity', payload: { activityRunId } });
  const siteChoice = await page(`${route}?publicationId=${seed.publication}&plannedPieces=20`, operator);
  assert.ok(siteChoice.includes('Wybierz zakład') && siteChoice.includes('Syntetyczny Północ') && siteChoice.includes('Syntetyczny Południe'));
  const viewerLanding = await page(route, viewer);
  assert.ok(viewerLanding.includes('Trwające partie') && !viewerLanding.includes('Syntetyczny Południe'));
  assert.ok((await page(`${route}?site=${north}&publicationId=${seed.publication}&plannedPieces=20`, operator)).includes('Utwórz i rozpocznij partię'));
  assert.equal((await receipt(operator, create(batch))).firstSequence, 1);
  assert.equal((await receipt(operator, begin(batch, 1, '08:00', 'auto', 'Autoliza', 'phase'))).firstSequence, 2);
  const initial = await ledger(source.url);
  const created = JSON.parse(String(initial.events[0].body)) as StoredEvent;
  assert.deepEqual([created.schemaVersion, created.source, created.actorId, created.sequence, created.occurredAt],
    [1, 'manual', String(seed.operator), 1, instant('08:00')]);
  assert.equal(created.eventId, initial.events[0].event_id);
  assert.notEqual(created.recordedAt, created.occurredAt);

  phase = 'pre-commit staged service crash and built unavailability';
  const crash = childWorker(env, 'stage');
  try {
    assert.equal(await message(crash), 'ready');
    const staged = message(crash);
    crash.send(operator);
    assert.deepEqual(await staged, { stagedSequence: 3 });
    assert.deepEqual(await ledger(source.url), initial);
    failure(await read(operator, north, batch), 'unavailable');
    failure(await save(operator, transition), 'unconfirmed');
    const unavailable = await page(card, operator);
    assert.ok(unavailable.includes('Nie udało się odczytać rejestru.') && !unavailable.includes(label));
  } finally { await terminate(crash, 'SIGKILL'); }
  assert.equal(crash.signalCode, 'SIGKILL');
  assert.deepEqual(await ledger(source.url), initial);
  const preRetry = (await view(operator, north, batch)).batches[0];
  assert.equal(preRetry.revision, 2);
  assert.deepEqual(preRetry.history.map(event => event.type), ['batch_created', 'activity_started']);
  console.log('PASS: staged first event (sequence 3), built read unavailable/write unconfirmed, SIGKILL left 2 groups/2 events and batch revision 2.');

  phase = 'lost built action reply after independent commit';
  let original!: ProductionRecordReceipt;
  await dropReply(JSON.stringify([north, transition]), body => send('saveProductionRecordAction', operator, body), async () => {
    const after = await ledger(source.url);
    const group = after.groups.find(row => row.request_key === transition.requestKey);
    assert.ok(group);
    original = JSON.parse(String(group.receipt)) as ProductionRecordReceipt;
    const events = after.events.filter(row => row.group_id === group.id).map(row => JSON.parse(String(row.body)) as StoredEvent);
    assert.deepEqual([after.groups.length, after.events.length], [3, 4]);
    assert.deepEqual([original.firstSequence, original.lastSequence, original.batchRevision], [3, 4, 3]);
    assert.deepEqual(events.map(event => [event.sequence, event.type, event.occurredAt, event.recordedAt]), [
      [3, 'activity_completed', transition.occurredAt, original.recordedAt], [4, 'activity_started', transition.occurredAt, original.recordedAt],
    ]);
    assert.notEqual(original.recordedAt, transition.occurredAt);
    assert.deepEqual(original.eventIds, events.map(event => event.eventId));
  });
  const reconciled = (await view(operator, north, batch)).batches[0];
  assert.equal(reconciled.revision, 3);
  assert.deepEqual(reconciled.history.slice(-2).map(event => event.type), ['activity_completed', 'activity_started']);
  assert.equal(reconciled.activities[0].elapsedMinutes, 45);
  assert.equal(reconciled.labor.closedPersonMinutes, 0);

  phase = 'built activity/count commands, republish and pin';
  await receipt(operator, begin(batch, 3, '08:50', 'fold', 'Składanie', 'task'));
  await receipt(operator, end(batch, 4, '08:55', 'fold'));
  const folded = (await view(operator, north, batch)).batches[0];
  assert.equal(folded.activities.find(item => item.activityRunId === 'bulk')?.status, 'active');
  assert.equal(folded.labor.closedPersonMinutes, 5);
  await receipt(operator, begin(batch, 5, '09:30', 'shape', 'Formowanie', 'task'));
  await receipt(operator, { ...fields(batch, 6, '09:40', 'shape-count'), kind: 'change_worker_count', payload: { activityRunId: 'shape', workerCount: 2 } });
  await receipt(operator, end(batch, 7, '10:00', 'shape'));
  const published = await http(`/api/recipes/${seed.recipe}`, { method: 'PATCH', headers: { ...cookie(editor), ...json },
    body: JSON.stringify({ name: v2Label, yield: 10, publishNow: true }) });
  assert.equal(published.status, 200);
  await published.body?.cancel();
  const publication = await http(`/api/publications?where[versionKey][equals]=${encodeURIComponent(`${seed.recipe}:2`)}`, { headers: cookie(editor) });
  assert.equal(publication.status, 200);
  const { docs: [v2] } = await publication.json();
  assert.ok(v2 && v2.id !== seed.publication);
  const pinned = { publication: { id: String(seed.publication), label, versionKey: seed.versionKey }, plannedPieces: 20, plannedGrams: '12000.000' };
  const reopened = (await view(viewer, north, batch)).batches[0];
  assert.deepEqual(reopened.plan, pinned);
  assert.equal(reopened.activities.find(item => item.activityRunId === 'shape')?.closedPersonMinutes, 50);
  assert.equal(reopened.labor.closedPersonMinutes, 55);
  assert.deepEqual(reopened.observation, { actualYield: null, equipment: null, transfers: null, conditions: null });
  const viewerHtml = await page(card, viewer);
  assert.ok(viewerHtml.includes(label) && !viewerHtml.includes(v2Label) && viewerHtml.includes('Tylko odczyt') &&
    viewerHtml.includes('Brak danych') && !viewerHtml.includes('Zakończ aktywność'));

  phase = 'same-file restart and exact replay at newer batch revision';
  const beforeRestart = await ledger(source.url);
  await stop();
  assert.notEqual(await start(env), originalPid);
  const fresh = await login('operator'), rival = await login('contender');
  assert.equal((await view(fresh, north, batch)).batches[0].revision, 8);
  assert.deepEqual(await receipt(fresh, transition), original);
  failure(await save(fresh, { ...transition, occurredAt: instant('08:46') }), 'conflict');
  assert.deepEqual(await ledger(source.url), beforeRestart);
  console.log(`PASS: lost reply, same-file restart at revision 8, exact revision 3 receipt for positions 3–4 (${sha(JSON.stringify(original)).slice(0, 16)}), changed intent conflicts.`);

  phase = 'authenticated writer races and second-site partition';
  const competing = [end(batch, 8, '10:01', 'bulk', '-operator'), end(batch, 8, '10:01', 'bulk', '-contender')];
  const actors = [fresh, rival];
  const race = await Promise.all(competing.map((command, index) => save(actors[index], command)));
  assert.equal(race.filter(outcome => outcome.ok).length, 1);
  const lost = race.findIndex(outcome => !outcome.ok);
  const loser = race[lost];
  assert.ok(!loser.ok);
  assert.ok(['unconfirmed', 'conflict'].includes(loser.code));
  failure(await save(actors[lost], competing[lost]), 'conflict');
  const terminal = await ledger(source.url);
  assert.deepEqual([terminal.groups.length, terminal.events.length], [9, 10]);
  assert.equal(terminal.groups.filter(row => String(row.request_key).startsWith('stop-bulk-')).length, 1);
  await receipt(rival, create(other));
  const independent = [begin(batch, 9, '10:02', 'oven', 'Wypiek', 'task'), begin(other, 1, '10:02', 'other-work', 'OBRÓBKA', 'task')];
  const paired = await Promise.all(independent.map((command, index) => save(actors[index], command)));
  const committed = await Promise.all(paired.map((outcome, index) => {
    if (outcome.ok) return outcome.receipt;
    assert.equal(outcome.code, 'unconfirmed');
    return receipt(actors[index], independent[index]);
  }));
  assert.deepEqual(committed.map(item => item.batchRevision), [10, 2]);
  assert.deepEqual(committed.map(item => item.firstSequence).sort((a, b) => a - b), [12, 13]);
  const baking = (await view(fresh, north, batch)).batches[0];
  assert.equal(baking.activities.find(item => item.name === 'Wypiek')?.status, 'active');
  assert.deepEqual(baking.observation, { actualYield: null, equipment: null, transfers: null, conditions: null });
  assert.equal((await receipt(fresh, create(foreign), south)).firstSequence, 1);
  const settled = await ledger(source.url);
  assert.deepEqual(settled.events.filter(row => row.site_id === north).map(row => row.sequence), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.deepEqual(settled.events.filter(row => row.site_id === south).map(row => row.sequence), [1]);
  console.log(`PASS: stop race loser=${loser.code} (retry=conflict); independent batches at positions 12–13; north=13 events/south=1 event.`);

  phase = 'built page/action/REST denials and MAP isolation';
  const anonymous = await http(card);
  const anonymousHtml = await anonymous.text();
  const redirect = anonymous.status === 307 ? anonymous.headers.get('location')
    : /NEXT_REDIRECT;(?:replace|push);([^"\\]+);307;/.exec(anonymousHtml)?.[1];
  assert.ok(redirect && !anonymousHtml.includes(label));
  assert.equal(new URL(redirect, origin).href, `${origin}/login?${new URLSearchParams({ returnTo: card })}`);
  for (const session of [undefined, editor]) {
    failure(await read(session, north, batch), 'denied');
    failure(await save(session, transition), 'denied');
  }
  await hidden(card, editor);
  await hidden(`${route}/${south}/${foreign}`, viewer);
  await hidden(`${route}/${north}/${other}`, viewer);
  failure(await save(viewer, transition), 'denied');
  failure(await read(viewer, south, foreign), 'denied');
  failure(await read(viewer, north, other), 'denied');
  failure(await read(viewer, north, `${south}:${foreign}:1`), 'denied');
  failure(await read(fresh, north, foreign), 'denied');
  failure(await save(rival, create(foreign), south), 'denied');
  const list = await view(viewer);
  assert.deepEqual(list.batches.map(item => item.batchId), [batch]);
  assert.equal(list.canWrite, false);
  assert.ok(!JSON.stringify(list).match(/lastCompletePosition|readPoint|actorId|"sequence"/));
  for (const [slug, id] of [['production-record-groups', settled.groups[0].id], ['production-record-events', settled.events[0].id]]) {
    for (const session of [fresh, viewer, editor, undefined]) {
      for (const [method, suffix] of [['GET', ''], ['GET', `/${id}`], ['POST', ''], ['PATCH', `/${id}`], ['DELETE', `/${id}`]]) {
        const denied = await http(`/api/${slug}${suffix}`, { method, headers: { ...cookie(session), ...json },
          body: ['POST', 'PATCH'].includes(method) ? '{}' : undefined });
        assert.equal(denied.status, 403, `${method} ${slug}`);
        assert.ok(!(await denied.text()).includes(label));
      }
    }
  }
  const map = await page('/flow-map');
  assert.ok(map.includes('Mapa procesu') && !map.includes(label) && !map.includes(batch) && !map.includes('production-record-groups'));
  assert.deepEqual(await ledger(source.url), settled);
  await stop();
  await start({ ...env, PRODUCTION_RECORDS_GRANTS: JSON.stringify([{ ...sites[0], grants: sites[0].grants.filter(grant => grant.accountId !== seed.operator) }, sites[1]]) });
  assert.equal((await http('/api/users/me', { headers: cookie(fresh) }).then(response => response.json())).user?.id, seed.operator);
  await hidden(card, fresh);
  failure(await read(fresh, north, batch), 'denied');
  failure(await save(fresh, transition), 'denied');
  assert.deepEqual(await ledger(source.url), settled);
  console.log('PASS: anonymous, wrong-role, viewer-write, wrong-site/batch and revoked-cookie denials; REST and public MAP leave ledger unchanged.');

  phase = 'verified backup and separately confirmed restored built server';
  await stop();
  const backupPath = join(source.directory, 'backup.db');
  const backupUrl = pathToFileURL(backupPath).href;
  const client = createClient({ url: source.url });
  try { await client.execute({ sql: 'VACUUM INTO ?', args: [backupPath] }); } finally { client.close(); }
  await chmod(backupPath, 0o600);
  const backup = createClient({ url: backupUrl });
  try {
    assert.equal((await backup.execute('PRAGMA integrity_check')).rows[0].integrity_check, 'ok');
    assert.deepEqual((await backup.execute('PRAGMA foreign_key_check')).rows, []);
  } finally { backup.close(); }
  assert.deepEqual(await ledger(backupUrl), settled);
  const restored = await target();
  await copyFile(backupPath, restored.path);
  const backupHash = sha(await readFile(backupPath));
  assert.equal(sha(await readFile(restored.path)), backupHash);
  assert.notEqual((await lstat(restored.path)).ino, (await lstat(source.path)).ino);
  assert.deepEqual(await ledger(restored.url), settled);
  await start({ ...settings, ...restored.env });
  const recovered = await login('operator'), recoveredViewer = await login('viewer');
  const restoredCard = (await view(recoveredViewer, north, batch)).batches[0];
  assert.deepEqual(restoredCard.plan, pinned);
  assert.deepEqual(restoredCard.history.slice(2, 4), reconciled.history.slice(2, 4));
  assert.equal(restoredCard.revision, 10);
  assert.deepEqual((await view(recoveredViewer)).batches.map(item => item.batchId), [batch]);
  failure(await read(recoveredViewer, south, foreign), 'denied');
  assert.deepEqual(await receipt(recovered, transition), original);
  assert.deepEqual(await ledger(restored.url), settled);
  assert.deepEqual(await ledger(source.url), settled);
  console.log(`PASS: separate verified backup/restore (${backupHash.slice(0, 16)}), v1 pinned, complete scoped history and replay; ${settled.groups.length} groups/${settled.events.length} events unchanged.`);
}

const mode = process.argv[2];
if (mode === 'seed' || mode === 'stage') {
  try { await worker(mode); } catch { process.exit(1); }
} else {
  const interrupt = () => shutdown.abort();
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', interrupt);
  try { await main(); }
  catch (error) {
    const location = error instanceof Error ? error.stack?.split('\n').slice(1).find(line => line.includes('production-records-smoke.ts')) : '';
    console.error(`FAIL: OBS smoke — ${phase}; diagnostics withheld.${location ? `\n${location.trim()}` : ''}`);
    process.exitCode = 1;
  } finally {
    await stop();
    for (const directory of directories) await rm(directory, { recursive: true, force: true });
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', interrupt);
  }
}
