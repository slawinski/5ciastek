import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadQualityJournalAction, saveQualityJournalAction } from './journal.actions';

const { auth, getPayload } = vi.hoisted(() => ({ auth: vi.fn(), getPayload: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('server-only', () => ({}));
vi.mock('payload', async importOriginal => ({ ...await importOriginal<typeof import('payload')>(), getPayload,
  createLocalReq: async () => ({}) }));
vi.mock('@/payload.config', () => ({ default: {} }));

const command = { kind: 'maintenance', maintenanceKind: 'cleaning', stepId: 'cleaning', expectedHead: 0,
  evidenceId: null, requestKey: 'demo-request' } as const;

describe('QLT server action boundary', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('DATABASE_URI', 'file:///tmp/not-a-qlt-target.db');
    vi.stubEnv('CONFIRM_DATABASE_URI', undefined);
    getPayload.mockResolvedValue({ auth });
  });
  afterEach(() => vi.unstubAllEnvs());

  it('returns no journal or receipt without a confirmed sandbox, before initializing Payload', async () => {
    expect(await loadQualityJournalAction('initial')).toEqual({ ok: false, code: 'denied', message: expect.any(String) });
    expect(await saveQualityJournalAction(command)).toEqual({ ok: false, code: 'denied', message: expect.any(String) });
    expect(getPayload).not.toHaveBeenCalled();
    expect(auth).not.toHaveBeenCalled();
  });

  it('returns an unconfirmed result without a receipt when an allowed operator cannot start a transaction', async () => {
    const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-quality-journal-'));
    try {
      const path = join(directory, 'smoke.db');
      await writeFile(path, '', { flag: 'wx' });
      const url = pathToFileURL(path).href;
      vi.stubEnv('DATABASE_URI', url);
      vi.stubEnv('CONFIRM_DATABASE_URI', url);
      vi.stubEnv('QUALITY_JOURNAL_GRANTS', JSON.stringify({ operator: 1, viewer: 2 }));
      auth.mockResolvedValue({ user: { id: 1, role: 'baker', collection: 'users' } });
      const beginTransaction = vi.fn().mockRejectedValue(new Error('injected transaction contention'));
      getPayload.mockResolvedValue({ auth, db: { clientConfig: { url }, beginTransaction } });
      const result = await saveQualityJournalAction(command);
      expect(beginTransaction).toHaveBeenCalledOnce();
      expect(result).toEqual({ ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu.' });
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
