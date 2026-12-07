// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import fixture from '../../../../docs/examples/dem-hourly-v1.json';
import DemandHistoryWorkspace from './DemandHistoryWorkspace';

const authorize = vi.hoisted(() => vi.fn());
vi.mock('../processing.actions', () => ({ authorizeDemandProcessingAction: authorize }));

afterEach(cleanup);
beforeEach(() => authorize.mockReset().mockResolvedValue({ ok: true }));

const bytes = (source = fixture) => new TextEncoder().encode(JSON.stringify(source)).buffer;
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Przygotuj szereg' }));
const clear = () => fireEvent.click(screen.getByRole('button', { name: 'Wyczyść' }));

function selectFile(arrayBuffer = vi.fn(async () => bytes())) {
  fireEvent.change(screen.getByLabelText(/Plik JSON/), { target: { files: [{ size: 1024, arrayBuffer }] } });
  return arrayBuffer;
}

function scope(sku = 'A', date = '2026-12-07') {
  change('Dokładne SKU', sku);
  change('Data od', date);
  change('Data do (włącznie)', date);
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

it('audits AE1 totals, independent coverage, and raw evidence without sending any input', async () => {
  const view = render(<DemandHistoryWorkspace />);
  scope();
  const read = selectFile();
  expect(read).not.toHaveBeenCalled();
  expect(authorize).not.toHaveBeenCalled();
  submit();
  const table = await screen.findByRole('table');
  expect(authorize.mock.calls).toEqual([[]]);
  expect(screen.getByText('20 szt. · 2/24 godz. z obserwacją')).toBeTruthy();
  expect(screen.getByText('120 min · 3/24 godz. z obserwacją')).toBeTruthy();
  expect(screen.getByText('2 szt. · 1/24 godz. z obserwacją')).toBeTruthy();
  const observed = within(within(table).getByRole('row', { name: /T09:00:00/ }));
  fireEvent.click(observed.getByText('Szczegóły dowodów'));
  expect(observed.getByText('demo-09')).toBeTruthy();
  expect(observed.getByText('example-1')).toBeTruthy();
  expect(observed.getByText('false')).toBeTruthy();
  expect(observed.getByText('0')).toBeTruthy();
  expect(observed.getByText('demo-promotion/schedule-1')).toBeTruthy();
  expect(observed.getByText('2026-12-06T16:00:00Z')).toBeTruthy();
  expect(observed.getByText('Nieznany moment dostępności')).toBeTruthy();
  const stockout = within(within(table).getByRole('row', { name: /T10:00:00/ }));
  fireEvent.click(stockout.getByText('Szczegóły dowodów'));
  expect(stockout.getByText('0 szt.')).toBeTruthy();
  expect(stockout.getByText('Ocenzurowana')).toBeTruthy();
  expect(stockout.getByText(/Pogoda.*Brak cechy/)).toBeTruthy();
  const unknown = within(within(table).getByRole('row', { name: /T11:00:00/ }));
  expect(unknown.getAllByRole('cell').slice(0, 4).map(cell => cell.textContent))
    .toEqual(['Brak obserwacji', '60 min', 'Brak obserwacji', 'Ocenzurowana']);
  change('Dokładne SKU', 'A1');
  expect(screen.queryByRole('table')).toBeNull();
  view.unmount();
  render(<DemandHistoryWorkspace />);
  expect(screen.queryByRole('table')).toBeNull();
});

it('distinguishes both Warsaw 02:00 hours in chronological order', async () => {
  render(<DemandHistoryWorkspace />);
  scope('A', '2026-10-25');
  selectFile(vi.fn(async () => bytes({ ...fixture, rows: ['+01:00', '+02:00'].map(offset => ({
    ...fixture.rows[0], recordId: offset, hourStart: `2026-10-25T02:00:00${offset}`,
  })) })));
  submit();
  await screen.findByRole('table');
  expect(screen.getAllByRole('rowheader', { name: /T02:00:00/ }).map(cell => cell.textContent))
    .toEqual(['2026-10-25T02:00:00+02:00', '2026-10-25T02:00:00+01:00']);
});

it('prompts before authorization when no file is selected, and retains scope and source on a valid empty result', async () => {
  render(<DemandHistoryWorkspace />);
  scope('a');
  submit();
  expect(screen.getByRole('alert').textContent).toMatch(/Wybierz plik/);
  expect(authorize).not.toHaveBeenCalled();
  selectFile();
  submit();
  await screen.findByText('Brak danych dla wybranego SKU i okresu');
  for (const value of ['a', '2026-12-07 – 2026-12-07', 'Europe/Warsaw', 'synthetic-hourly-sales', 'example-1', 'fictional-bakery']) {
    expect(within(screen.getByRole('region', { name: 'Sprawdzony zakres' })).getByText(value)).toBeTruthy();
  }
  expect(screen.queryByRole('table')).toBeNull();
});

it('separates invalid selection, unreadable file and invalid schema; retry asks again', async () => {
  render(<DemandHistoryWorkspace />);
  scope();
  const read = selectFile().mockRejectedValueOnce(new Error('read failure')).mockResolvedValueOnce(bytes({ ...fixture, schemaVersion: 'wrong' }));
  submit();
  expect((await screen.findByRole('alert')).textContent).toMatch(/Nie odczytano pliku/);
  submit();
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Nieprawidłowe źródło.*formatem/));
  change('Data do (włącznie)', '2026-12-06');
  submit();
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Nieprawidłowy wybór.*1 do 31 dni/));
  expect(document.activeElement).toBe(screen.getByRole('alert'));
  expect(screen.queryByRole('table')).toBeNull();
  change('Data do (włącznie)', '2026-12-07');
  submit();
  await screen.findByRole('table');
  expect(read).toHaveBeenCalledTimes(4);
  expect(authorize.mock.calls).toEqual([[], [], [], []]);
});

