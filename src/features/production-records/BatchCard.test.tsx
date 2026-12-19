// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import BatchCard from './BatchCard';
import ProductionBoard from './ProductionBoard';
import { prepareRecorderCommand } from './commands';
import { projectRecorder } from './projection';
import type { RecordRead, RecordWrite } from './record.actions';
import type { CommittedGroup, RecorderCommand } from './schema';
import type { Snapshot } from '../recipes/schema';

const { load, save, refresh } = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), refresh: vi.fn() }));
vi.mock('./record.actions', () => ({ loadProductionRecordsAction: load, saveProductionRecordAction: save }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
const site = { id: 'sim-a', label: 'Zakład syntetyczny A' };
const at = (hhmm: string) => `2026-12-08T${hhmm}:00+01:00`;
const snapshot: Snapshot = { name: 'Chleb syntetyczny', yield: 5, description: 'Próba', process: [{ instruction: 'Test' }],
  ingredients: [{ ingredientId: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna', mass: '300' }],
  totalGrams: '300.000', portionGrams: '60.000', unit: 'g' };
const plan: RecorderCommand = { kind: 'create_batch', batchId: 'batch-a', requestKey: 'key-create',
  expectedRevision: 0, occurredAt: at('07:55'), payload: { publicationId: '1', plannedPieces: 20 } };
const board = { date: '2026-12-08', today: '2026-12-08', historical: false, site, canWrite: true, asOf: at('12:15'), batches: [] };

function fixture() {
  const groups: CommittedGroup[] = [];
  const scope = { siteId: site.id };
  function read(canWrite = true, asOf = at('12:15')): RecordRead {
    const projection = projectRecorder(scope, groups, asOf);
    return { ok: true, view: { schemaVersion: 1, site, canWrite, asOf, synthetic: true,
      batches: projection.batches.map(({ history, ...card }) => ({ ...card, history: history.map(
        ({ sequence: _sequence, actorId: _actorId, ...event }) => event) })) } };
  }
  function commit(command: RecorderCommand): RecordWrite {
    const current = projectRecorder(scope, groups, at('12:15'));
    const firstSequence = current.lastSequence + 1;
    const eventIds = Array.from({ length: ['transition_phase', 'start_guided_batch', 'advance_guided'].includes(command.kind) ? 2 : 1 }, (_, index) => `event-${firstSequence + index}`);
    const result = prepareRecorderCommand(command, { ...scope, firstSequence, eventIds, actorId: 'operator',
      commandId: `group-${firstSequence}`, recordedAt: at('12:15'), publication: { id: '1', versionKey: 'recipe:1', snapshot },
      batch: current.batches.find(batch => batch.batchId === command.batchId) ?? null });
    if (result.status !== 'prepared') throw new Error(result.reason);
    groups.push(result.group);
    const { schemaVersion, commandId, siteId, batchId, lastSequence, batchRevision } = result.group;
    return { ok: true, receipt: { schemaVersion, commandId, siteId, batchId, firstSequence, lastSequence, batchRevision,
      eventIds, requestKey: command.requestKey, recordedAt: result.group.events[0].recordedAt } };
  }
  return { read, commit, groups };
}

const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const history = () => within(screen.getByRole('region', { name: 'Potwierdzona historia' }));
const active = () => within(screen.getByRole('region', { name: 'Trwające aktywności' }));
const confirm = async (label: string, time: string) => {
  change('Czas zdarzenia (opcjonalnie)', at(time));
  click(label);
  await screen.findByText('Zapis potwierdzony w historii.');
};
const start = (): Extract<RecorderCommand, { kind: 'start_activity' }> => ({ ...plan, kind: 'start_activity', expectedRevision: 1,
  requestKey: 'key-autoliza', occurredAt: at('08:00'), payload: { activityRunId: 'autoliza', kind: 'phase', name: 'Autoliza', classification: 'passive' } });

afterEach(() => { cleanup(); vi.resetAllMocks(); vi.useRealTimers(); });

it('summarizes completed stages and cold storage using event times, with exact times under details', () => {
  const ledger = fixture();
  ledger.commit({ ...plan, kind: 'start_guided_batch', occurredAt: at('08:00') });
  ledger.commit({ ...plan, kind: 'advance_guided', expectedRevision: 1, requestKey: 'next', occurredAt: at('08:12'), payload: {} });
  ledger.commit({ ...plan, kind: 'retard_batch', expectedRevision: 2, requestKey: 'cold', occurredAt: at('08:30'), payload: {} });
  const view = render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read(false, at('10:45'))} />);
  const durations = () => within(screen.getByRole('region', { name: 'Czas etapów' }));
  expect(screen.getByText('2 godz. 15 min')).toBeTruthy();
  expect(durations().queryByText('Chłodnia')).toBeNull();
  view.unmount();

  ledger.commit({ ...plan, kind: 'resume_guided_batch', expectedRevision: 3, requestKey: 'bake', occurredAt: at('11:00'), payload: {} });
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read(false, at('11:10'))} />);
  expect(durations().getAllByRole('listitem').map(row => row.textContent)).toEqual([
    'Test12 min', 'Dzielenie / ważenie18 min', 'Chłodnia2 godz. 30 min',
  ]);
  expect(screen.getByRole('heading', { name: 'Pieczenie' })).toBeTruthy();
  const details = screen.getByText('Szczegóły').closest('details')!;
  expect(details.open).toBe(false);
  expect(durations().queryByText(/Zapisano:/)).toBeNull();
  details.open = true;
  expect(details.querySelector(`time[datetime="${at('08:30')}"]`)).toBeTruthy();
});

