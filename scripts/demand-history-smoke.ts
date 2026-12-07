import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { DemandRevision, DemandOriginalBody, DemandCorrectionBody } from '../src/features/demand-history/recommendation.service';

const manifest: { node: Record<string, { exportedName: string }> } = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8'));
function actionId(name: string) {
  const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0];
  assert.ok(id, `Build the current source before running the DEM smoke: missing ${name}.`);
  return id;
}
const authorizeId = actionId('authorizeDemandProcessingAction');
const saveId = actionId('saveDemandBaselineAction');
const correctId = actionId('correctDemandRecommendationAction');

// Reuse the existing disposable-account seeder, which accepts only this temporary target shape.
const directory = await mkdtemp(join(tmpdir(), '5ciastek-production-smoke-'));
const target = `file:${join(directory, 'smoke.db')}`;
const password = randomBytes(32).toString('hex');
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target,
  CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'), SMOKE_PASSWORD: password };
const origin = 'http://127.0.0.1:3192';
const route = '/demand-history';
const markers = ['synthetic-hourly-sales', 'fictional-bakery', 'demo-promotion/schedule-1', 'smoke-raw-feature-not-persisted'];
const assertNoSource = (text: string) => {
  for (const marker of markers) assert.ok(!text.includes(marker), `Bundled or leaked fixture marker: ${marker}`);
};
const dayMs = 86_400_000;
const date = (days: number, now: number) => new Date(now + days * dayMs).toISOString().slice(0, 10);
const now = Date.now();
const targetDate = date(2, now);
const dates = [-19, -12, -5].map(days => date(days, now));
const sku = 'DEM-SMOKE';
const header = { schemaVersion: 'dem-hourly/v1', sourceId: 'smoke-baseline-pos', sourceVersion: 'initial-synthetic', locationId: 'smoke-location', zone: 'UTC' };
const hours = (day: string, total: number, waste = 0) => Array.from({ length: 24 }, (_, hour) => ({
  sku, hourStart: `${day}T${String(hour).padStart(2, '0')}:00:00+00:00`, recordId: `${day}-${hour}`,
  soldPieces: hour === 0 ? total : 0, stockoutMinutes: 0, wastePieces: hour === 0 ? waste : 0,
  features: { promotion: { rawValue: 'smoke-raw-feature-not-persisted', sourceRef: 'synthetic', firstKnownAt: null } },
}));
const baselineSource = JSON.stringify({ ...header, rows: dates.flatMap((day, index) => hours(day, [24, 30, 36][index])) });
const selection = {
  sku, targetDate, startDate: dates[0], endDate: dates[2], locationId: header.locationId, zone: header.zone,
  comparableDates: dates.map(day => ({ date: day, verdict: 'comparable', basis: 'syntetyczne warunki', sourceRef: 'próba DEM' })),
  batches: ['06', '09'].map(hour => ({ pieces: 15, timeType: 'ready', localTime: `${targetDate}T${hour}:00:00+00:00` })),
};
type Result<T> = { ok: true; result: T } | { ok: false; category: string };
let server: ChildProcess | undefined;

function run(args: string[]) {
  assert.equal(spawnSync(process.execPath, args, { env, stdio: 'ignore' }).status, 0, `Isolated subprocess failed: ${args.at(-1)}`);
}

