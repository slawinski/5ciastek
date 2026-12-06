import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { once } from 'node:events';
import { PRIVATE_MAP_MARKER, waitForMapReady } from '../src/tests/fixtures/flow-map-smoke';

const origin = 'http://127.0.0.1:3193';
let server: ChildProcess | undefined;
let directory: string | undefined;
let stopping = false;
const stopRequested = () => { stopping = true; };
process.on('SIGTERM', stopRequested); process.on('SIGINT', stopRequested);

async function stopServer() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const closed = once(server, 'close');
  server.kill('SIGTERM');
  const timer = globalThis.setTimeout(() => server?.kill('SIGKILL'), 10000);
  try { await closed; } finally { clearTimeout(timer); }
}

async function main() {
  // Bind, never probe HTTP: an occupied port must receive no requests or writes.
  const reservation = createServer();
  await new Promise<void>((resolve, reject) => {
    reservation.once('error', () => reject(new Error('MAP port 3193 unavailable')));
    reservation.listen(3193, '127.0.0.1', resolve);
  });
  try {
    let buildId: string;
    let buildTime: string;
    try { buildId = (await readFile('.next/BUILD_ID', 'utf8')).trim(); buildTime = (await stat('.next/BUILD_ID')).mtime.toISOString(); }
    catch { throw new Error('MAP requires caller production build; no automatic build'); }
    assert.ok(buildId);
    const git = (args: string[]) => {
      const result = spawnSync('git', args, { encoding: 'utf8' });
      assert.equal(result.status, 0, 'source metadata unavailable'); return result.stdout.trim();
    };
    const diff = git(['diff', 'HEAD', '--', 'src', 'next.config.ts', 'package.json', 'package-lock.json']);
    console.log(JSON.stringify({ kind: 'MAP_SOURCE_OBSERVATION_NOT_FRESHNESS_PROOF', head: git(['rev-parse', 'HEAD']), runtimeDiffSha256: createHash('sha256').update(diff).digest('hex'), runtimeDiffBytes: Buffer.byteLength(diff), untrackedRuntimePaths: git(['ls-files', '--others', '--exclude-standard', 'src']), buildId, buildIdMtime: buildTime, observedAt: new Date().toISOString(), ordering: 'Caller must attest build after runtime changes; this run starts owned server after observing existing build.' }));
    directory = await mkdtemp(join(tmpdir(), '5ciastek-map-smoke-'));
    const target = `file:${join(directory, 'smoke.db')}`;
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', DATABASE_URI: target, CONFIRM_DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex') };
    const run = (args: string[]) => {
      const result = spawnSync(process.execPath, args, { env, encoding: 'utf8' });
      assert.equal(result.status, 0, 'MAP isolated migration/baseline subprocess failed (output withheld)');
      if (args.at(-1) === 'check') console.log('PASS: independent-process protected baseline unchanged');
    };
    run(['scripts/migrate.mjs']);
    run(['--import', 'tsx', 'src/tests/fixtures/flow-map-smoke.ts', 'seed']);
    await new Promise<void>((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
    if (stopping) throw new Error('MAP stopped before owned server startup');
    const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3193'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    server = child;
    await waitForMapReady(child, () => stopping);
    // Drain without retaining potentially sensitive server diagnostics.
    child.stdout!.resume(); child.stderr!.resume();
    const get = async (path: string) => {
      assert.ok(child.exitCode === null && child.signalCode === null, 'MAP owned server exited; do not attach elsewhere');
      return fetch(`${origin}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    };
    const response = await get('/flow-map'); assert.equal(response.status, 200);
    const html = await response.text();
    for (const label of ['SYMULACJA', 'Scenariusz', 'Seed', 'Odtwarzaj', 'Pauza', 'Krok', 'Restart', 'JSON', 'Projekcja v', 'Ostatnie zdarzenie', 'Potwierdzenie lokalnego odczytu']) assert.ok(html.includes(label), `MAP SSR missing ${label}`);
    assert.ok(!html.includes(PRIVATE_MAP_MARKER), 'MAP shell leaked protected baseline');
    assert.match(html, /map-v1/);
    assert.match(html.replaceAll('<!-- -->', ''), /Projekcja v1/);
    const assets = [...new Set([...html.matchAll(/(?:src|href)="([^"?#]+\.(?:js|css))(?:\?[^\"]*)?"/g)].map(match => match[1]).filter(path => path.startsWith('/_next/')))];
    assert.ok(assets.length > 0, 'MAP local assets');
    for (const asset of assets) assert.equal((await get(asset)).status, 200, `MAP asset ${asset}`);
    for (const collection of ['users', 'ingredients', 'recipes', 'publications', 'plan-revisions', 'sales-admission-batches', 'b2b-order-revisions']) {
      const denied = await get(`/api/${collection}?depth=0`);
      const body = await denied.text(); assert.ok(!body.includes(PRIVATE_MAP_MARKER), `MAP anonymous leak: ${collection}`);
      if (denied.status === 200) { const result = JSON.parse(body); assert.deepEqual(result.docs, [], `MAP anonymous visibility: ${collection}`); }
      else assert.ok([401, 403, 404].includes(denied.status), `MAP anonymous status: ${collection}`);
    }
    console.log(`PASS: anonymous MAP SSR/source/version/control shell and ${assets.length} local assets; protected REST denials (HTTP only)`);
    if (process.env.MAP_BROWSER === '1') {
      console.log(`BROWSER_READY ${origin}/flow-map ownerPid=${process.pid} serverPid=${child.pid} baselineReceipt=${join(directory, 'baseline.json')}`);
      while (!stopping) { assert.ok(child.exitCode === null && child.signalCode === null, 'MAP browser server exited'); await setTimeout(250); }
    }
    await stopServer();
    run(['--import', 'tsx', 'src/tests/fixtures/flow-map-smoke.ts', 'check']);
    console.log('PASS: MAP production HTTP/isolation smoke complete; browser actions require a separate host receipt');
  } finally { if (reservation.listening) await new Promise<void>(resolve => reservation.close(() => resolve())); }
}

try { await main(); }
catch (error) { console.error(error instanceof Error ? error.message : 'MAP smoke failed'); process.exitCode = 1; }
finally {
  await stopServer();
  if (directory) await rm(directory, { recursive: true, force: true });
  process.off('SIGTERM', stopRequested); process.off('SIGINT', stopRequested);
}