it('clears a prior result on a fresh submit and does not read after session loss or auth failure', async () => {
  render(<DemandHistoryWorkspace />);
  scope();
  const read = selectFile();
  submit();
  await screen.findByRole('table');
  authorize.mockResolvedValueOnce({ ok: false, category: 'denied', message: 'Historia wymaga konta administratora.' });
  submit();
  expect(screen.queryByRole('table')).toBeNull();
  expect((await screen.findByRole('alert')).textContent).toMatch(/wymaga konta administratora/);
  for (const verdict of [() => authorize.mockResolvedValueOnce({ ok: false, category: 'auth', message: 'Nie udało się sprawdzić uprawnień.' }),
    () => authorize.mockRejectedValueOnce(new Error('network'))]) {
    verdict();
    submit();
    expect((await screen.findByRole('alert')).textContent).toMatch(/Nie udało się sprawdzić uprawnień/);
  }
  expect(read).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('table')).toBeNull();
});

it.each(['clear', 'change', 'unmount'])('ignores late authorization after %s without reading', async invalidation => {
  const view = render(<DemandHistoryWorkspace />);
  scope();
  const read = selectFile();
  const pending = deferred<{ ok: true }>();
  authorize.mockReturnValueOnce(pending.promise);
  submit();
  expect(screen.getByRole('status').textContent).toMatch(/Sprawdzanie uprawnień/);
  expect(screen.getByRole('button', { name: 'Przygotuj szereg' }).matches(':disabled')).toBe(true);
  submit();
  expect(authorize).toHaveBeenCalledTimes(1);
  if (invalidation === 'clear') clear();
  else if (invalidation === 'change') change('Strefa czasu', 'UTC');
  else view.unmount();
  await act(async () => pending.resolve({ ok: true }));
  expect(read).not.toHaveBeenCalled();
  expect(screen.queryByRole('table')).toBeNull();
});

it.each(['clear', 'change', 'unmount'])('ignores a late file read after %s', async invalidation => {
  const view = render(<DemandHistoryWorkspace />);
  scope();
  const pending = deferred<ArrayBuffer>();
  const read = selectFile(vi.fn(() => pending.promise));
  submit();
  await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('status').textContent).toMatch(/Odczytywanie pliku/);
  if (invalidation === 'clear') clear();
  else if (invalidation === 'change') {
    change('Dokładne SKU', 'A1');
    selectFile();
    submit();
    await screen.findByText('Brak danych dla wybranego SKU i okresu');
  } else view.unmount();
  await act(async () => pending.resolve(bytes()));
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
  if (invalidation === 'change') expect(screen.getByText('Brak danych dla wybranego SKU i okresu')).toBeTruthy();
});
