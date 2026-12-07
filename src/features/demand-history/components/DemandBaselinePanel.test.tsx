// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { buildDemandBaseline, type BaselineSelection } from '../baseline';
import { parseHourlySource } from '../schema';
import type { DemandRecommendationDetail } from '../recommendation.service';
import DemandBaselinePanel from './DemandBaselinePanel';

const { authorize, save, correct } = vi.hoisted(() => ({ authorize: vi.fn(), save: vi.fn(), correct: vi.fn() }));
vi.mock('../processing.actions', () => ({ authorizeDemandProcessingAction: authorize }));
vi.mock('../recommendation.actions', () => ({ saveDemandBaselineAction: save, correctDemandRecommendationAction: correct }));
beforeEach(() => { authorize.mockReset().mockResolvedValue({ ok: true }); save.mockReset(); correct.mockReset(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const header = { schemaVersion: 'dem-hourly/v1', sourceId: 'pos', sourceVersion: 'v1', locationId: 'demo', zone: 'UTC' };
const bytes = (value: object) => new TextEncoder().encode(JSON.stringify(value)).buffer;
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const dates = ['2099-12-07', '2099-12-14', '2099-12-21'];
const complete = (day: string, total: number, waste = 0) => Array.from({ length: 24 }, (_, hour) => ({
  sku: 'A', hourStart: `${day}T${String(hour).padStart(2, '0')}:00:00+00:00`, recordId: `${day}-${hour}`,
  soldPieces: hour === 0 ? total : 0, stockoutMinutes: 0, wastePieces: hour === 0 ? waste : 0, features: {},
}));
function upload(label: string, value: object) {
  const data = bytes(value);
  const file = new File([JSON.stringify(value)], 'synthetic.json', { type: 'application/json' });
  const read = vi.fn(async () => data);
  Object.defineProperty(file, 'arrayBuffer', { value: read });
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
  return read;
}
function prepare(rows: ReturnType<typeof complete>) {
  upload('Plik historii do rekomendacji', { ...header, rows });
  for (const [label, value] of [['SKU rekomendacji', 'A'], ['Dzień docelowy', '2099-12-28'], ['Historia od', dates[0]], ['Historia do', dates[2]]]) change(label, value);
  click('Sprawdź dni historii');
}

it('previews locally and provides no write control without enough comparable dates', async () => {
  render(<DemandBaselinePanel />);
  prepare([]);
  expect(await screen.findByText(/Brak podstaw do rekomendacji/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Zapisz rekomendację' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Dopisz korektę' })).toBeNull();
  expect(authorize.mock.calls).toEqual([[]]);
});

it.each([[10, 14, 18], [24, 30, 36]])('previews %i/%i/%i and sends the source only on explicit save', async (min, median, max) => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2099-12-22T00:00:00Z'));
  render(<DemandBaselinePanel />);
  prepare(dates.flatMap((day, index) => complete(day, [min, median, max][index])));
  await screen.findByText(/Brak podstaw do rekomendacji/);
  for (const day of dates) {
    change(`Ocena ${day}`, 'comparable');
    change(`Podstawa porównania ${day}`, 'Te same warunki');
    change(`Dowód ${day}`, 'syntetyczny kalendarz');
  }
  if (median === 30) for (const hour of ['06:00', '09:00']) {
    click('Dodaj partię');
    const group = within(screen.getByRole('group', { name: hour === '06:00' ? 'Partia 1' : 'Partia 2' }));
    for (const [label, value] of [['Sztuki w partii', '15'], ['Godzina lokalna', hour], ['Przesunięcie UTC', '+00:00']]) {
      fireEvent.change(group.getByLabelText(label), { target: { value } });
    }
  }
  click('Oblicz medianę');
  expect(screen.getByText(`Propozycja: ${median} szt.`)).toBeTruthy();
  expect(screen.getByText(new RegExp(`Zaobserwowany zakres: ${min}–${max} szt.`))).toBeTruthy();
  for (const total of [min, median, max]) expect(screen.getByText(new RegExp(`Uwzględniono: ${total} szt.`))).toBeTruthy();
  expect(screen.getAllByText(/nie oceniono/)).toHaveLength(15);
  if (median === 30) {
    expect(screen.getByText('Niepotwierdzona propozycja partii i godzin.')).toBeTruthy();
    expect(screen.getByText(/06:00:00/)).toBeTruthy();
    expect(screen.getByText(/09:00:00/)).toBeTruthy();
  }
  expect(save).not.toHaveBeenCalled();
  save.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ok: true, result: { recommendationKey: 'saved' } });
  click('Zapisz rekomendację');
  const warning = await screen.findByRole('alert');
  expect(warning.textContent).toMatch(/Nie potwierdzono zapisu/);
  expect(document.activeElement).toBe(warning);
  click('Zapisz rekomendację');
  expect((await screen.findByRole('link', { name: 'Otwórz zapisany oryginał' })).getAttribute('href')).toBe('/demand-history?rekomendacja=saved');
  const first: FormData = save.mock.calls[0][0];
  const second: FormData = save.mock.calls[1][0];
  expect(first.get('source')).toBeInstanceOf(File);
  expect(first.get('command')).toEqual(second.get('command'));
  expect(JSON.parse(String(first.get('command'))).selection.comparableDates.map((item: { date: string }) => item.date)).toEqual(dates);
});