it('starts the exact publication and retains one intent when confirmation is lost', async () => {
  save.mockResolvedValue({ ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu.' });
  const prefill = { publicationId: '1', plannedPieces: 20 };
  const { rerender } = render(<ProductionBoard view={board} prefill={prefill} />);
  expect(screen.getByText('Żadna partia nie jest teraz w toku.')).toBeTruthy();
  click('Utwórz i rozpocznij partię');
  await screen.findByText('Nie potwierdzono zapisu.');
  expect(screen.queryByLabelText('Data tablicy')).toBeNull();
  click('Odśwież potwierdzoną historię');
  expect(refresh).toHaveBeenCalledOnce();
  rerender(<ProductionBoard view={{ ...board, asOf: at('12:16') }} prefill={prefill} />);
  click('Ponów ten sam start');
  expect(save.mock.calls[0][1]).toMatchObject({ kind: 'start_guided_batch', payload: { publicationId: '1', plannedPieces: 20 } });
  expect(save.mock.calls[1][1]).toEqual(save.mock.calls[0][1]);
});

it('puts running batches before closed batches and links to the current stage', () => {
  render(<ProductionBoard view={{ ...board, batches: [
    { batchId: 'finished', status: 'finished', label: snapshot.name, plannedPieces: 20, closedAt: at('09:00'), current: null },
    { batchId: plan.batchId, status: 'active', label: snapshot.name, plannedPieces: 20, closedAt: null,
      current: { name: 'Autoliza', startedAt: at('08:00'), segmentStartedAt: at('08:00') } },
  ] }} />);
  const running = screen.getByRole('region', { name: /Trwające partie/ });
  const archived = screen.getByRole('region', { name: /Zamknięte dzisiaj/ });
  expect(running.compareDocumentPosition(archived) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(running).getByText('Autoliza')).toBeTruthy();
  expect(within(running).getByRole('link', { name: /Wróć do partii/ }).getAttribute('href')).toBe(`/production-records/${site.id}/${plan.batchId}`);
  expect(within(archived).getByRole('link', { name: /Zobacz partię/ })).toBeTruthy();
  expect(screen.queryByRole('form', { name: 'Nowa partia' })).toBeNull();
});

it('prefills the exact publication and count only in a writable list', () => {
  const prefill = { publicationId: '37', plannedPieces: 15 };
  const mounted = render(<ProductionBoard view={board} prefill={prefill} />);
  expect(screen.getByRole('button', { name: 'Utwórz i rozpocznij partię' })).toBeTruthy();
  mounted.unmount();
  render(<ProductionBoard view={{ ...board, canWrite: false }} prefill={prefill} />);
  expect(screen.queryByRole('button', { name: 'Utwórz i rozpocznij partię' })).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it('freezes historical elapsed time, keeps the site in the date form and labels the live card', () => {
  vi.useFakeTimers();
  render(<ProductionBoard prefill={{ publicationId: '1', plannedPieces: 20 }} view={{
    ...board, historical: true, canWrite: false, date: '2026-12-07', asOf: '2026-12-07T22:59:59.999Z',
    batches: [{ batchId: plan.batchId, status: 'active', label: snapshot.name, plannedPieces: 20, closedAt: null,
      current: { name: 'Autoliza', startedAt: '2026-12-07T23:59:30+01:00', segmentStartedAt: '2026-12-07T23:59:30+01:00' } }],
  }} />);
  const input = screen.getByLabelText<HTMLInputElement>('Data tablicy');
  expect(input.value).toBe('2026-12-07');
  expect(input.max).toBe('2026-12-08');
  expect(input.form?.method).toBe('get');
  expect(new FormData(input.form!).get('site')).toBe(site.id);
  expect(screen.getByRole('link', { name: 'Wróć do dzisiaj' }).getAttribute('href')).toBe(`/production-records?site=${site.id}`);
  expect(screen.getByRole('link', { name: /Otwórz bieżącą kartę/ }).getAttribute('href')).toBe(`/production-records/${site.id}/${plan.batchId}`);
  expect(screen.queryByRole('button', { name: 'Utwórz i rozpocznij partię' })).toBeNull();
  expect(screen.queryByRole('link', { name: /Wybierz recepturę/ })).toBeNull();
  expect(screen.getByText('0 min 29 s')).toBeTruthy();
  act(() => vi.advanceTimersByTime(3_000));
  expect(screen.getByText('0 min 29 s')).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});

it('offers only temperature and retained dough as manual measurements', async () => {
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit(start());
  save.mockImplementation((_site, command: RecorderCommand) => ledger.commit(command));
  load.mockImplementation(() => ledger.read());
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read()} />);
  click('Pomiar');
  expect(screen.queryByRole('option', { name: 'Strata ciasta' })).toBeNull();
  expect(screen.queryByRole('option', { name: 'Masa wejściowa' })).toBeNull();
  expect(screen.getByRole('option', { name: 'Temperatura' })).toBeTruthy();
  change('Rodzaj pomiaru', 'retained_dough');
  change('Wartość (g)', '180,125');
  change('Powód (opcjonalnie)', 'Resztki na stole');
  change('Miejsce (opcjonalnie)', 'Stół A');
  change('Powiązana aktywność (opcjonalnie)', 'autoliza');
  await confirm('Zapisz pomiar', '08:05');
  expect(save.mock.calls[0][1]).toMatchObject({ kind: 'record_measurement', payload: {
    kind: 'retained_dough', value: '180.125', reason: 'Resztki na stole', location: 'Stół A', activityRunId: 'autoliza',
  } });
  expect(history().getByText(/Resztki na stole/).textContent).toContain('Autoliza');
  expect(screen.queryByText('Zmierzona strata ciasta')).toBeNull();
});

it('waits for confirmed finish history, then preserves an explicit zero and removes write controls', async () => {
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit(start());
  const previous = ledger.read();
  save.mockImplementation((_site, command: RecorderCommand) => ledger.commit(command));
  load.mockResolvedValueOnce(previous).mockImplementation(() => ledger.read());
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={previous} />);
  click('Rozliczenie');
  expect(screen.queryByLabelText('Sztuki przed wypiekiem')).toBeNull();
  expect(screen.queryByLabelText('Sztuki po wypieku')).toBeNull();
  change('Dobre sztuki', '0');
  change('Czas zdarzenia (opcjonalnie)', at('09:00'));
  click('Rozlicz partię');
  await screen.findByText(/Nie potwierdzono zapisu/);
  expect(active().getByText('Autoliza')).toBeTruthy();
  expect(screen.getByText('Rzeczywisty uzysk').nextElementSibling?.textContent).toBe('Brak danych');
  expect((screen.getByRole('button', { name: 'Rozlicz partię' }) as HTMLButtonElement).disabled
    || screen.getByRole('button', { name: 'Rozlicz partię' }).closest('fieldset')?.disabled).toBe(true);

  click('Odśwież potwierdzoną historię');
  await screen.findByText('Zapis potwierdzony w historii.');
  expect(screen.getByText('Rzeczywisty uzysk').nextElementSibling?.textContent).toBe('0 szt.');
  expect(screen.getByText('Uzysk względem planu').nextElementSibling?.textContent).toMatch(/^0(,00)?%$/);
  expect(history().getByText('Rozliczono partię')).toBeTruthy();
  expect(active().queryByText('Autoliza')).toBeNull();
  expect(screen.queryByRole('form')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Odrzucenie' })).toBeNull();
});

it('handles discard denial without exposing stale history or prefilled write controls', async () => {
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit(start());
  save.mockResolvedValue({ ok: false, code: 'denied', message: 'Brak dostępu do rejestru produkcji.' });
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read()} />);
  click('Odrzucenie');
  change('Powód odrzucenia', 'Partia zanieczyszczona');
  click('Odrzuć partię');
  await screen.findByText('Brak dostępu do rejestru produkcji.');
  expect(save.mock.calls[0][1]).toMatchObject({ kind: 'discard_batch', payload: {
     reason: 'Partia zanieczyszczona',
  } });
  expect(screen.queryByRole('form')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Potwierdzona historia' })).toBeNull();
  expect(load).not.toHaveBeenCalled();
});

it('keeps the previous complete history through a dropped transition response and retries the exact intent', async () => {
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit(start());
  let receipt: RecordWrite;
  save.mockImplementationOnce((_site, command: RecorderCommand) => { receipt = ledger.commit(command); return Promise.reject(new Error('dropped')); })
    .mockImplementationOnce(() => receipt);
  load.mockResolvedValueOnce({ ok: false, code: 'unavailable', message: 'Źródło niedostępne' })
    .mockImplementation(() => ledger.read());
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read()} />);
  change('Polecenie', 'transition_phase');
  change('Trwająca aktywność', 'autoliza');
  change('Nazwa następnego etapu', 'Fermentacja w masie');
  change('Rodzaj czasu', 'passive');
  change('Czas zdarzenia (opcjonalnie)', at('08:45'));
  click('Przejdź do następnego etapu');
  await screen.findByText('Polecenie oczekuje na potwierdzenie:');
  await screen.findByText(/Nie potwierdzono zapisu/);
  expect(history().queryByText('Zakończono: Autoliza')).toBeNull();
  expect(active().getByText('Autoliza')).toBeTruthy();

  click('Ponów to samo polecenie');
  await screen.findByText(/Pokazano ostatni potwierdzony odczyt/);
  expect(save.mock.calls[0]).toEqual(save.mock.calls[1]);
  expect(history().queryByText('Rozpoczęto: Fermentacja w masie')).toBeNull();
  expect(screen.queryByText('Zapis potwierdzony w historii.')).toBeNull();

  click('Odśwież potwierdzoną historię');
  await screen.findByText('Zapis potwierdzony w historii.');
  expect(history().getByText('Zakończono: Autoliza')).toBeTruthy();
  expect(history().getByText('Rozpoczęto: Fermentacja w masie')).toBeTruthy();
  expect(active().queryByText('Autoliza')).toBeNull();
  expect(ledger.groups).toHaveLength(3);
});

