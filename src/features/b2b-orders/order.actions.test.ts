import { beforeEach, expect, it, vi } from 'vitest';
import { b2bFixture } from '@/tests/fixtures/b2b-orders';
const mocks = vi.hoisted(() => ({ auth: vi.fn(), save: vi.fn(), verify: vi.fn(), confirm: vi.fn(), read: vi.fn(), list: vi.fn(), metadata: vi.fn(), headers: vi.fn() }));
vi.mock('next/headers', () => ({ headers: mocks.headers }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth }) }));
vi.mock('./service', async original => ({ ...await original<typeof import('./service')>(), saveOrder: mocks.save, verifyOrder: mocks.verify, confirmOrder: mocks.confirm }));
vi.mock('./read', async original => ({ ...await original<typeof import('./read')>(), readOrder: mocks.read, listOrders: mocks.list, loadOrderMetadata: mocks.metadata }));
import { loadOrderAction, loadOrderMetadataAction, saveOrderAction, verifyOrderAction, confirmOrderAction } from './order.actions';
const save = () => ({ orderKey: 'K', requestKey: 'R', expectedRevisionId: null, expectedVerificationId: null, expectedConfirmationId: null, input: b2bFixture() });
const verify = () => ({ orderKey: 'K', requestKey: 'V', expectedRevisionId: 1, expectedVerificationId: null, expectedConfirmationId: null, revisionId: 1, checks: b2bFixture().checks, note: '' });
const confirm = () => ({ orderKey: 'K', requestKey: 'C', expectedRevisionId: 1, expectedVerificationId: 2, expectedConfirmationId: null, revisionId: 1, verificationId: 2, decision: { intent: 'confirm' as const, reason: 'Jawna decyzja.', acknowledgments: [] } });
beforeEach(() => { vi.resetAllMocks(); mocks.headers.mockResolvedValue(new Headers({ cookie: 'payload-token=actual-session' })); });
it('authenticates every endpoint from request headers and denies all nonadministrator roles before protected work', async () => {
  for (const user of [null, { role: 'editor' }, { role: 'baker' }]) {
    mocks.auth.mockResolvedValue({ user });
    for (const call of [() => loadOrderAction(null), () => loadOrderMetadataAction(), () => saveOrderAction(save()), () => verifyOrderAction(verify()), () => confirmOrderAction(confirm())]) expect(await call()).toMatchObject({ ok: false, category: 'denied' });
  }
  for (const operation of [mocks.save, mocks.verify, mocks.confirm, mocks.read, mocks.list, mocks.metadata]) expect(operation).not.toHaveBeenCalled();
  expect(mocks.auth).toHaveBeenCalledWith({ headers: expect.any(Headers) });
});
it('rejects injected authority/results before the command service', async () => {
  mocks.auth.mockResolvedValue({ user: { id: 1, role: 'administrator' } });
  for (const extra of [{ actor: 1 }, { result: {} }, { context: {} }]) {
    expect(await saveOrderAction({ ...save(), ...extra })).toMatchObject({ category: 'validation' });
    expect(await verifyOrderAction({ ...verify(), ...extra })).toMatchObject({ category: 'validation' });
    expect(await confirmOrderAction({ ...confirm(), ...extra })).toMatchObject({ category: 'validation' });
  }
  expect(mocks.save).not.toHaveBeenCalled(); expect(mocks.verify).not.toHaveBeenCalled(); expect(mocks.confirm).not.toHaveBeenCalled();
});
it('separates original replay fact from current projection, and a committed result followed by read failure is unconfirmed', async () => {
  const user = { id: 1, role: 'administrator' }; mocks.auth.mockResolvedValue({ user });
  mocks.save.mockResolvedValue({ id: 2, orderKey: 'K' }); mocks.read.mockResolvedValue({ head: { id: 3 } });
  expect(await saveOrderAction(save())).toMatchObject({ ok: true, result: { id: 2 }, order: { head: { id: 3 } } });
  expect(mocks.save.mock.calls[0][1]).toBe(user);
  mocks.read.mockRejectedValue(new Error('private projection failure'));
  expect(await saveOrderAction(save())).toMatchObject({ ok: false, category: 'unconfirmed', requestKey: 'R', orderKey: 'K' });
});
it('verify and confirm use saved identities, the cookie actor and original results separately from current projection', async () => {
  const user = { id: 1, role: 'administrator' }; mocks.auth.mockResolvedValue({ user });
  mocks.read.mockResolvedValue({ head: { id: 3 } });
  for (const [action, operation, command] of [[verifyOrderAction, mocks.verify, verify()], [confirmOrderAction, mocks.confirm, confirm()]] as const) {
    operation.mockResolvedValue({ id: 2, orderKey: 'K' });
    expect(await action(command as never)).toMatchObject({ ok: true, result: { id: 2 }, order: { head: { id: 3 } } });
    expect(operation).toHaveBeenLastCalledWith(expect.anything(), user, command);
    mocks.read.mockRejectedValueOnce(new Error('private projection failure'));
    expect(await action(command as never)).toMatchObject({ ok: false, category: 'unconfirmed', requestKey: command.requestKey, orderKey: 'K' });
  }
});
it('order loading is independent of metadata failure and invalid selection is rejected before reads', async () => {
  mocks.auth.mockResolvedValue({ user: { id: 1, role: 'administrator' } });
  mocks.list.mockResolvedValue({ docs: [] }); mocks.read.mockResolvedValue({ head: { id: 1 } });
  expect(await loadOrderAction({ orderKey: 'K', revisionId: 1, verificationId: 2 }, 2)).toMatchObject({ ok: true, order: { head: { id: 1 } } });
  expect(mocks.metadata).not.toHaveBeenCalled();
  mocks.read.mockClear();
  expect(await loadOrderAction({ orderKey: 'K', actor: 1 } as never)).toMatchObject({ category: 'validation' });
  expect(mocks.read).not.toHaveBeenCalled();
});
it('reports missing required intake identity at source controls before the transaction can obscure validation', async () => {
  mocks.auth.mockResolvedValue({ user: { id: 1, role: 'administrator' } });
  const command = save(); command.input.source.namespace = ''; command.input.source.orderReference = '';
  expect(await saveOrderAction(command)).toMatchObject({ ok: false, category: 'validation', issues: [
    { path: ['source', 'namespace'] }, { path: ['source', 'orderReference'] },
  ] });
  expect(mocks.save).not.toHaveBeenCalled();
});
