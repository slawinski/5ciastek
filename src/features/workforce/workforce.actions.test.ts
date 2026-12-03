import { beforeEach, expect, it, vi } from 'vitest';
import { workforceFixture } from '@/tests/fixtures/workforce';
const mocks = vi.hoisted(() => ({ auth: vi.fn(), save: vi.fn(), publish: vi.fn(), read: vi.fn(), list: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() })); vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth }) }));
vi.mock('./service', () => ({ saveWorkforce: mocks.save, publishWorkforce: mocks.publish, readWorkforce: mocks.read, listWorkforce: mocks.list }));
import { loadWorkforceAction, saveWorkforceAction, publishWorkforceAction } from './workforce.actions';
beforeEach(() => vi.resetAllMocks());
it('denies non-manager requests before any domain operation', async () => {
  for (const user of [null, { role: 'editor' }, { role: 'baker' }]) { mocks.auth.mockResolvedValue({ user }); expect(await loadWorkforceAction(null)).toMatchObject({ ok: false, category: 'denied' }); }
  expect(mocks.list).not.toHaveBeenCalled();
});
it('uses the cookie actor and separates original retry result from current state', async () => {
  const actor = { id: 1, role: 'administrator' }; mocks.auth.mockResolvedValue({ user: actor }); mocks.save.mockResolvedValue({ id: 2 }); mocks.read.mockResolvedValue({ head: { id: 3 } });
  const command = { scheduleKey: 'G', requestKey: 'K', expectedVersion: 0, expectedReceiptId: null, input: workforceFixture() };
  expect(await saveWorkforceAction(command)).toMatchObject({ ok: true, result: { id: 2 }, plan: { head: { id: 3 } } }); expect(mocks.save.mock.calls[0][1]).toBe(actor);
  mocks.publish.mockRejectedValue(new Error('private worker secret'));
  const result = await publishWorkforceAction({ scheduleKey: 'G', requestKey: 'K', expectedVersion: 1, expectedReceiptId: null, revisionId: 2, kind: 'publish', reason: '' });
  expect(result).toMatchObject({ ok: false, category: 'persistence' }); expect(JSON.stringify(result)).not.toContain('secret');
});