try {
  run(['scripts/migrate.mjs']);
  run(['--import', 'tsx', 'src/tests/fixtures/smoke-users.ts']);
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3192'], { env, stdio: ['ignore', 'pipe', 'ignore'] });
  server = child;
  let output = '';
  const collect = (chunk: Buffer) => { output += chunk; };
  child.stdout.on('data', collect);
  for (let attempt = 0; attempt < 60 && !output.includes('Ready in'); attempt++) {
    assert.equal(child.exitCode, null, 'Owned DEM server exited before readiness.');
    await setTimeout(500);
  }
  assert.ok(output.includes('Ready in'), 'Owned DEM server did not become ready.');
  child.stdout.off('data', collect);
  child.stdout.resume();

  const request = (path: string, init?: RequestInit) => {
    assert.ok(child.exitCode === null && child.signalCode === null, 'Owned DEM server exited.');
    return fetch(`${origin}${path}`, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  };
  const cookie = (token?: string): Record<string, string> => token ? { Cookie: `payload-token=${token}` } : {};
  async function login(role: string) {
    const response = await request('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${role}@example.invalid`, password }) });
    assert.equal(response.status, 200, `Disposable login failed: ${role}`);
    const result: { token: string } = await response.json();
    assert.ok(result.token, `No token for ${role}`);
    return result.token;
  }
  async function action<T>(id: string, body: string | FormData, token?: string) {
    const response = await request(route, { method: 'POST', headers: { ...cookie(token), Origin: origin,
      'Next-Action': id, ...(typeof body === 'string' ? { 'Content-Type': 'text/plain;charset=UTF-8' } : {}) }, body });
    assert.equal(response.status, 200, 'DEM action HTTP');
    const flight = await response.text();
    assertNoSource(flight);
    const chunk = flight.split('\n').find(line => line.startsWith('1:'));
    assert.ok(chunk, 'Missing server action result');
    return JSON.parse(chunk.slice(2)) as T;
  }
  const verdict = (token?: string) => action<{ ok: boolean; category?: string }>(authorizeId, '[]', token);
  const save = (requestKey: string, token?: string) => {
    // Installed Flight encodes a FormData argument as part 1, with its fields prefixed `_1_`.
    const body = new FormData();
    body.set('_1_source', new File([baselineSource], 'synthetic.json', { type: 'application/json' }));
    body.set('_1_command', JSON.stringify({ requestKey, selection }));
    body.set('0', '["$K1"]');
    return action<Result<DemandRevision<DemandOriginalBody>>>(saveId, body, token);
  };
  async function page(token?: string, query = '') {
    const response = await request(`${route}${query}`, { headers: cookie(token) });
    assert.equal(response.status, 200, 'DEM page HTTP');
    const html = await response.text();
    assertNoSource(html);
    return html.replaceAll('<!-- -->', '');
  }
  async function expectSignIn(token?: string, query = '') {
    const path = `${route}${query}`;
    const response = await request(path, { headers: cookie(token) });
    const html = await response.text();
    assertNoSource(html);
    assert.ok(!html.includes('id="demand-file"'));
    const location = response.status === 307 ? response.headers.get('location')
      : /NEXT_REDIRECT;(?:replace|push);([^"\\]+);307;/.exec(html)?.[1];
    assert.ok(location, 'Expected application sign-in redirect');
    assert.equal(new URL(location, origin).href, `${origin}/login?${new URLSearchParams({ returnTo: path })}`);
  }

  const editor = await login('editor');
  for (const token of [undefined, 'invalid-token']) {
    await expectSignIn(token);
    assert.equal((await verdict(token)).category, 'denied');
  }
  for (const token of [editor, await login('baker')]) {
    const html = await page(token);
    assert.ok(html.includes('wymaga konta administratora'));
    assert.ok(!html.includes('Katalog i logowanie') && !html.includes('Zaloguj się'));
    assert.ok(!html.includes('id="demand-file"') && !html.includes('Przygotuj szereg'));
    assert.equal((await verdict(token)).category, 'denied');
  }
  const admin = await login('administrator');
  const html = await page(admin);
  for (const name of ['id="demand-file"', 'Dokładne SKU', 'Data od', 'Data do (włącznie)', 'Strefa czasu', 'Przygotuj szereg']) {
    assert.ok(html.includes(name), `DEM workspace control missing: ${name}`);
  }
  assert.deepEqual(await verdict(admin), { ok: true });

  assert.match(await page(admin, '?historia=1'), /Brak zapisanych rekomendacji/);
  const saveKey = randomUUID();
  assert.deepEqual(await save(saveKey, editor), { ok: false, category: 'denied', message: 'Historia rekomendacji wymaga konta administratora.' });
  const original = await save(saveKey, admin);
  assert.ok(original.ok, `Multipart administrator save must commit: ${JSON.stringify(original)}`);
  const { id, recommendationKey, body } = original.result;
  assert.equal(body.baseline.quantity, 30);
  assert.deepEqual(body.baseline.spread, { kind: 'empirical', min: 24, max: 36, sampleCount: 3 });
  assert.deepEqual(await save(saveKey, admin), original, 'Identical save retry should replay');
  const pin = `?rekomendacja=${recommendationKey}`;
  assert.match(await page(admin, '?historia=1'), /DEM-SMOKE/);
  const originalPage = await page(admin, pin);
  for (const value of ['Zapisany oryginał', 'Propozycja: 30 szt.', 'Niepotwierdzona propozycja', '06:00:00', '09:00:00', 'Dopisz korektę']) {
    assert.ok(originalPage.includes(value), `Original view missing ${value}`);
  }
  assert.ok(!(await page(editor, pin)).includes('Zapisany oryginał'));
  const command = { requestKey: randomUUID(), recommendationKey, originalId: id, expectedHeadId: id, quantity: 34, reason: 'lokalne wydarzenie' };
  const correct = (input: typeof command, token?: string) => action<Result<DemandRevision<DemandCorrectionBody>>>(correctId, JSON.stringify([input]), token);
  const denied = await correct(command, editor);
  assert.ok(!denied.ok && denied.category === 'denied');
  const corrected = await correct(command, admin);
  assert.ok(corrected.ok, 'Administrator correction must commit');
  assert.equal(corrected.result.body.quantity, 34);
  assert.equal(corrected.result.actorId, original.result.actorId);
  assert.ok(Number.isFinite(Date.parse(corrected.result.createdAt)));
  assert.deepEqual(await correct(command, admin), corrected);
  const pinned = `${pin}&korekta=${corrected.result.id}`;
  const pinnedPage = await page(admin, pinned);
  for (const value of ['Propozycja: 30 szt.', 'Wybrana korekta: 34 szt.', 'lokalne wydarzenie', 'Porównanie z późniejszą obserwacją']) {
    assert.ok(pinnedPage.includes(value), `Pinned view missing ${value}`);
  }
  assert.match(await page(admin, `${pin}&korekta=${id}`), /Nie znaleziono rekomendacji lub wersji/);

  // Replay the old session cookie after logout, not just an anonymous request.
  const logout = await request('/api/users/logout', { method: 'POST', headers: cookie(admin) });
  assert.equal(logout.status, 200, 'Disposable logout failed');
  assert.equal((await verdict(admin)).category, 'denied');
  await expectSignIn(admin, pinned);
  const revokedSave = await save(randomUUID(), admin);
  assert.ok(!revokedSave.ok && revokedSave.category === 'denied');
  const revokedCorrection = await correct({ ...command, requestKey: randomUUID(), expectedHeadId: corrected.result.id, quantity: 99 }, admin);
  assert.ok(!revokedCorrection.ok && revokedCorrection.category === 'denied');
  const fresh = await login('administrator');
  assert.match(await page(fresh, pinned), /Aktualna wersja: 2/);

  for (const asset of await readdir('.next/static', { recursive: true })) {
    if (/\.(?:js|json|map)$/.test(asset)) assertNoSource(await readFile(join('.next/static', asset), 'utf8'));
  }
  console.log('PASS: DEM built audit authorization, multipart save and retry, pinned read, correction and retry, role and revoked-session denials; raw fixture is not exposed.');
  if (process.env.DEMAND_BROWSER === '1') {
    const credential = join(directory, 'browser-credential');
    await writeFile(credential, JSON.stringify({ email: 'administrator@example.invalid', password }), { mode: 0o600 });
    await writeFile(join(directory, 'history.json'), baselineSource);
    await writeFile(join(directory, 'observation.json'), JSON.stringify({ ...header, sourceVersion: 'later-synthetic', rows: hours(targetDate, 31, 3) }));
    console.log(`BROWSER_READY ${origin}${route} ownerPid=${process.pid} credential=${credential}`);
    console.log(`Synthetic inputs: SKU=${sku} history=${dates.join(',')} target=${targetDate} pinned=${origin}${route}${pinned}`);
    await new Promise<void>(resolve => { process.once('SIGINT', resolve); process.once('SIGTERM', resolve); });
  }
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const closed = once(server, 'close');
    server.kill('SIGTERM');
    await closed;
  }
  await rm(directory, { recursive: true, force: true });
}
