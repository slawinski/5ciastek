// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { projectQualityJournal } from '../projection';
import { QUALITY_DEVICE, QUALITY_PROCEDURE, QUALITY_REVISION, QUALITY_SENSOR, type JournalFact, type QualityFixture, type SensorFact } from '../schema';
import type { QualityJournalCommand, QualityJournalWorkspace } from '../service';
import QualityJournal from './QualityJournal';

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock('../journal.actions', () => ({ loadQualityJournalAction: mocks.load, saveQualityJournalAction: mocks.save }));
// Small synthetic timeline at the action boundary; the full server pack is covered in projection.test.ts.
const at = (time: string) => `2026-12-07T${time}:00+01:00`;
const times = (id: string, time: string) => ({ id: `sim:qlt:fact:${id}`, occurredAt: at(time), recordedAt: at(time) });
const batch = { batchId: 'sim:qlt:batch:P1', productId: 'sim:qlt:product:sku-a', productVersion: 1 };
const procedureRef = { id: QUALITY_PROCEDURE, version: 2 } as const;
const sensor = (id: string, time: string, value: number, batchRef = batch): SensorFact => ({
  ...times(id, time), kind: 'sensor', sourceId: QUALITY_SENSOR, measurementId: `sim:qlt:measurement:${id}`,
  unit: '°C', quality: 'valid', value, batchRef, procedureRef,
});
const fixture: QualityFixture = {
  schemaVersion: 1, synthetic: true, revision: QUALITY_REVISION, deviceId: QUALITY_DEVICE, timeZone: 'Europe/Warsaw',
  procedure: { ...procedureRef, synthetic: true, scopeId: 'sim:qlt:scope:R1', min: 2, max: 6 },
  batches: [{ ...batch, batchLabel: 'P1', productLabel: 'SKU A' }],
  steps: [
    { id: 'initial', at: at('08:00'), facts: [sensor('initial', '08:00', 4)] },
    { id: 'range', at: at('08:03'), facts: [sensor('range', '08:03', 9)] },
    { id: 'acknowledge', at: at('08:05'), facts: [] },
    { id: 'connection', at: at('08:10'), facts: [{ ...times('connection', '08:10'), kind: 'fault-start', sourceId: QUALITY_SENSOR, reason: 'connection-loss' }] },
    { id: 'recovery', at: at('08:20'), facts: [{ ...times('recovery', '08:20'), kind: 'fault-recovery', faultId: 'sim:qlt:fact:connection' }] },
    { id: 'bake', at: at('08:30'), facts: [{ ...times('bake', '08:30'), kind: 'bake', procedureRef, batchRef: batch,
      actorId: 'sim:qlt:actor:bake-observer', sourceId: 'sim:qlt:source:bake-observer', observation: 'example-crust-observation' }] },
    { id: 'unknown-batch', at: at('08:34'), facts: [sensor('unknown', '08:34', 4, { ...batch, batchId: 'sim:qlt:batch:unknown' })] },
    { id: 'cleaning', at: at('09:00'), facts: [] }, { id: 'repair', at: at('10:00'), facts: [] },
    { id: 'corrective-action', at: at('10:30'), facts: [] },
  ],
};
const steps = fixture.steps.map(({ id, at }) => ({ id, at }));
function read(step = 'initial', rows: JournalFact[] = [], canWrite = true) {
  const view = projectQualityJournal(fixture, step, rows);
  const workspace: QualityJournalWorkspace = { view, head: rows.length, steps, canWrite, options: canWrite ? {
    acknowledgmentAlarmIds: view.alarms.filter(alarm => !rows.some(row => row.kind === 'acknowledgment' && row.alarmId === alarm.id)).map(alarm => alarm.id),
    maintenance: [{ kind: 'cleaning', evidenceIds: [] }, { kind: 'repair', evidenceIds: [] }],
    correctiveAction: { alarmIds: view.alarms.map(alarm => alarm.id), results: ['recorded-follow-up', 'needs-follow-up'],
      evidenceIds: step === 'corrective-action' ? ['sim:qlt:evidence:follow-up'] : [] },
  } : null };
  return { ok: true as const, workspace };
}
function saveTo(rows: JournalFact[], { requestKey, expectedHead, ...command }: QualityJournalCommand) {
  expect(expectedHead).toBe(rows.length);
  const sequence = rows.length + 1;
  const entry: JournalFact = { ...command, sequence, schemaVersion: 1, revision: fixture.revision, deviceId: fixture.deviceId,
    id: `sim:qlt:journal:${sequence}`, actorId: 'sim:qlt:actor:operator', recordedAt: '2026-12-07T12:00:00Z',
    occurredAt: steps.find(step => step.id === command.stepId)!.at };
  rows.push(entry);
  return { ok: true, receipt: { requestKey, entryId: entry.id, head: sequence, recordedAt: entry.recordedAt } };
}
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const entries = () => within(screen.getByRole('region', { name: 'Wpisy operatora' }));
async function selectStep(id: string) {
  change('Krok demonstracji', id);
  click('Pokaż krok');
  const status = await screen.findByText('Odczytano krok demonstracji.');
  await waitFor(() => expect(document.activeElement).toBe(status));
}
async function submit() {
  click('Zapisz wpis');
  const status = await screen.findByText('Zapis potwierdzony w dzienniku.');
  await waitFor(() => expect(document.activeElement).toBe(status));
}

