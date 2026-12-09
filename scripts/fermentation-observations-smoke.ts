import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { assertAppSignIn } from './assert-app-sign-in';
import { createClient } from '@libsql/client';
import sharp from 'sharp';
import type * as actions from '../src/features/fermentation-observations/observation.actions';
import type { AppendFactInput } from '../src/features/fermentation-observations/schema';

const port = 3192;
const origin = `http://127.0.0.1:${port}`;
const route = '/fermentation-observations';
const marker = 'FER-SMOKE-SOURCED-OVERNIGHT';
const password = randomBytes(24).toString('hex');
const secret = randomBytes(32).toString('hex');
const environment = (target: string): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
  NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target,
  ENABLE_UNFINISHED_FEATURES: 'true',
  PAYLOAD_SECRET: secret, NEXT_TELEMETRY_DISABLED: '1',
});
let server: ChildProcess | undefined;
let directory: string | undefined;
let restoreDirectory: string | undefined;
let stopping = false;
let phase = 'target guard';
const requestStop = () => { stopping = true; };
process.on('SIGINT', requestStop);
process.on('SIGTERM', requestStop);

async function start(target: string) {
  const reservation = createServer();
  await new Promise<void>((resolve, reject) => {
    reservation.once('error', reject);
    reservation.listen(port, '127.0.0.1', resolve);
  });
  await new Promise<void>((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
  // Only this child's readiness permits HTTP. Never probe or attach to a listener.
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
    { env: environment(target), stdio: ['ignore', 'pipe', 'ignore'] });
  server = child;
  let ready = false, output = '';
  child.stdout!.on('data', chunk => {
    if (!ready) { output = (output + chunk).slice(-4096); ready = output.includes('Ready in'); }
  });
  for (let attempt = 0; attempt < 120 && !ready; attempt++) {
    assert.ok(!stopping && child.exitCode === null && child.signalCode === null);
    await delay(250);
  }
  assert.ok(ready && child.exitCode === null && child.signalCode === null);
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
function http(path: string, init?: RequestInit) {
  assert.ok(server && server.exitCode === null && server.signalCode === null);
  return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15_000) });
}

function rest(path: string, session?: string, method = 'GET', data?: object) {
  return http(`/api/${path}`, { method, headers: { ...cookie(session), 'Content-Type': 'application/json' },
    body: data && JSON.stringify(data) });
}

async function json<T>(response: Promise<Response>): Promise<T> {
  const result = await response;
  assert.ok(result.ok);
  return result.json();
}

async function login(name: string) {
  const response = await rest('users/login', undefined, 'POST', { email: `${name}@example.invalid`, password });
  assert.equal(response.status, 200);
  const session = response.headers.getSetCookie().find(value => value.startsWith('payload-token='))?.split(';')[0];
  assert.ok(session);
  const { user } = await response.json() as { user: { id: number } };
  return { session, id: user.id };
}

// The built Flight protocol can refer to an earlier object in the same DTO.
type Flight = string | number | boolean | null | Flight[] | { [key: string]: Flight };
function decode(text: string) {
  const chunks = new Map([...text.matchAll(/^([0-9a-f]+):(.*)$/gm)].map(([, id, value]) => [id, value]));
  const root = JSON.parse(chunks.get('1')!) as Flight;
  function resolve(value: Flight): unknown {
    if (value === '$undefined') return undefined;
    if (typeof value === 'string' && /^\$[0-9a-f]+(?::|$)/.test(value)) {
      const [id, ...keys] = value.slice(1).split(':');
      let next = id === '1' ? root : JSON.parse(chunks.get(id)!) as Flight;
      for (const key of keys) {
        assert.ok(next && typeof next === 'object');
        next = Array.isArray(next) ? next[Number(key)] : next[key];
      }
      return resolve(next);
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, resolve(child)]));
    return value;
  }
  return JSON.parse(JSON.stringify(resolve(root)));
}

