// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { freezePlanItem } from '../snapshot';
import { planItem, planPublication } from '@/tests/fixtures/production-plans';
import type { PlanRead } from '../service';
const actions = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), approve: vi.fn() }));
vi.mock('../plan.actions', () => ({ loadPlanWorkspaceAction: actions.load, savePlanAction: actions.save, approvePlanAction: actions.approve }));
import PlanWorkspace from './PlanWorkspace';
const revision = (id: number, quantity: number) => ({ id, planKey: 'p', version: id, creator: 1, author: 1, createdAt: '2026-11-27', body: { schemaVersion: 1 as const, items: [freezePlanItem({ ...planItem(), quantity }, { id: 1, versionKey: 'r:1', snapshot: planPublication })] } });
const first = revision(1, 20);
const approved = { id: 1, planKey: 'p', number: 1, revisionId: 1, approver: 1, createdAt: '2026-11-27' };
const initial: PlanRead = { revisions: [first], approvals: [approved], current: approved };
const loaded = (plan = initial, canApprove = true) => ({ ok: true as const, plan, canApprove, plans: [{ planKey: 'p', version: 1 }], publications: [{ id: 1, versionKey: 'r:1', snapshot: planPublication }] });
beforeEach(() => { vi.resetAllMocks(); actions.load.mockResolvedValue(loaded()); });
afterEach(cleanup);
it.each([false, true])('synchronizes the clean form with a newer approval projection (lost acknowledgement: %s)', async lostAck => {
  const second = revision(2, 30);
  const successor = { ...initial, revisions: [second, first] };
  let complete!: (value: { ok: true; approval: typeof approved; plan: PlanRead }) => void;
  if (lostAck) actions.approve.mockResolvedValueOnce({ ok: false, category: 'persistence', message: 'Nie potwierdzono zatwierdzenia.', fields: [] });
  actions.approve.mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
  actions.save.mockResolvedValue({ ok: false, category: 'persistence', message: 'Nie potwierdzono zapisu.', fields: [] });
  render(<PlanWorkspace planKey="p" />);
  await screen.findByLabelText('Liczba sztuk — pozycja 1');
  // Leave an unconfirmed save command tied to the old clean head.
  fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  await screen.findByText('Nie potwierdzono zapisu.');
  fireEvent.click(screen.getByText('Zatwierdź zapisaną wersję v1'));
  if (lostAck) {
    await screen.findByText('Nie potwierdzono zatwierdzenia.');
    fireEvent.click(screen.getByText('Zatwierdź zapisaną wersję v1'));
    expect(actions.approve.mock.calls[1][0]).toEqual(actions.approve.mock.calls[0][0]);
  }
  expect(screen.getByLabelText('Liczba sztuk — pozycja 1').matches(':disabled')).toBe(true);
  complete({ ok: true, approval: approved, plan: successor });
  await screen.findByText(/Potwierdzono zatwierdzenie/);
  expect((screen.getByLabelText('Liczba sztuk — pozycja 1') as HTMLInputElement).value).toBe('30');
  expect(screen.getByText('Formularz odpowiada zapisanej wersji.')).toBeTruthy();
  expect(screen.getByTestId('current-approval').textContent).toContain('20 szt.');
  fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  await waitFor(() => expect(actions.save).toHaveBeenCalledTimes(2));
  expect(actions.save.mock.calls[1][0]).toMatchObject({ expectedVersion: 2, items: [{ quantity: 30 }] });
  expect(actions.save.mock.calls[1][0].requestKey).not.toBe(actions.save.mock.calls[0][0].requestKey);
});
it('creates two separate plans from the same root route', async () => {
  actions.load.mockResolvedValue({ ...loaded(), plan: null });
  actions.save.mockImplementation(async command => {
    const saved = { ...first, planKey: command.planKey, body: { ...first.body, items: [{ ...first.body.items[0], id: command.items[0].id }] } };
    return { ok: true, revision: saved, plan: { revisions: [saved], approvals: [], current: null } };
  });
  render(<PlanWorkspace />);
  const fillAndSave = async () => {
    await screen.findByLabelText('Liczba sztuk — pozycja 1');
    fireEvent.change(screen.getByLabelText('Publikacja — pozycja 1'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Gotowość lokalna — pozycja 1'), { target: { value: '2026-11-22T06:00:00' } });
    fireEvent.change(screen.getByLabelText('Strefa zakładu (IANA) — pozycja 1'), { target: { value: 'Europe/Warsaw' } });
    fireEvent.change(screen.getByLabelText('Offset / wystąpienie — pozycja 1'), { target: { value: '+01:00' } });
    fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
    await screen.findByText(/Zapisano szkic v1/);
  };
  await fillAndSave();
  fireEvent.click(screen.getByRole('link', { name: 'Nowy plan' }));
  await screen.findByText('Nowy szkic');
  expect((screen.getByLabelText('Publikacja — pozycja 1') as HTMLSelectElement).value).toBe('0');
  await fillAndSave();
  const [firstCommand, secondCommand] = actions.save.mock.calls.map(([command]) => command);
  expect(firstCommand.expectedVersion).toBe(0); expect(secondCommand.expectedVersion).toBe(0);
  expect(secondCommand.planKey).not.toBe(firstCommand.planKey);
  expect(secondCommand.requestKey).not.toBe(firstCommand.requestKey);
  expect(secondCommand.items[0].id).not.toBe(firstCommand.items[0].id);
  expect(actions.load).toHaveBeenCalledTimes(2);
});
it('keeps approved 20 beside successor 30 until explicit saved approval', async () => {
  const second = revision(2, 30); const successor = { ...initial, revisions: [second, first] };
  actions.save.mockResolvedValue({ ok: true, revision: second, plan: successor });
  actions.approve.mockResolvedValue({ ok: true, approval: { ...approved, id: 2, revisionId: 2 }, plan: { ...successor, current: { ...approved, id: 2, revisionId: 2 } } });
  render(<PlanWorkspace planKey="p" />);
  await screen.findByLabelText('Liczba sztuk — pozycja 1');
  fireEvent.change(screen.getByLabelText('Liczba sztuk — pozycja 1'), { target: { value: '30' } });
  expect(screen.getByRole('button', { name: 'Zatwierdź zapisaną wersję v1' }).hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz nową wersję szkicu' }));
  await screen.findByRole('button', { name: 'Zatwierdź zapisaną wersję v2' });
  expect(screen.getByTestId('current-approval').textContent).toContain('20 szt.');
  fireEvent.click(screen.getByRole('button', { name: 'Zatwierdź zapisaną wersję v2' }));
  await waitFor(() => expect(screen.getByTestId('current-approval').textContent).toContain('30 szt.'));
});
it('focuses invalid quantity, retains failed form and reuses command identity', async () => {
  actions.save.mockResolvedValue({ ok: false, category: 'persistence', message: 'Nie potwierdzono zapisu.', fields: [] });
  render(<PlanWorkspace planKey="p" />); await screen.findByLabelText('Liczba sztuk — pozycja 1');
  const quantity = screen.getByLabelText('Liczba sztuk — pozycja 1');
  fireEvent.change(quantity, { target: { value: '0' } }); fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  expect(document.activeElement).toBe(quantity); expect(actions.save).not.toHaveBeenCalled();
  fireEvent.change(quantity, { target: { value: '30' } }); fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  await screen.findByText('Nie potwierdzono zapisu.');
  fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  await waitFor(() => expect(actions.save).toHaveBeenCalledTimes(2));
  expect(actions.save.mock.calls[0][0]).toEqual(actions.save.mock.calls[1][0]);
  expect((quantity as HTMLInputElement).value).toBe('30');
});
it('provides read-only history and no baker approval controls', async () => {
  actions.load.mockResolvedValue(loaded(initial, false));
  const view = render(<PlanWorkspace planKey="p" revisionId={1} />);
  await screen.findByText(/Historia — wersja v1/);
  expect(screen.queryByRole('button', { name: /Zapisz|Zatwierdź/ })).toBeNull();
  view.rerender(<PlanWorkspace planKey="p" />);
  await screen.findByLabelText('Liczba sztuk — pozycja 1');
  expect(screen.queryByRole('button', { name: /Zatwierdź/ })).toBeNull();
});
it('ignores a late plan A load after navigation to B', async () => {
  let resolveA!: (value: ReturnType<typeof loaded>) => void;
  actions.load.mockImplementation((key: string) => key === 'A' ? new Promise(resolve => { resolveA = resolve; }) : Promise.resolve(loaded({ ...initial, revisions: [{ ...first, planKey: 'B' }] })));
  const view = render(<PlanWorkspace planKey="A" />); view.rerender(<PlanWorkspace planKey="B" />);
  await screen.findByLabelText('Liczba sztuk — pozycja 1');
  resolveA(loaded({ ...initial, revisions: [revision(99, 99)] }));
  await waitFor(() => expect((screen.getByLabelText('Liczba sztuk — pozycja 1') as HTMLInputElement).value).toBe('20'));
});
it('retains the current approval after a failed approval and retries the exact command', async () => {
  actions.approve.mockResolvedValue({ ok: false, category: 'persistence', message: 'Nie potwierdzono zatwierdzenia.', fields: [] });
  render(<PlanWorkspace planKey="p" />); await screen.findByLabelText('Liczba sztuk — pozycja 1');
  fireEvent.click(screen.getByRole('button', { name: 'Zatwierdź zapisaną wersję v1' }));
  await screen.findByText('Nie potwierdzono zatwierdzenia.');
  expect(screen.getByTestId('current-approval').textContent).toContain('20 szt.');
  fireEvent.click(screen.getByRole('button', { name: 'Zatwierdź zapisaną wersję v1' }));
  await waitFor(() => expect(actions.approve).toHaveBeenCalledTimes(2));
  expect(actions.approve.mock.calls[1][0]).toEqual(actions.approve.mock.calls[0][0]);
});
it('ignores an in-flight save result after navigating to another plan', async () => {
  let complete!: (value: { ok: true; revision: ReturnType<typeof revision>; plan: PlanRead }) => void;
  actions.save.mockImplementation(() => new Promise(resolve => { complete = resolve; }));
  const view = render(<PlanWorkspace planKey="A" />); await screen.findByLabelText('Liczba sztuk — pozycja 1');
  fireEvent.change(screen.getByLabelText('Liczba sztuk — pozycja 1'), { target: { value: '30' } });
  fireEvent.click(screen.getByText('Zapisz nową wersję szkicu'));
  view.rerender(<PlanWorkspace planKey="B" />); await screen.findByLabelText('Liczba sztuk — pozycja 1');
  complete({ ok: true, revision: revision(2, 30), plan: { ...initial, revisions: [revision(2, 30), first] } });
  await waitFor(() => expect((screen.getByLabelText('Liczba sztuk — pozycja 1') as HTMLInputElement).value).toBe('20'));
  expect(screen.queryByText(/Zapisano szkic v2/)).toBeNull();
});
it('switches weighing units without changing input quantities or invoking a write', async () => {
  render(<PlanWorkspace planKey="p" />); await screen.findByLabelText('Liczba sztuk — pozycja 1');
  fireEvent.change(screen.getByLabelText('Jednostka masy'), { target: { value: 'kg' } });
  expect(screen.getByText('20 szt. · 1,7 kg ciasta')).toBeTruthy();
  expect((screen.getByLabelText('Liczba sztuk — pozycja 1') as HTMLInputElement).value).toBe('20');
  expect(actions.save).not.toHaveBeenCalled(); expect(actions.approve).not.toHaveBeenCalled();
});