beforeEach(() => vi.resetAllMocks());
afterEach(() => { cleanup(); vi.useRealTimers(); window.history.replaceState(null, '', '/'); });

it('reads back four separate entries at their fixture times and filters them when stepping backward', async () => {
  const rows: JournalFact[] = [];
  mocks.load.mockImplementation(step => read(step, rows));
  mocks.save.mockImplementation(command => saveTo(rows, command));
  const initial = read('acknowledge');
  const selectedAlarm = initial.workspace.view.alarms[0].id;
  const mounted = render(<QualityJournal initial={initial} />);

  change('Rodzaj wpisu', 'acknowledgment');
  change('Powiązany alarm', selectedAlarm);
  await submit();
  expect(screen.getByText('Potwierdzono odbiór')).toBeTruthy();
  expect(screen.getByText('Brak powiązanych działań')).toBeTruthy();

  await selectStep('cleaning');
  await submit();
  await selectStep('repair');
  change('Rodzaj konserwacji', 'repair');
  await submit();
  await selectStep('corrective-action');
  change('Rodzaj wpisu', 'corrective-action');
  change('Powiązany alarm', selectedAlarm);
  change('Wynik działania', 'needs-follow-up');
  change('Dowód', 'sim:qlt:evidence:follow-up');
  await submit();

  mounted.unmount();
  const step = new URLSearchParams(location.search).get('step');
  expect(step).toBe('corrective-action');
  render(<QualityJournal initial={read(step!, rows)} />);
  const records = entries().getAllByRole('listitem');
  expect(records.map(record => within(record).getByRole('heading').textContent)).toEqual([
    'Potwierdzenie odbioru alarmu', 'Czyszczenie', 'Naprawa', 'Działanie korygujące',
  ]);
  for (const [index, time] of ['08:05', '09:00', '10:00', '10:30'].entries()) {
    expect(records[index].querySelector('time')?.getAttribute('datetime')).toBe(`2026-12-07T${time}:00+01:00`);
    expect(records[index].textContent).toContain('Operator demonstracyjny');
  }
  expect(records[2].textContent).toContain('Brak dowodu');
  expect(records[3].textContent).toContain('P1 / SKU A');
  expect(records[3].textContent).toContain('Wymaga dalszego działania');
  await selectStep('acknowledge');
  expect(entries().getAllByRole('listitem')).toHaveLength(1);
  expect(rows).toHaveLength(4);
});

it('shows the same qualified evidence to a viewer without any write controls or later observations', async () => {
  mocks.load.mockImplementation(step => read(step, [], false));
  render(<QualityJournal initial={read('initial', [], false)} />);
  expect(screen.getByText('Tylko odczyt')).toBeTruthy();
  expect(screen.queryByLabelText('Rodzaj wpisu')).toBeNull();
  expect(screen.queryByText('Przykładowa obserwacja skórki')).toBeNull();
  const current = within(screen.getByRole('region', { name: 'Odczyt w wybranym kroku' }));
  expect(current.getByText('4 °C')).toBeTruthy();
  expect(current.getByText(/Procedura syntetyczna: P v2/)).toBeTruthy();
  await selectStep('connection');
  expect(current.queryByText('4 °C')).toBeNull();
  expect(current.getByText(/Aktywna usterka źródła/)).toBeTruthy();
  expect(screen.getAllByText('Odczyt historyczny').length).toBeGreaterThan(0);
  expect(screen.getByRole('heading', { name: 'Utrata połączenia' })).toBeTruthy();
  await selectStep('unknown-batch');
  expect(current.getByText('Brak identyfikowalności')).toBeTruthy();
  expect(screen.getByText('Przykładowa obserwacja skórki')).toBeTruthy();
  expect(mocks.save).not.toHaveBeenCalled();
});

