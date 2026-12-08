import { chmod, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { loginHref, returnDestination } from '../auth/navigation';
import { loadProductionRecordsAction, saveProductionRecordAction } from './record.actions';
import type { RecorderCommand } from './schema';

const { auth, getPayload, beginTransaction, requestHeaders } = vi.hoisted(() => ({
  auth: vi.fn(), getPayload: vi.fn(), beginTransaction: vi.fn(), requestHeaders: new Headers({ cookie: 'synthetic=session' }),
}));
vi.mock('next/headers', () => ({ headers: async () => requestHeaders }));
vi.mock('server-only', () => ({}));
vi.mock('payload', async importOriginal => ({ ...await importOriginal<typeof import('payload')>(), getPayload,
  createLocalReq: async () => ({}) }));
vi.mock('@/payload.config', () => ({ default: {} }));

const command: RecorderCommand = { kind: 'create_batch', batchId: 'batch-a', requestKey: 'key-a',
  occurredAt: '2026-12-08T08:00:00+01:00', expectedRevision: 0, payload: { publicationId: '1', plannedPieces: 20 } };

async function inSandbox(run: () => Promise<void>) {
  const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-production-records-'));
  try {
    await chmod(directory, 0o700);
    const path = join(directory, 'smoke.db');
    await writeFile(path, '', { flag: 'wx', mode: 0o600 });
    const url = pathToFileURL(path).href;
    vi.stubEnv('DATABASE_URI', url);
    vi.stubEnv('CONFIRM_DATABASE_URI', url);
    vi.stubEnv('PRODUCTION_RECORDS_GRANTS', JSON.stringify([
      { id: 'a', label: 'Zakład A', publicationIds: [1], grants: [{ accountId: 1, role: 'operator' }, { accountId: 2, role: 'viewer' }] },
      { id: 'b', label: 'Zakład B', publicationIds: [], grants: [] },
    ]));
    getPayload.mockResolvedValue({ auth, db: { clientConfig: { url }, beginTransaction } });
    await run();
  } finally { await rm(directory, { recursive: true, force: true }); }
}

afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

it('round-trips only safe recorder login destinations', () => {
  const card = '/production-records/a/batch-a';
  expect(new URL(loginHref(card), 'https://example.test').searchParams.get('returnTo')).toBe(card);
  expect(returnDestination('/production-records?site=a')).toBe('/production-records?site=a');
  for (const unsafe of ['//example.test/production-records/a/batch-a', '/production-records/a/%2e%2e',
    '/production-records/a/%2Fbatch-a', '/production-records/a/batch-a/other']) expect(returnDestination(unsafe)).toBe('/');
});

it('denies a direct viewer write and wrong-site or anonymous reads before a ledger transaction', () => inSandbox(async () => {
  auth.mockResolvedValueOnce({ user: { id: 2, role: 'administrator', collection: 'users' } })
    .mockResolvedValueOnce({ user: { id: 1, role: 'baker', collection: 'users' } }).mockResolvedValueOnce({ user: null });
  expect(await saveProductionRecordAction('a', command)).toEqual({ ok: false, code: 'denied', message: expect.any(String) });
  expect(await loadProductionRecordsAction('b', command.batchId)).toEqual({ ok: false, code: 'denied', message: expect.any(String) });
  expect(await loadProductionRecordsAction('a', command.batchId)).toEqual({ ok: false, code: 'denied', message: expect.any(String) });
  expect(auth).toHaveBeenCalledWith({ headers: requestHeaders, canSetHeaders: false });
  expect(beginTransaction).not.toHaveBeenCalled();
}));

it('never returns an empty success or a receipt when the transaction cannot start', () => inSandbox(async () => {
  auth.mockResolvedValue({ user: { id: 1, role: 'baker', collection: 'users' } });
  beginTransaction.mockRejectedValue(new Error('synthetic private storage detail'));
  expect(await loadProductionRecordsAction('a')).toEqual({ ok: false, code: 'unavailable', message: 'Nie udało się odczytać rejestru.' });
  expect(await saveProductionRecordAction('a', command)).toEqual({ ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu.' });
}));