function detail(): DemandRecommendationDetail {
  const targetDate = '2026-01-26';
  const historical = ['2026-01-05', '2026-01-12', '2026-01-19'];
  const scope = { sku: 'A', targetDate, startDate: historical[0], endDate: historical[2], locationId: 'demo', zone: 'UTC' } as const;
  const comparableDates: BaselineSelection['comparableDates'] = historical.map(date => ({ date, verdict: 'comparable', basis: 'synthetic', sourceRef: 'demo' }));
  const source = parseHourlySource(bytes({ ...header, rows: historical.flatMap((day, index) => complete(day, [24, 30, 36][index])) }));
  const baseline = buildDemandBaseline(source, { ...scope, comparableDates }, Date.parse('2026-01-25T00:00:00Z'));
  if (baseline.kind !== 'qualified') throw new Error('Invalid synthetic fixture');
  const stamp = { recommendationKey: 'pinned', actorId: 7, createdAt: '2026-01-25T00:00:00Z', schemaVersion: 1 } as const;
  const original = { ...stamp, id: 1, revision: 1, body: { kind: 'original', baseline, sourceDigest: 'digest', recalculatedFromId: null } } as const;
  const selected = { ...stamp, id: 2, revision: 2, body: { kind: 'correction', originalId: 1, predecessorId: 1, quantity: 34,
    batchProposal: { kind: 'unspecified' }, reason: 'lokalne wydarzenie', retrospective: true } } as const;
  return { original, selected, head: selected, history: { page: 1, totalPages: 1, docs: [selected, original] } };
}

it('keeps 30 → 34 pinned beside one observed 31/3/0 result and discards stale authorization', async () => {
  const result = detail();
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-01-27T00:00:00Z'));
  render(<DemandBaselinePanel detail={result} />);
  expect(screen.getByText('Propozycja: 30 szt.')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Wybrana korekta: 34 szt.' })).toBeTruthy();
  expect(screen.getByText('Uzasadnienie: lokalne wydarzenie')).toBeTruthy();
  expect(screen.getByText(/Retrospektywna/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Dopisz korektę' })).toBeNull();
  const observation = { ...header, sourceVersion: 'later', rows: complete(result.original.body.baseline.scope.targetDate, 31, 3) };
  const read = upload('Plik późniejszej obserwacji', observation);
  let resolve!: (value: { ok: true }) => void;
  authorize.mockReturnValueOnce(new Promise(done => { resolve = done; }));
  click('Porównaj z obserwacją');
  upload('Plik późniejszej obserwacji', observation);
  await act(async () => resolve({ ok: true }));
  expect(read).not.toHaveBeenCalled();
  click('Porównaj z obserwacją');
  expect(await screen.findByText('Obserwacje kompletne.')).toBeTruthy();
  for (const value of ['31 szt.', '0 min', '3 szt.']) expect(screen.getByText(`${value} · 24/24 godz. z obserwacją`)).toBeTruthy();
  expect(screen.getAllByText('Brak podstawy ECO — kwota nieznana')).toHaveLength(2);
  const metric = screen.getByRole('group', { name: 'Wartość odpadów (opcjonalnie)' });
  fireEvent.click(within(metric).getByRole('checkbox'));
  for (const [label, value] of [['Kwota w PLN', '6,50'], ['Dzień z wyniku ECO', '2026-01-26'], ['SKU z wyniku ECO', 'A'],
    ['Lokalizacja z wyniku ECO', 'demo'], ['Strefa z wyniku ECO', 'UTC'], ['Źródło ECO', 'ECO-1'], ['Wersja ECO', 'v3'],
    ['Podstawa wyceny odpadów', 'koszt zmienny'], ['Rodzaj wyniku ECO', 'reported']]) {
    fireEvent.change(within(metric).getByLabelText(label), { target: { value } });
  }
  click('Porównaj z obserwacją');
  expect(await screen.findByText(/6,50 PLN · Raportowany · ECO-1, wersja v3 · Podstawa: koszt zmienny/)).toBeTruthy();
  expect(screen.getByText('Brak podstawy ECO — kwota nieznana')).toBeTruthy();
  expect(authorize.mock.calls).toEqual([[], [], []]);
});

it('preserves the original when a correction is denied after the page opens', async () => {
  const result = detail();
  render(<DemandBaselinePanel detail={{ ...result, selected: null }} />);
  change('Nowa ilość (szt.)', '35');
  change('Uzasadnienie korekty', '  test sesji  ');
  correct.mockResolvedValueOnce({ ok: false, message: 'Historia rekomendacji wymaga konta administratora.' });
  click('Dopisz korektę');
  expect((await screen.findByRole('alert')).textContent).toMatch(/wymaga konta administratora/);
  expect(correct).toHaveBeenCalledWith(expect.objectContaining({ expectedHeadId: 2, originalId: 1, quantity: 35, reason: 'test sesji' }));
  expect(screen.getByText('Propozycja: 30 szt.')).toBeTruthy();
  expect(screen.queryByText('Korekta zapisana.')).toBeNull();
});