it('keeps a timed-out draft and retries its exact envelope without success until guarded readback', async () => {
  vi.useFakeTimers();
  const rows: JournalFact[] = [];
  mocks.save.mockImplementationOnce(() => new Promise(() => {})).mockImplementationOnce(command => saveTo(rows, command));
  let finishRead: (result: ReturnType<typeof read>) => void = () => {};
  mocks.load.mockImplementation(() => new Promise(resolve => { finishRead = resolve; }));
  render(<QualityJournal initial={read('repair')} />);
  change('Rodzaj konserwacji', 'repair');
  click('Zapisz wpis');
  click('Zapisz wpis');
  expect(mocks.save).toHaveBeenCalledTimes(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  const status = screen.getByText(/Nie potwierdzono zapisu/);
  expect(document.activeElement).toBe(status);
  const draft = screen.getByLabelText<HTMLSelectElement>('Rodzaj konserwacji');
  expect(draft.value).toBe('repair');
  expect(draft.matches(':disabled')).toBe(true);
  expect(entries().queryByRole('listitem')).toBeNull();

  await act(async () => { click('Ponów ten sam zapis'); });
  expect(mocks.save.mock.calls[0]).toEqual(mocks.save.mock.calls[1]);
  expect(entries().queryByRole('listitem')).toBeNull();
  expect(screen.queryByText('Zapis potwierdzony w dzienniku.')).toBeNull();
  await act(async () => { finishRead(read('repair', rows)); });
  expect(entries().getByRole('heading', { name: 'Naprawa' })).toBeTruthy();
  expect(screen.getByText('Zapis potwierdzony w dzienniku.')).toBeTruthy();
});

it('refreshes a stale head before allowing a new explicit submission', async () => {
  const rows: JournalFact[] = [];
  saveTo(rows, { kind: 'maintenance', stepId: 'repair', expectedHead: 0, requestKey: 'other', maintenanceKind: 'cleaning', evidenceId: null });
  mocks.load.mockImplementation(step => read(step, rows));
  mocks.save.mockResolvedValueOnce({ ok: false, code: 'stale', message: 'Dziennik ma nowszy zapis.' })
    .mockImplementationOnce(command => saveTo(rows, command));
  render(<QualityJournal initial={read('repair')} />);
  change('Rodzaj konserwacji', 'repair');
  click('Zapisz wpis');
  await screen.findByText(/Odczytano nowszy dziennik/);
  expect(entries().getByRole('heading', { name: 'Czyszczenie' })).toBeTruthy();
  expect(mocks.save).toHaveBeenCalledTimes(1);
  await submit();
  expect(mocks.save.mock.calls[1][0]).toMatchObject({ expectedHead: 1, maintenanceKind: 'repair' });
  expect(mocks.save.mock.calls[1][0].requestKey).not.toBe(mocks.save.mock.calls[0][0].requestKey);
});

it('renders no data on initial denial and removes previously loaded data on write denial', async () => {
  const denied = { ok: false, code: 'denied', message: 'Brak dostępu do dziennika urządzenia.' } as const;
  const mounted = render(<QualityJournal initial={denied} />);
  expect(screen.getByRole('heading', { name: 'Dziennik urządzenia — demo' })).toBeTruthy();
  expect(screen.queryByLabelText('Krok demonstracji')).toBeNull();
  expect(screen.queryByText(/sim:qlt/)).toBeNull();
  mounted.unmount();

  mocks.save.mockResolvedValue(denied);
  render(<QualityJournal initial={read('repair')} />);
  click('Zapisz wpis');
  await screen.findByText(denied.message);
  expect(screen.queryByLabelText('Rodzaj wpisu')).toBeNull();
  expect(screen.queryByText(/sim:qlt/)).toBeNull();
});
