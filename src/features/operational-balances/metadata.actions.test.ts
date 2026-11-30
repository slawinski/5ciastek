import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ auth: vi.fn(), find: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth, find: mocks.find }) }));
import { loadSalesMetadataAction } from './metadata.actions';
beforeEach(() => { vi.resetAllMocks(); });
it('denies every non-administrator before querying publications', async () => {
  for (const user of [null, { role: 'baker' }, { role: 'editor' }]) {
    mocks.auth.mockResolvedValue({ user });
    expect(await loadSalesMetadataAction()).toMatchObject({ ok: false, category: 'denied' });
  }
  expect(mocks.find).not.toHaveBeenCalled();
});
it('returns only minimal published identities with actor access and sanitizes errors', async () => {
  const user = { id: 1, role: 'administrator', collection: 'users' };
  mocks.auth.mockResolvedValue({ user });
  mocks.find.mockResolvedValue({ docs: [{ id: 2, versionKey: '1:2', snapshot: { name: 'Chleb', secret: 'private recipe' }, author: { email: 'private@example.invalid' } }] });
  expect(await loadSalesMetadataAction()).toEqual({ ok: true, publications: [{ id: 2, versionKey: '1:2', name: 'Chleb' }] });
  expect(mocks.find.mock.calls[0][0]).toMatchObject({ user, overrideAccess: false, depth: 0, collection: 'publications' });
  mocks.find.mockRejectedValue(new Error('database password secret'));
  const failed = await loadSalesMetadataAction();
  expect(failed).toMatchObject({ ok: false, category: 'source' }); expect(JSON.stringify(failed)).not.toContain('password');
});
