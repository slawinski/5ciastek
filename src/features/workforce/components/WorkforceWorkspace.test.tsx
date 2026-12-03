// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ save: vi.fn(), publish: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('../workforce.actions', () => ({ saveWorkforceAction: mocks.save, publishWorkforceAction: mocks.publish, loadWorkforceAction: vi.fn() }));
import WorkforceWorkspace from './WorkforceWorkspace';
import { freezeSchedule } from '../snapshot';
import { workforceFixture } from '@/tests/fixtures/workforce';
const version = (count = 1, n = 1) => ({ id: n, scheduleKey: 'G', version: n, actor: 1, createdAt: '2026-12-03T10:00:00.000Z', body: freezeSchedule(workforceFixture(count)) });
const publication = { id: 1, scheduleKey: 'G', sequence: 1, kind: 'publish' as const, revisionId: 1, actor: 1, createdAt: '2026-12-03T10:00:00.000Z', reason: '' };
const plan = (count = 1, n = 1) => ({ head: version(count, n), official: version(), selected: null, current: publication, headPublished: n === 1, history: { page: 1, totalPages: 1, docs: [{ id: 1, version: 1, actor: 1, createdAt: publication.createdAt }] }, receipts: { page: 1, totalPages: 1, docs: [publication] } });
const recent = { page: 1, totalPages: 0, docs: [] };
afterEach(cleanup); beforeEach(() => vi.resetAllMocks());
it('uses typed rows for 1->2->5 and retains official data while editing', async () => {
  mocks.save.mockResolvedValue({ ok: true, result: version(5, 2), plan: plan(5, 2) });
  render(<WorkforceWorkspace initial={{ ok: true, recent, plan: plan() }} scheduleKey="G" />);
  for (let count = 2; count <= 5; count++) { fireEvent.click(screen.getByRole('button', { name: 'Dodaj osobę' })); fireEvent.change(screen.getByLabelText(`Nazwa / alias osoby ${count}`), { target: { value: `Osoba ${count}` } }); fireEvent.change(screen.getByLabelText(`Rola osoby ${count}`), { target: { value: 'piekarz' } }); }
  expect(screen.getByRole('button', { name: 'Opublikuj zapisaną wersję' }).matches(':disabled')).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz następną wersję szkicu' })); await waitFor(() => expect(mocks.save).toHaveBeenCalled()); expect(mocks.save.mock.calls[0][0].input.workers).toHaveLength(5);
  expect(screen.getByText(/Aktualny opublikowany grafik: v1/)).toBeTruthy();
});
it('associates invalid person/time fields and never publishes an unsaved form', () => {
  render(<WorkforceWorkspace initial={{ ok: true, recent, plan: null }} scheduleKey={null} />); fireEvent.click(screen.getByRole('button', { name: 'Zapisz następną wersję szkicu' })); expect(screen.getByRole('alert')).toBeTruthy(); expect(document.activeElement).toBe(screen.getByLabelText('Nazwa grafiku')); expect(mocks.save).not.toHaveBeenCalled();
});
it('pins version-labelled recent links to that version rather than the newest draft', () => {
  render(<WorkforceWorkspace initial={{ ok: true, recent: { page: 1, totalPages: 1, docs: [{ id: 1, scheduleKey: 'G', version: 1, createdAt: publication.createdAt }] }, plan: plan(2, 3) }} scheduleKey="G" />);
  expect(screen.getByRole('link', { name: 'Grafik G v1' }).getAttribute('href')).toBe('/workforce/G?revision=1');
});
it('preserves the pinned revision when paging its read-only history', () => {
  const saved = plan();
  render(<WorkforceWorkspace initial={{ ok: true, recent, plan: { ...saved, selected: saved.head, history: { ...saved.history, totalPages: 2 } } }} scheduleKey="G" pinned />);
  expect(screen.getByRole('link', { name: 'Następna strona historii' }).getAttribute('href')).toBe('/workforce/G?page=2&revision=1');
});
it('keeps older schedules discoverable through bounded recent-version pages', () => {
  for (const page of [1, 2, 3]) {
    render(<WorkforceWorkspace initial={{ ok: true, recent: { page, totalPages: 3, docs: [] }, plan: null }} scheduleKey={null} />);
    const previous = screen.queryByRole('link', { name: 'Poprzednia strona ostatnich wersji' });
    const next = screen.queryByRole('link', { name: 'Następna strona ostatnich wersji' });
    expect(previous?.getAttribute('href') ?? null).toBe(page > 1 ? `/workforce?page=${page - 1}` : null);
    expect(next?.getAttribute('href') ?? null).toBe(page < 3 ? `/workforce?page=${page + 1}` : null);
    cleanup();
  }
});
it('retains ambiguous save identity and synchronizes a returned newer head', async () => {
  mocks.save.mockRejectedValueOnce(new Error('lost')).mockResolvedValue({ ok: true, result: version(1, 2), plan: plan(2, 3) });
  render(<WorkforceWorkspace initial={{ ok: true, recent, plan: plan() }} scheduleKey="G" />); fireEvent.change(screen.getByLabelText('Nazwa grafiku'), { target: { value: 'Nowy szkic' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz następną wersję szkicu' })); await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz następną wersję szkicu' })); await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2)); expect(mocks.save.mock.calls[0][0]).toEqual(mocks.save.mock.calls[1][0]); await waitFor(() => expect(screen.getByLabelText('Nazwa / alias osoby 2')).toBeTruthy());
});
it('keeps pinned history read-only and ignores completion after unmount', async () => {
  const old = plan(); render(<WorkforceWorkspace initial={{ ok: true, recent, plan: { ...old, selected: old.head } }} scheduleKey="G" pinned />); expect(screen.queryByLabelText('Nazwa grafiku')).toBeNull(); cleanup();
  let resolve: (value: object) => void = () => {}; mocks.save.mockImplementation(() => new Promise(done => { resolve = done; }));
  const mounted = render(<WorkforceWorkspace initial={{ ok: true, recent, plan: plan() }} scheduleKey="G" />); fireEvent.click(screen.getByRole('button', { name: 'Zapisz następną wersję szkicu' })); mounted.unmount();
  render(<WorkforceWorkspace initial={{ ok: true, recent, plan: null }} scheduleKey={null} />); await act(async () => { resolve({ ok: true, result: version(5, 2), plan: plan(5, 2) }); }); expect((screen.getByLabelText('Nazwa grafiku') as HTMLInputElement).value).toBe('');
});
