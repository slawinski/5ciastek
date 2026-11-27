import { beforeEach, expect, it, vi } from 'vitest';
import { planItem } from '@/tests/fixtures/production-plans';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), save: vi.fn(), approve: vi.fn(), read: vi.fn(), list: vi.fn(), find: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth, find: mocks.find }) }));
vi.mock('./service', () => ({ savePlan: mocks.save, approvePlan: mocks.approve, readPlan: mocks.read, listPlans: mocks.list }));
import { savePlanAction, approvePlanAction, loadPlanWorkspaceAction } from './plan.actions';
const actor = { id: 7, role: 'administrator', collection: 'users' };
beforeEach(() => { vi.resetAllMocks(); mocks.auth.mockResolvedValue({ user: actor }); mocks.list.mockResolvedValue([]); mocks.find.mockResolvedValue({ docs: [] }); });
it('uses the session actor and rejects actor claims', async () => {
  const command = { planKey: 'p', expectedVersion: 0, requestKey: crypto.randomUUID(), items: [planItem()] };
  mocks.save.mockResolvedValue({ id: 9, version: 1 });
  expect(await savePlanAction(command)).toMatchObject({ ok: true, revision: { id: 9 } });
  expect(mocks.save.mock.calls[0][1]).toBe(actor);
  expect(await savePlanAction({ ...command, actor: { id: 99 } } as typeof command)).toMatchObject({ ok: false, category: 'validation' });
  expect(mocks.save).toHaveBeenCalledTimes(1);
});
it('does not acknowledge before commit, preserves pinned retry and separates current approval', async () => {
  const command = { planKey: 'p', revisionId: 1, expectedApprovalId: null, requestKey: crypto.randomUUID() };
  mocks.approve.mockResolvedValue({ id: 1, revisionId: 1 });
  mocks.read.mockResolvedValue({ current: { id: 2, revisionId: 2 }, revisions: [], approvals: [] });
  expect(await approvePlanAction(command)).toMatchObject({ ok: true, approval: { id: 1 }, plan: { current: { id: 2 } } });
  mocks.approve.mockRejectedValue(new Error('COMMIT password private'));
  const result = await approvePlanAction(command);
  expect(result).toMatchObject({ ok: false, category: 'persistence' }); expect(JSON.stringify(result)).not.toContain('password');
});
it('denies missing sessions and bakers approval and distinguishes failed reads from empty lists', async () => {
  mocks.auth.mockResolvedValue({ user: null });
  expect(await loadPlanWorkspaceAction(null)).toMatchObject({ ok: false, category: 'denied' });
  mocks.auth.mockResolvedValue({ user: { ...actor, role: 'baker' } });
  expect(await approvePlanAction({ planKey: 'p', revisionId: 1, requestKey: crypto.randomUUID(), expectedApprovalId: null })).toMatchObject({ ok: false, category: 'denied' });
  mocks.find.mockRejectedValue(new Error('private source'));
  expect(await loadPlanWorkspaceAction(null)).toMatchObject({ ok: false, category: 'persistence' });
});