it('records nested folding, declared shaping counts and a Wypiek without inferring quantities or occupancy', async () => {
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit({ ...start(), payload: { activityRunId: 'bulk', kind: 'phase', name: 'Fermentacja w masie', classification: 'passive' } });
  save.mockImplementation((_site, command: RecorderCommand) => ledger.commit(command));
  load.mockImplementation(() => ledger.read());
  const mounted = render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read()} />);
  change('Typ aktywności', 'task');
  change('Nazwa aktywności', 'Składanie');
  await confirm('Rozpocznij aktywność', '09:30');
  const folding = ledger.groups[2].events[0];
  if (folding.type !== 'activity_started') throw new Error('Expected folding start');
  change('Polecenie', 'stop_activity');
  change('Trwająca aktywność', folding.activityRunId);
  await confirm('Zakończ aktywność', '09:35');
  expect(active().getByText('Fermentacja w masie')).toBeTruthy();
  expect(screen.getByText('5 osobominut')).toBeTruthy();

  change('Trwająca aktywność', 'bulk');
  await confirm('Zakończ aktywność', '11:30');
  change('Polecenie', 'start_activity');
  change('Nazwa aktywności', 'Formowanie');
  await confirm('Rozpocznij aktywność', '11:40');
  const shaping = ledger.groups[5].events[0];
  if (shaping.type !== 'activity_started') throw new Error('Expected shaping start');
  change('Polecenie', 'change_worker_count');
  change('Trwająca aktywność', shaping.activityRunId);
  change('Zadeklarowana liczba osób', '2');
  await confirm('Zmień liczbę osób', '11:50');
  change('Polecenie', 'stop_activity');
  change('Trwająca aktywność', shaping.activityRunId);
  await confirm('Zakończ aktywność', '12:10');
  change('Polecenie', 'start_activity');
  change('Nazwa aktywności', 'Wypiek');
  change('Rodzaj czasu', 'passive');
  await confirm('Rozpocznij aktywność', '12:11');
  mounted.unmount();

  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read(false)} />);
  expect(screen.getByText(/Tylko odczyt/)).toBeTruthy();
  expect(screen.getByText(/Wersja recipe:1/)).toBeTruthy();
  expect(screen.getByText('20 szt.')).toBeTruthy();
  expect(screen.getByText('55 osobominut')).toBeTruthy();
  expect(history().getByText('Zmieniono liczbę osób: Formowanie → 2')).toBeTruthy();
  expect(active().getByText('Wypiek')).toBeTruthy();
  for (const label of ['Rzeczywisty uzysk', 'Zajęcie urządzeń', 'Transfery']) {
    expect(screen.getByText(label).nextElementSibling?.textContent).toBe('Brak danych');
  }
  expect(screen.queryByRole('form', { name: 'Zapis aktywności' })).toBeNull();
  expect(screen.queryByText('Polecenie oczekuje na potwierdzenie:')).toBeNull();
  expect(save).toHaveBeenCalledTimes(7);
});

it('advances the display-only timer and clears confirmed data when read scope is denied', async () => {
  vi.useFakeTimers();
  const ledger = fixture();
  ledger.commit(plan);
  ledger.commit(start());
  load.mockResolvedValue({ ok: false, code: 'denied', message: 'Brak dostępu do rejestru produkcji.' });
  render(<BatchCard siteId={site.id} batchId={plan.batchId} initial={ledger.read(false, at('08:05'))} />);
  expect(active().getByText('5 min 0 s')).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
  expect(active().getByText('5 min 3 s')).toBeTruthy();
  expect(load).not.toHaveBeenCalled();
  await act(async () => { click('Odśwież potwierdzoną historię'); });
  expect(screen.getByText('Brak dostępu do rejestru produkcji.')).toBeTruthy();
  expect(screen.queryByText('Chleb syntetyczny')).toBeNull();
  expect(screen.queryByText('Potwierdzona historia')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
