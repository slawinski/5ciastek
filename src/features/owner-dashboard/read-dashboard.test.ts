import { chmod, mkdtemp, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readDashboard } from './read-dashboard';
import { readSyntheticPacket } from './synthetic-sources';

const { auth, getPayload } = vi.hoisted(() => ({ auth: vi.fn(), getPayload: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('payload', () => ({ getPayload }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('./synthetic-sources', { spy: true });

const readPacket = vi.mocked(readSyntheticPacket);
const day = '2026-06-20';
const neutral = { status: 'unknown', message: 'Brak dostępnych danych' };
let directory: string;
let target: string;

beforeEach(async () => {
  vi.resetAllMocks();
  directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-owner-dashboard-'));
  const path = join(directory, 'smoke.db');
  await writeFile(path, ''); // Only exercises the on-disk boundary; Payload is mocked.
  target = pathToFileURL(path).href;
  vi.stubEnv('DATABASE_URI', target);
  vi.stubEnv('CONFIRM_DATABASE_URI', target);
  vi.stubEnv('OWNER_DASHBOARD_GRANTS', JSON.stringify({ full: 21, restricted: 22, other: 23 }));
  getPayload.mockResolvedValue({ auth, db: { clientConfig: { url: target } } });
  auth.mockResolvedValue({ user: null });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

const administrator = (id: number) => ({ user: { id, collection: 'users', role: 'administrator' } });
const signedIn = (name: string) => new Headers({ Cookie: `payload-token=${name}` });

async function viewFor(headers: Headers, query?: Parameters<typeof readDashboard>[1]) {
  const result = await readDashboard(headers, query);
  if (!result.ok) throw new Error(`Expected a view, got ${result.category}`);
  return result.view;
}

it('denies anonymous, invalid-session, baker and unmapped administrators before reading sources', async () => {
  auth.mockResolvedValueOnce({ user: null }).mockResolvedValueOnce({ user: null })
    .mockResolvedValueOnce({ user: { id: 21, collection: 'users', role: 'baker' } }).mockResolvedValueOnce(administrator(24));
  for (const headers of [new Headers(), signedIn('invalid'), signedIn('baker'), signedIn('unmapped')]) {
    expect(await readDashboard(headers)).toEqual({ ok: false, category: 'denied' });
    expect(auth).toHaveBeenLastCalledWith({ headers });
  }
  expect(readPacket).not.toHaveBeenCalled();
});

it('reports a retryable auth failure without disclosing the underlying cause or reading sources', async () => {
  auth.mockRejectedValue(new Error('private-auth-error'));
  expect(await readDashboard(signedIn('failed'))).toEqual({ ok: false, category: 'auth' });
  expect(readPacket).not.toHaveBeenCalled();
});

it.each([
  ['CONFIRM_DATABASE_URI', undefined], ['CONFIRM_DATABASE_URI', 'file:///wrong.db'],
  ['OWNER_DASHBOARD_GRANTS', undefined], ['OWNER_DASHBOARD_GRANTS', 'not-json'],
  ['OWNER_DASHBOARD_GRANTS', '{"full":21,"restricted":21}'],
  ['OWNER_DASHBOARD_GRANTS', '{"full":21,"restricted":22,"scope":"demo-other"}'],
] as const)('rejects invalid %s launch configuration before initialization', async (name, value) => {
  vi.stubEnv(name, value);
  expect(await readDashboard(signedIn('full'))).toEqual({ ok: false, category: 'denied' });
  expect(getPayload).not.toHaveBeenCalled();
  expect(readPacket).not.toHaveBeenCalled();
});

it('only accepts an owned private temporary directory and a regular, non-symlink target', async () => {
  const path = join(directory, 'smoke.db');
  await chmod(directory, 0o755);
  expect(await readDashboard(signedIn('full'))).toEqual({ ok: false, category: 'denied' });
  await chmod(directory, 0o700);
  await rename(path, join(directory, 'alias.db'));
  await symlink(join(directory, 'alias.db'), path);
  expect(await readDashboard(signedIn('full'))).toEqual({ ok: false, category: 'denied' });
  const wrongTarget = pathToFileURL(join(directory, 'alias.db')).href;
  vi.stubEnv('DATABASE_URI', wrongTarget);
  vi.stubEnv('CONFIRM_DATABASE_URI', wrongTarget);
  expect(await readDashboard(signedIn('full'))).toEqual({ ok: false, category: 'denied' });
  expect(getPayload).not.toHaveBeenCalled();
  expect(readPacket).not.toHaveBeenCalled();
});

it('does not ask Payload to authenticate against a different initialized database', async () => {
  getPayload.mockResolvedValue({ auth, db: { clientConfig: { url: 'file:///different.db' } } });
  expect(await readDashboard(signedIn('full'))).toEqual({ ok: false, category: 'denied' });
  expect(auth).not.toHaveBeenCalled();
  expect(readPacket).not.toHaveBeenCalled();
});

it('reads only current grant keys after full and disjoint reads, with no restricted facts in the serialized view', async () => {
  auth.mockResolvedValueOnce(administrator(21)).mockResolvedValueOnce(administrator(23)).mockResolvedValueOnce(administrator(22));
  const full = await viewFor(signedIn('full'));
  expect(full.metrics.ovenPlan).toMatchObject({ status: 'available', value: 75, evidence: { reportId: 'ast-restricted-oven-report' } });
  expect(full.metrics.margin).toMatchObject({ status: 'unknown', context: { asOf: '2026-06-19T23:59:00+02:00' } });
  readPacket.mockClear();
  const other = await viewFor(signedIn('other'));
  expect(other.metrics.salesUnits).toMatchObject({ status: 'available', value: 847, evidence: { reportId: 'ast-other-scope-report' } });
  expect(readPacket.mock.calls).toEqual([[{ scope: 'demo-other', family: 'sales', day }]]);
  readPacket.mockClear();
  const restricted = await viewFor(signedIn('restricted'), { date: day, scope: 'demo-other', source: ['economics', 'ovenPlan'] });
  expect(readPacket.mock.calls).toEqual([
    [{ scope: 'demo-main', family: 'sales', day }], [{ scope: 'demo-main', family: 'stockout', day }],
  ]);
  expect(restricted.metrics.salesUnits).toMatchObject({ status: 'available', value: 100 });
  expect(restricted.metrics.margin).toEqual(neutral);
  expect(restricted.metrics.wasteMoney).toEqual(neutral);
  expect(restricted.metrics.ovenPlan).toEqual(neutral);
  const json = JSON.stringify(restricted);
  for (const marker of ['847', 'Południe', 'ast-other-scope-report', '"value":75', 'ast-restricted', '06:43', '360 minut',
    'Syntetyczny plan pieca OPT', 'evidence-ovenPlan', '2026-06-19', 'Brak kosztów']) expect(json).not.toContain(marker);
});

it('rejects repeated and impossible dates before reading packets; a valid uncovered date reads only its own keys', async () => {
  auth.mockResolvedValue(administrator(22));
  const headers = signedIn('restricted');
  for (const date of [[day, day], '2026-02-29', '2026-06-31', '2026-6-20', '', '2026-06-20T00:00:00Z']) {
    expect(await readDashboard(headers, { date })).toEqual({ ok: false, category: 'invalid-date' });
  }
  expect(readPacket).not.toHaveBeenCalled();
  const empty = await viewFor(headers, { date: '2026-06-22' });
  expect(empty).toMatchObject({ day: '2026-06-22', empty: true, metrics: { stockout: neutral, margin: neutral } });
  expect(readPacket.mock.calls).toEqual([
    [{ scope: 'demo-main', family: 'sales', day: '2026-06-22' }], [{ scope: 'demo-main', family: 'stockout', day: '2026-06-22' }],
  ]);
});

it('rejects wrong-scope packet contents even if the adapter returns them for a permitted key', async () => {
  const wrong = await readSyntheticPacket({ scope: 'demo-other', family: 'sales', day });
  readPacket.mockResolvedValueOnce(wrong);
  auth.mockResolvedValue(administrator(22));
  const view = await viewFor(signedIn('restricted'));
  expect(view.metrics.salesUnits).toEqual(neutral);
  expect(view.metrics.stockout).toMatchObject({ value: 60 });
  expect(JSON.stringify(view)).not.toContain('ast-other-scope-report');
});

it('retains independently granted metrics on a read failure without serializing exception text', async () => {
  auth.mockResolvedValue(administrator(22));
  readPacket.mockRejectedValueOnce(new Error('private-source-error'));
  const view = await viewFor(signedIn('restricted'));
  expect(view.metrics.salesUnits).toEqual({ status: 'unavailable', message: 'Źródło niedostępne' });
  expect(view.metrics.stockout).toMatchObject({ value: 60 });
  expect(JSON.stringify(view)).not.toContain('private-source-error');
});