type Save = Parameters<typeof actions.saveObservationAction>[0];
type Receipt = Extract<Awaited<ReturnType<typeof actions.saveObservationAction>>, { ok: true }>['receipt'];
const at = (local: string) => ({ local: `${local}:00`, zone: 'Europe/Warsaw', offset: '+01:00' });
const observed = (local: string) => ({ occurredAt: at(local), source: { kind: 'paper', reference: marker } as const });
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

async function main() {
  assert.ok(process.argv.length === 2 && !('DATABASE_URI' in process.env) && !('CONFIRM_DATABASE_URI' in process.env),
    'FER smoke refuses explicit database targets and arguments');
  phase = 'production build manifest';
  assert.ok((await readFile('.next/BUILD_ID', 'utf8')).trim());
  const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
  const actionId = (name: keyof typeof actions) => {
    const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0];
    assert.ok(id); return id;
  };
  const loadId = actionId('loadObservationWorkspaceAction'), saveId = actionId('saveObservationAction');
  phase = 'migration and account seed';
  directory = await mkdtemp(join(tmpdir(), '5ciastek-fer-smoke-'));
  const target = pathToFileURL(join(directory, 'source.db')).href;
  const run = (args: string[], extra?: Partial<NodeJS.ProcessEnv>) => assert.equal(spawnSync(process.execPath, args, {
    env: { ...environment(target), ...extra }, stdio: 'ignore', timeout: 60_000,
  }).status, 0);
  run(['scripts/migrate.mjs']);
  run(['--import', 'tsx', 'src/tests/fixtures/fermentation-observations-smoke.ts'], { FER_SMOKE_PASSWORD: password });
  phase = 'owned source startup';
  await start(target);

  const fly = async (id: string, session: string | undefined, body: string | FormData) => {
    const response = await http(route, { method: 'POST', headers: { ...cookie(session), Origin: origin, 'Next-Action': id,
      ...(typeof body === 'string' ? { 'Content-Type': 'text/plain;charset=UTF-8' } : {}) }, body });
    assert.equal(response.status, 200); return response;
  };
  const load = async (session: string | undefined, input: Parameters<typeof actions.loadObservationWorkspaceAction>[0]): Promise<Awaited<ReturnType<typeof actions.loadObservationWorkspaceAction>>> =>
    decode(await (await fly(loadId, session, JSON.stringify([input]))).text());
  const saveResponse = (session: string | undefined, input: Save, bytes?: Uint8Array<ArrayBuffer>) => {
    if (!bytes) return fly(saveId, session, JSON.stringify([input]));
    const form = new FormData();
    form.set('_1_photo', new File([bytes], 'synthetic.png', { type: 'image/png' }));
    form.set('0', JSON.stringify([input, '$K1']));
    return fly(saveId, session, form);
  };
  const save = async (session: string | undefined, input: Save, bytes?: Uint8Array<ArrayBuffer>): Promise<Awaited<ReturnType<typeof actions.saveObservationAction>>> =>
    decode(await (await saveResponse(session, input, bytes)).text());
  const accepted = async (session: string, input: Save, bytes?: Uint8Array<ArrayBuffer>) => {
    const outcome = await save(session, input, bytes);
    assert.ok(outcome.ok); return outcome.receipt;
  };
  const page = async (path: string, session?: string, mode: 'html' | 'flight' | 'prefetch' = 'html', needsSignIn = false) => {
    const init = { headers: { ...cookie(session), ...(mode === 'html' ? {} : { RSC: '1' }),
      ...(mode === 'prefetch' ? { 'Next-Router-Prefetch': '1' } : {}) } };
    let response = await http(path, init);
    if (mode !== 'html' && response.status === 307) {
      // Next normalizes the Flight cache key. Follow only the same owned route.
      const location = new URL(response.headers.get('location') ?? '', origin);
      assert.ok(location.origin === origin && !location.username && !location.password && !location.hash);
      const request = new URL(path, origin);
      if (location.pathname === request.pathname) {
        const params = new URLSearchParams(location.search);
        assert.ok(params.has('_rsc')); // The key may be empty for a full Flight request.
        params.delete('_rsc');
        assert.equal(params.toString(), request.searchParams.toString());
        await response.body?.cancel();
        response = await http(location.pathname + location.search, init);
      }
    }
    // Prefetch may stop at the shell without evaluating the page guard.
    if (needsSignIn && (mode !== 'prefetch' || response.status === 307)) {
      const body = await response.text();
      assertAppSignIn(response, body, origin, path);
      return body;
    }
    assert.equal(response.status, 200);
    if (path.startsWith(route)) assert.match(response.headers.get('cache-control') ?? '', /private.*no-store/);
    if (mode !== 'html') assert.match(response.headers.get('content-type') ?? '', /text\/x-component/);
    return (await response.text()).replaceAll('<!-- -->', '');
  };
  const sessions = async () => ({ owner: await login('baker'), admin: await login('administrator'),
    editor: await login('editor'), other: await login('other') });
  let actors = await sessions();
  const admin = actors.admin.session;
  type Doc = { doc: { id: number } };
  const flour = await json<Doc>(rest('ingredients', admin, 'POST', { name: 'Mąka żytnia FER', kind: 'flour', flourType: 'żytnia' }));
  const recipe = await json<Doc>(rest('recipes', admin, 'POST', { name: 'Chleb FER v1', audience: 'bakers', yield: 5,
    standalone: true, description: 'Syntetyczny wypiek', process: [{ instruction: 'Wypiek' }],
    ingredients: [{ ingredient: flour.doc.id, mass: '500' }], publishNow: true }));
  const getPublications = () => json<{ docs: { id: number; versionKey: string }[] }>(rest('publications?depth=0', admin));
  const [v1] = (await getPublications()).docs;
  const legacy = async () => {
    const calculator = await page('/');
    const demo = await page('/bake-history', actors.owner.session);
    for (const [html, label] of [[calculator, 'id="temperature"'], [demo, 'Overnight Cold Proof']]) {
      assert.ok(html.includes(label) && !html.includes(marker));
    }
  };
  await legacy();

  phase = 'overnight dossier and multipart upload';
  const create: Save = { command: { kind: 'create', requestKey: randomUUID(), publicationId: v1.id, context: {
    kind: 'context', ...observed('2026-12-07T20:00'), hydration: { value: '80', unit: '%', basis: 'masa mąki', source: observed('2026-12-07T20:00').source },
    inoculum: { value: '20', unit: '%', source: observed('2026-12-07T20:00').source },
  } } };
  const { batchId } = await accepted(actors.owner.session, create);
  const detail = `${route}/${batchId}`;
  const batch = async (session: string, revisionId?: string) => {
    const result = await load(session, { batchId, revisionId });
    assert.ok(result.ok && result.kind === 'batch'); return result;
  };
  let version = 1;
  const append = async (fact: AppendFactInput) => {
    const receipt = await accepted(actors.owner.session, { batchId, command: { kind: 'append', requestKey: randomUUID(), expectedRevision: version, fact } });
    assert.equal(receipt.revision, ++version); return receipt;
  };
  const startTime = '2026-12-07T20:00', endTime = '2026-12-08T06:00';
  const stage = await append({ kind: 'stage', stageKind: 'retard', ...observed(startTime), start: at(startTime) });
  const point = { kind: 'point', stageId: stage.factId, ...observed('2026-12-07T21:00'),
    measurement: { kind: 'temperature', unit: '°C', location: 'dough', value: '24' } } as const;
  const reading = await append(point);
  await append({ ...point, ...observed('2026-12-08T05:30'), measurement: { ...point.measurement, location: 'equipment', value: '4' } });
  await append({ kind: 'gap', stageId: stage.factId, ...observed('2026-12-07T22:00'), until: at('2026-12-08T05:00') });
  await append({ kind: 'starter', event: 'feeding', ...observed('2026-12-07T12:00'), note: 'Syntetyczne dokarmienie' });
  await append({ kind: 'stage-end', stageId: stage.factId, ...observed(endTime) });
  const result = await append({ kind: 'result', stageId: stage.factId, ...observed(endTime), elapsedMinutes: '600',
    volumes: { before: { value: '1', unit: 'L' }, after: { value: '1.8', unit: 'L' } } });
  assert.equal((await batch(actors.owner.session, result.revisionId)).dossier.results[0].assessmentQualification.status, 'missing');
  await append({ kind: 'assessment', resultId: result.factId, ...observed('2026-12-08T06:10'),
    judgment: { kind: 'description', text: 'Syntetyczna ocena miękiszu' } });
  const png = async (color: string) => new Uint8Array(await sharp({ create: { width: 40, height: 24, channels: 3, background: color } }).png().toBuffer());
  const image = await png('#a07042');
  const photoCommand = { batchId, command: { kind: 'append', requestKey: randomUUID(), expectedRevision: version,
    fact: { kind: 'photo', resultId: result.factId, ...observed('2026-12-08T06:12') } } } as const;
  // Model lost acknowledgment: HTTP headers arrived, but the caller discards the receipt body.
  await (await saveResponse(actors.owner.session, photoCommand, image)).body?.cancel();
  const photoHead = (await batch(actors.owner.session)).dossier.head;
  assert.ok(photoHead.kind === 'append' && photoHead.fact.kind === 'photo');
  const photoReceipt: Receipt = { batchId, revisionId: photoHead.revisionId, revision: ++version, factId: photoHead.factId, recordedAt: photoHead.recordedAt };
  assert.equal(photoHead.revision, version);
  const photoId = photoHead.fact.photoId;
  const imagePath = `${detail}/photos/${photoId}`;

  const correction = { batchId, command: { kind: 'correct', requestKey: randomUUID(), expectedRevision: version, factId: reading.factId,
    after: { ...point, measurement: { ...point.measurement, value: '25' } }, reason: 'Powtórny odczyt papierowej notatki' } } as const;
  const corrected = await accepted(actors.owner.session, correction);
  assert.equal(corrected.revision, ++version);
  await json(rest(`recipes/${recipe.doc.id}`, admin, 'PATCH', { name: 'Chleb FER v2', publishNow: true }));
  assert.ok((await getPublications()).docs.some(row => row.versionKey !== v1.versionKey));

  phase = 'pinned and current readback';
  const pinnedPath = `${detail}?revision=${photoReceipt.revisionId}`;
  const original = await batch(actors.owner.session, photoReceipt.revisionId);
  const current = await batch(actors.owner.session);
  assert.ok(original.pinned && !original.canWrite && !current.pinned && current.canWrite);
  assert.equal(original.dossier.head.revision, 10);
  assert.equal(current.dossier.head.revision, 11);
  for (const { dossier } of [original, current]) {
    assert.deepEqual([dossier.publication.id, dossier.publication.versionKey, dossier.publication.name], [v1.id, v1.versionKey, 'Chleb FER v1']);
    assert.deepEqual(dossier.publication.ingredients.map(row => [row.name, row.grams]), [['Mąka żytnia FER', '500.000']]);
    assert.equal(dossier.contextQualification.inoculum.status, 'unqualified');
    assert.equal(dossier.stages[0].elapsedMinutes, 600);
    assert.deepEqual(dossier.timeline.map(row => row.fact.kind), ['starter', 'point', 'gap', 'point']);
    assert.deepEqual(dossier.results[0].volumeDelta, { value: '0.8', unit: 'L', basis: { value: '1', unit: 'L' } });
    assert.equal(dossier.results[0].assessment?.updated.actorId, actors.owner.id);
  }
  const head = current.dossier.head;
  const oldPoint = original.dossier.timeline[1].fact;
  assert.ok(head.kind === 'correct' && head.after.kind === 'point' && oldPoint.kind === 'point');
  assert.equal(oldPoint.measurement.value, '24');
  assert.equal(head.after.measurement.value, '25');
  assert.deepEqual(head.before, oldPoint);
  assert.deepEqual(head.after.occurredAt, { ...at('2026-12-07T21:00'), instant: '2026-12-07T20:00:00.000Z' });
  assert.equal(head.actorId, actors.owner.id);
  assert.equal(head.recordedAt, corrected.recordedAt);
  assert.notEqual(head.recordedAt, head.after.occurredAt.instant);
  assert.equal(head.reason, correction.command.reason);
  const listed = await page(route, actors.owner.session);
  assert.ok(listed.includes(detail));
  const originalHtml = await page(pinnedPath, actors.owner.session);
  for (const label of ['wersja historyczna 10', 'Brak pomiaru:', 'Czas etapu: 600 min', 'Syntetyczna ocena miękiszu', 'alt="Zdjęcie miękiszu z tej partii"', imagePath]) assert.ok(originalHtml.includes(label));
  assert.ok((await page(detail, actors.owner.session)).includes('wersja aktualna 11'));
  assert.ok((await page(pinnedPath, actors.owner.session, 'flight')).includes(marker));
  await page(pinnedPath, actors.owner.session, 'prefetch');
  const fetchImage = async (session: string) => {
    const response = await http(imagePath, { headers: cookie(session) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/jpeg');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    return Buffer.from(await response.arrayBuffer());
  };
  const jpeg = await fetchImage(actors.owner.session);
  const metadata = await sharp(jpeg).metadata();
  assert.deepEqual([metadata.format, metadata.width, metadata.height, metadata.exif], ['jpeg', 40, 24, undefined]);
  const jpegDigest = digest(jpeg);

  async function rows(db: string) {
    const client = createClient({ url: db });
    try {
      const revisions = (await client.execute('SELECT id, request_key FROM fermentation_observations ORDER BY id')).rows;
      const photos = (await client.execute('SELECT id, digest FROM fermentation_photos ORDER BY id')).rows;
      assert.equal(revisions.length, version);
      assert.equal(revisions.filter(row => row.request_key === photoCommand.command.requestKey).length, 1);
      assert.equal(photos.length, 1);
      assert.equal(photos[0].digest, jpegDigest);
      assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
      return { revisions, photos };
    } finally { client.close(); }
  }
  const expectedRows = await rows(target);

  async function denials() {
    const noLeak = (body: string) => { for (const value of [marker, photoId, 'Syntetyczna ocena miękiszu']) assert.ok(!body.includes(value)); };
    const unknown = await load(actors.owner.session, { batchId, revisionId: 'missing-revision' });
    assert.ok(!unknown.ok && unknown.code === 'unavailable');
    const oversight = await batch(actors.admin.session, photoReceipt.revisionId);
    assert.ok(!oversight.canWrite);
    assert.deepEqual(oversight.dossier, original.dossier);
    assert.equal(digest(await fetchImage(actors.admin.session)), jpegDigest);
    for (const session of [undefined, 'payload-token=invalid', actors.editor.session, actors.other.session]) {
      const list = await load(session, {});
      if (session === actors.other.session) assert.ok(list.ok && list.kind === 'list' && list.batches.length === 0);
      else assert.ok(!list.ok && list.code === 'denied');
      for (const revisionId of [undefined, photoReceipt.revisionId]) assert.ok(!(await load(session, { batchId, revisionId })).ok);
      assert.ok(!(await save(session, photoCommand, image)).ok);
      for (const path of [route, detail, pinnedPath]) for (const mode of ['html', 'flight', 'prefetch'] as const) {
        const body = await page(path, session, mode, !session || session === 'payload-token=invalid');
        noLeak(body); assert.ok(!body.includes(`${route}/${batchId}`) || path !== route);
      }
      const photo = await http(imagePath, { headers: cookie(session) });
      assert.equal(photo.status, 404);
      assert.equal(photo.headers.get('cache-control'), 'private, no-store');
      assert.equal((await photo.arrayBuffer()).byteLength, 0);
    }
    assert.ok(!(await save(actors.admin.session, correction)).ok);
    assert.equal((await http(`${route}/wrong-batch/photos/${photoId}`, { headers: cookie(actors.owner.session) })).status, 404);
    for (const [collection, id] of [['fermentation-observations', expectedRows.revisions[0].id], ['fermentation-photos', expectedRows.photos[0].id]] as const) {
      for (const session of [undefined, actors.owner.session, actors.admin.session, actors.editor.session, actors.other.session]) {
        for (const [path, method, data] of [[`${collection}?depth=2`, 'GET'], [`${collection}/${id}`, 'GET'],
          [collection, 'POST', {}], [`${collection}/${id}`, 'PATCH', {}], [`${collection}/${id}`, 'DELETE']] as const) {
          const response = await rest(path, session, method, data);
          assert.ok([403, 404].includes(response.status)); noLeak(await response.text());
        }
      }
    }
  }

  phase = 'denials and retry conflicts';
  await denials();
  const stale = await save(actors.owner.session, { ...correction, command: { ...correction.command, requestKey: randomUUID() } });
  assert.ok(!stale.ok && stale.code === 'stale');
  const changed = await save(actors.owner.session, photoCommand, await png('#604020'));
  assert.ok(!changed.ok && changed.code === 'conflict');
  assert.deepEqual(await rows(target), expectedRows);
  await legacy();
  console.log('PASS: built FER cookie actions, pinned/current pages and prefetch, private JPEG, role/REST denials and retry conflicts');

  phase = 'restart and lost-acknowledgment replay';
  await stop();
  await start(target);
  actors = await sessions();
  assert.deepEqual(await accepted(actors.owner.session, photoCommand, image), photoReceipt);
  assert.deepEqual(await accepted(actors.owner.session, correction), corrected);
  assert.deepEqual(await rows(target), expectedRows);
  console.log('PASS: discarded photo acknowledgment, restarted source, replayed exact receipts with one photo and no extra revision');

  phase = 'independent restore';
  await stop();
  restoreDirectory = await mkdtemp(join(tmpdir(), '5ciastek-fer-restore-'));
  const restoredPath = join(restoreDirectory, 'restored.db');
  const client = createClient({ url: target });
  try { await client.execute({ sql: 'VACUUM INTO ?', args: [restoredPath] }); } finally { client.close(); }
  const restored = pathToFileURL(restoredPath).href;
  await start(restored);
  actors = await sessions();
  assert.deepEqual(await batch(actors.owner.session, photoReceipt.revisionId), original);
  assert.deepEqual(await batch(actors.owner.session), current);
  assert.equal(digest(await fetchImage(actors.owner.session)), jpegDigest);
  await denials();
  assert.deepEqual(await accepted(actors.owner.session, photoCommand, image), photoReceipt);
  assert.deepEqual(await rows(restored), expectedRows);
  console.log('PASS: separate restored SQLite image and fresh HTTP process preserve REC pin, history, actors/clocks, JPEG digest, denials and replay');

  if (process.env.FER_BROWSER === '1') {
    phase = 'browser hold';
    const credential = join(restoreDirectory, 'browser-password');
    await writeFile(credential, password, { mode: 0o600, flag: 'wx' });
    console.log(`BROWSER_READY ${origin}${detail} pinned=${origin}${pinnedPath} ownerPid=${process.pid} credentialFile=${credential}`);
    while (!stopping) {
      assert.ok(server && server.exitCode === null && server.signalCode === null);
      await delay(250);
    }
  }
}

try { await main(); }
catch (error) {
  // Never emit headers, response bodies, action arguments or raw subprocess output.
  const location = error instanceof Error ? error.stack?.split('\n').find(line => /^\s+at .*fermentation-observations-smoke\.ts:\d+/.test(line)) : '';
  const status = error instanceof assert.AssertionError && typeof error.actual === 'number' ? ` (observed ${error.actual})` : '';
  console.error(`FAIL: FER smoke — ${phase}${status}; diagnostics withheld.${location ? `\n${location.trim()}` : ''}`);
  process.exitCode = 1;
} finally {
  await stop();
  if (restoreDirectory) await rm(restoreDirectory, { recursive: true, force: true });
  if (directory) await rm(directory, { recursive: true, force: true });
  process.off('SIGINT', requestStop);
  process.off('SIGTERM', requestStop);
}
