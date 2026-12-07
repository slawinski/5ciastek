import { APIError } from 'payload';
import { beforeEach, expect, it, vi } from 'vitest';
import { freezeRecipe } from '../recipes/publication';
import { loadObservationWorkspaceAction, saveObservationAction } from './observation.actions';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), fresh: vi.fn(), find: vi.fn(), list: vi.fn(), read: vi.fn(), save: vi.fn(), photo: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async importOriginal => ({ ...await importOriginal<typeof import('payload')>(),
  getPayload: async () => ({ auth: mocks.auth, find: mocks.find }) }));
vi.mock('./access', async importOriginal => ({ ...await importOriginal<typeof import('./access')>(), withObservationRequest: mocks.fresh }));
vi.mock('./service', () => ({ listObservations: mocks.list, readObservation: mocks.read, saveObservation: mocks.save, saveObservationPhoto: mocks.photo }));

const baker = { id: 8, role: 'baker' };
const time = { local: '2026-12-07T08:00:00', zone: 'Europe/Warsaw', offset: '+01:00' };
const source = { kind: 'manual', reference: 'Zeszyt' } as const;
const point = { batchId: 'batch', command: { kind: 'append', requestKey: 'key-1', expectedRevision: 2,
  fact: { kind: 'point', occurredAt: time, source, measurement: { kind: 'pH', value: '4.2' } } } } as const;

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: baker });
  mocks.fresh.mockImplementation((_payload, user, _write, operation) => operation({ user }, user));
});

it.each([null, 'editor', 'administrator'])('denies a write from %s before invoking persistence', async role => {
  mocks.auth.mockResolvedValue({ user: role ? { id: 8, role } : null });
  expect(await saveObservationAction(point)).toMatchObject({ ok: false, code: 'denied' });
  expect(mocks.save).not.toHaveBeenCalled();
});

it('passes raw typed time and the same key to the service on retry, returning only the durable receipt', async () => {
  const receipt = { batchId: 'batch', revisionId: 'rec-3', revision: 3, factId: 'rec-3', recordedAt: '2026-12-07T08:00:00Z' };
  mocks.save.mockRejectedValueOnce(new APIError('hidden cause', 503)).mockResolvedValueOnce(receipt);
  expect(await saveObservationAction(point)).toMatchObject({ ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu.' });
  expect(await saveObservationAction(point)).toEqual({ ok: true, receipt });
  expect(mocks.save.mock.calls.map(([, actor, input]) => [actor, input])).toEqual([[baker, point], [baker, point]]);
});

it('rejects actor substitution and distinguishes stale from a dependent fact conflict', async () => {
  const tampered = { ...point, actorId: 99 };
  expect(await saveObservationAction(tampered)).toMatchObject({ ok: false, code: 'invalid' });
  expect(mocks.save).not.toHaveBeenCalled();
  mocks.save.mockRejectedValueOnce(new APIError('Partia ma nowszą wersję.', 409))
    .mockRejectedValueOnce(new APIError('internal', 409, { factId: 'reading-2' }));
  expect(await saveObservationAction(point)).toMatchObject({ ok: false, code: 'stale' });
  expect(await saveObservationAction(point)).toMatchObject({ ok: false, code: 'conflict', factId: 'reading-2' });
});

it('does not replace a missing or malformed pinned anchor with the current version', async () => {
  mocks.read.mockRejectedValue(new APIError('hidden cause', 404));
  expect(await loadObservationWorkspaceAction({ batchId: 'batch', revisionId: 'unknown' })).toMatchObject({ ok: false, code: 'unavailable' });
  expect(await loadObservationWorkspaceAction({ batchId: 'batch', revisionId: ['first', 'second'] })).toMatchObject({ ok: false, code: 'unavailable' });
  expect(mocks.read).toHaveBeenCalledTimes(1);
  expect(mocks.read.mock.calls[0].slice(1)).toEqual([baker, 'batch', { revisionId: 'unknown', auditPage: 1 }]);
});

it('allows edit controls only for the current authorized baker view', async () => {
  mocks.read.mockResolvedValue({ ownerId: baker.id });
  expect(await loadObservationWorkspaceAction({ batchId: 'batch' })).toMatchObject({ ok: true, canWrite: true, pinned: false });
  expect(await loadObservationWorkspaceAction({ batchId: 'batch', revisionId: 'r1' })).toMatchObject({ ok: true, canWrite: false, pinned: true });
  mocks.auth.mockResolvedValue({ user: { ...baker, role: 'administrator' } });
  expect(await loadObservationWorkspaceAction({ batchId: 'batch' })).toMatchObject({ ok: true, canWrite: false });
  mocks.fresh.mockRejectedValue(new APIError('access changed', 403));
  expect(await loadObservationWorkspaceAction({ batchId: 'batch' })).not.toHaveProperty('dossier');
});

it('returns minimal recipe-publication options from an access-scoped query, only for the baker', async () => {
  mocks.list.mockResolvedValue({ batches: [], nextCursor: null });
  const snapshot = freezeRecipe({ name: 'Chleb', yield: 1, description: 'Próba', process: [{ instruction: 'Próba' }], standalone: true,
    ingredients: [{ ingredient: { id: 1, name: 'Mąka żytnia', kind: 'flour', flourType: 'Żyto' }, mass: '500' }] });
  mocks.find.mockResolvedValue({ docs: [{ id: 2, versionKey: '3:1', snapshot }, { id: 3, versionKey: '3:2', snapshot: null }] });
  expect(await loadObservationWorkspaceAction({})).toMatchObject({ ok: true, kind: 'list', canWrite: true,
    publications: [{ id: 2, versionKey: '3:1', name: 'Chleb' }] });
  expect(mocks.find).toHaveBeenCalledWith(expect.objectContaining({ collection: 'publications', req: { user: baker }, overrideAccess: false }));
  mocks.auth.mockResolvedValue({ user: { id: 1, role: 'administrator' } });
  expect(await loadObservationWorkspaceAction({})).toMatchObject({ ok: true, canWrite: false, publications: [] });
  expect(mocks.find).toHaveBeenCalledTimes(1);
});

it('takes a single multipart file for a typed photo command, not a caller-supplied photo ID', async () => {
  const input = { batchId: 'batch', command: { kind: 'append', expectedRevision: 2, requestKey: 'pic',
    fact: { kind: 'photo', resultId: 'r2', occurredAt: time, source } } } as const;
  const photo = new File(['synthetic'], 'test.jpg', { type: 'image/jpeg' });
  const upload = new FormData(); upload.set('photo', photo);
  const receipt = { batchId: 'batch', revisionId: 'r3', revision: 3 };
  mocks.photo.mockResolvedValue(receipt);
  expect(await saveObservationAction(input, upload)).toEqual({ ok: true, receipt });
  expect(mocks.photo.mock.calls[0].slice(1)).toEqual([baker, { ...input, file: photo }]);
  expect(await saveObservationAction({ ...input, command: { ...input.command, fact: { ...input.command.fact, photoId: 'injected' } } }, upload))
    .toMatchObject({ ok: false, code: 'invalid' });
  expect(mocks.photo).toHaveBeenCalledTimes(1);
});
