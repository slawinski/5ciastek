// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { freezeRecipe } from '../../recipes/publication';
import type { saveObservationAction } from '../observation.actions';
import { prepareRevision, projectDossier } from '../projection';
import type { AppendFactInput, ObservationCommandInput, StoredRevision } from '../schema';
import BatchWorkspace from './BatchWorkspace';

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock('../observation.actions', () => ({ loadObservationWorkspaceAction: mocks.load, saveObservationAction: mocks.save }));

const batchId = 'partia-1';
const source = { kind: 'manual', reference: 'Zeszyt testowy' } as const;
const time = (local: string) => ({ local: `${local}:00`, zone: 'Europe/Warsaw', offset: '+01:00' });
const observed = (local: string) => ({ occurredAt: time(local), source });
const publication = { id: 8, versionKey: '3:1', name: 'Chleb żytni', snapshot: freezeRecipe({
  name: 'Chleb żytni', yield: 1, description: 'Próba', process: [{ instruction: 'Próba' }], standalone: true,
  ingredients: [{ ingredient: { id: 1, name: 'Mąka żytnia', kind: 'flour', flourType: 'Żyto' }, mass: '500' }],
}) };
const metadata = (revision: number) => ({ batchId, revisionId: `r${revision}`, actorId: 42, recordedAt: '2026-12-08T09:00:00.000Z' });
const create: ObservationCommandInput = { kind: 'create', requestKey: 'new', publicationId: 8,
  context: { kind: 'context', ...observed('2026-12-07T08:00'), inoculum: { value: '20', unit: '%', source } } };
const seed = () => [prepareRevision([], metadata(1), create, publication)];
function append(rows: StoredRevision[], fact: AppendFactInput) {
  return [...rows, prepareRevision(rows, metadata(rows.length + 1), { kind: 'append', fact, requestKey: 'new', expectedRevision: rows.length })];
}
function load(rows: StoredRevision[], revisionId?: string, canWrite = true) {
  const { history, ...dossier } = projectDossier(rows, batchId, revisionId);
  return { ok: true as const, kind: 'batch' as const, pinned: revisionId !== undefined, canWrite: canWrite && revisionId === undefined,
    dossier: { ...dossier, audit: { page: 1, hasNext: false, entries: [...history].reverse() } } };
}
const okList = { ok: true, kind: 'list', canWrite: true, batches: [], nextCursor: null,
  publications: [{ id: 8, versionKey: '3:1', name: 'Chleb żytni' }] } as const;
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
const choose = (value: string) => change('Co chcesz zapisać?', value);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
function provenance(label: string, local = '2026-12-07T20:00') {
  change(`Data i godzina — ${label}`, local); change(`Offset UTC — ${label}`, '+01:00');
  change('Opis źródła', 'Zeszyt testowy');
}
function wireSaves(rows: StoredRevision[] = []) {
  mocks.save.mockImplementation(({ command }: Parameters<typeof saveObservationAction>[0]) => {
    const revision = prepareRevision(rows, metadata(rows.length + 1), command, publication);
    rows.push(revision);
    const { batchId, revisionId, factId, recordedAt } = revision;
    return { ok: true, receipt: { batchId, revisionId, factId, recordedAt, revision: revision.revision } };
  });
  mocks.load.mockImplementation(() => load(rows));
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('opens a batch from its authorized publication and requires a fresh authorized read before linking it', async () => {
  wireSaves();
  render(<BatchWorkspace initial={{ ...okList, batches: [], publications: [...okList.publications] }} />);
  expect(screen.getByText('Brak zapisanych partii.')).toBeTruthy();
  change('Publikacja receptury', '8');
  const form = within(screen.getByRole('region', { name: 'Nowa partia' }));
  change('Data i godzina — Czas obserwacji', '2026-12-07T08:00');
  change('Offset UTC — Czas obserwacji', '+01:00');
  const sourceGroup = within(form.getByRole('group', { name: 'Źródło obserwacji' }));
  fireEvent.change(sourceGroup.getByLabelText('Opis źródła'), { target: { value: 'Karta partii' } });
  click('Zapisz');
  const link = await screen.findByRole('link', { name: 'Otwórz zapisaną partię' });
  expect(link.getAttribute('href')).toBe('/fermentation-observations/partia-1');
  expect(mocks.load).toHaveBeenCalledWith({ batchId });
  expect(mocks.save.mock.calls[0][0]).toMatchObject({ command: { kind: 'create', publicationId: 8,
    context: { occurredAt: { local: '2026-12-07T08:00:00' }, source: { reference: 'Karta partii' } } } });
});

it('saves a stage and plain readings, focuses a blank pH field and records comma-decimal pH separately', async () => {
  const rows = seed(); wireSaves(rows);
  render(<BatchWorkspace initial={load(rows)} />);
  provenance('Czas obserwacji');
  change('Rodzaj etapu', 'retard');
  change('Data i godzina — Początek etapu (jeśli znany)', '2026-12-07T20:00');
  change('Offset UTC — Początek etapu (jeśli znany)', '+01:00');
  click('Zapisz'); await screen.findByText('Zapisano wersję 2.');
  choose('temperature'); provenance('Czas pomiaru', '2026-12-08T05:30');
  change('Powiązany etap', 'r2'); change('Wartość temperatury', '4'); change('Miejsce pomiaru', 'equipment');
  click('Zapisz'); await screen.findByText('Temperatura — Urządzenie: 4 °C');
  choose('pH'); provenance('Czas pomiaru', '2026-12-08T05:30');
  click('Zapisz');
  const value = screen.getByLabelText('Wartość — pH');
  await waitFor(() => expect(document.activeElement).toBe(value));
  expect(value.getAttribute('aria-invalid')).toBe('true');
  expect(mocks.save).toHaveBeenCalledTimes(2);
  change('Wartość — pH', '4,2'); click('Zapisz');
  expect(await screen.findByText('pH: 4,2')).toBeTruthy();
  expect(mocks.save.mock.calls[2][0]).toMatchObject({ command: { fact: { measurement: { kind: 'pH', value: '4.2' } } } });
});

it('retains the input, file and key through an ambiguous response and does not show success after access is revoked', async () => {
  const rows = append(seed(), { kind: 'result', ...observed('2026-12-07T20:00') });
  mocks.save.mockRejectedValueOnce(new Error('lost response')).mockResolvedValueOnce({ ok: true,
    receipt: { ...metadata(3), revision: 3, factId: 'r3' } });
  mocks.load.mockResolvedValue({ ok: false, code: 'denied', message: 'Brak dostępu do obserwacji fermentacji.' });
  render(<BatchWorkspace initial={load(rows)} />);
  choose('photo'); provenance('Czas obserwacji'); change('Powiązany wynik', 'r2');
  const file = new File(['synthetic'], 'only-test.jpg', { type: 'image/jpeg' });
  fireEvent.change(screen.getByLabelText('Plik ze zdjęciem miękiszu'), { target: { files: [file] } });
  click('Zapisz');
  expect(await screen.findByText(/Nie potwierdzono zapisu/)).toBeTruthy();
  expect(screen.getByLabelText('Co chcesz zapisać?').matches(':disabled')).toBe(true);
  click('Ponów ten sam zapis');
  expect(await screen.findByText('Brak dostępu do obserwacji fermentacji.')).toBeTruthy();
  expect(mocks.save.mock.calls[1]).toEqual(mocks.save.mock.calls[0]);
  expect(mocks.save.mock.calls[0][1].get('photo')).toBe(file);
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.queryByRole('heading', { name: 'Historia zmian' })).toBeNull();
});

it('guards pending submit and offers the same command after the response deadline', async () => {
  vi.useFakeTimers();
  try {
    mocks.save.mockImplementation(() => new Promise(() => {}));
    render(<BatchWorkspace initial={load(seed())} />);
    choose('pH'); provenance('Czas pomiaru'); change('Wartość — pH', '4,2');
    click('Zapisz');
    const pending = screen.getByRole('button', { name: 'Zapisywanie…' });
    expect(pending.matches(':disabled')).toBe(true);
    fireEvent.submit(pending.closest('form')!);
    expect(mocks.save).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(screen.getByRole('alert').textContent).toContain('Nie potwierdzono zapisu.');
    expect((screen.getByLabelText('Wartość — pH') as HTMLInputElement).value).toBe('4,2');
    click('Ponów ten sam zapis');
    expect(mocks.save.mock.calls[1]).toEqual(mocks.save.mock.calls[0]);
  } finally { vi.useRealTimers(); }
});

it('reloads a stale head without resubmitting or losing the correction draft, and then requires explicit review', async () => {
  const point = { kind: 'point', ...observed('2026-12-07T20:10'), measurement: { kind: 'temperature', unit: '°C', value: '24', location: 'dough' } } as const;
  const rows = append(seed(), point);
  const changed = append(rows, { kind: 'starter', event: 'feeding', note: 'Nowy wpis', ...observed('2026-12-07T19:00') });
  mocks.save.mockResolvedValueOnce({ ok: false, code: 'stale', message: 'Partia ma nowszą wersję.' });
  wireSaves(changed);
  render(<BatchWorkspace initial={load(rows)} />);
  choose('correct:r2'); change('Wartość temperatury', '25'); change('Powód korekty', 'Odczyt notatki');
  click('Zapisz korektę');
  await screen.findByText(/Odczytano aktualną wersję/);
  expect(screen.getByRole('heading', { name: /wersja aktualna 3/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Zapisz korektę' }).matches(':disabled')).toBe(true);
  expect((screen.getByLabelText('Wartość temperatury') as HTMLInputElement).value).toBe('25');
  expect(mocks.save).toHaveBeenCalledTimes(1);
  click('Sprawdzono aktualną wersję — wróć do edycji'); click('Zapisz korektę');
  await screen.findByText('Powód: Odczyt notatki');
  expect(mocks.save.mock.calls[0][0].command.expectedRevision).toBe(2);
  expect(mocks.save.mock.calls[1][0].command).toMatchObject({ kind: 'correct', factId: 'r2', expectedRevision: 3, reason: 'Odczyt notatki' });
  expect(mocks.save.mock.calls[1][0].command.requestKey).not.toBe(mocks.save.mock.calls[0][0].command.requestKey);
  const history = within(screen.getByRole('region', { name: 'Historia zmian' }));
  expect(history.getByText('Temperatura — Ciasto: 24 °C')).toBeTruthy();
  expect(history.getByText('Temperatura — Ciasto: 25 °C')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Otwórz zapisaną wersję' }).getAttribute('href')).toBe('/fermentation-observations/partia-1?revision=r4');
});

it('shows exact read-only overnight evidence, optional assessment/photo and an explicit gap without implying a reading', () => {
  let rows = append(seed(), { kind: 'stage', stageKind: 'retard', start: time('2026-12-07T20:00'), ...observed('2026-12-07T20:00') });
  rows = append(rows, { kind: 'point', stageId: 'r2', ...observed('2026-12-07T20:10'), measurement: { kind: 'temperature', location: 'dough', unit: '°C', value: '24' } });
  rows = append(rows, { kind: 'point', stageId: 'r2', ...observed('2026-12-07T21:15'), measurement: { kind: 'temperature', location: 'dough', unit: '°C', value: '25' } });
  rows = append(rows, { kind: 'gap', stageId: 'r2', ...observed('2026-12-07T22:00'), until: time('2026-12-08T05:00') });
  rows = append(rows, { kind: 'point', stageId: 'r2', ...observed('2026-12-08T05:30'), measurement: { kind: 'temperature', location: 'equipment', unit: '°C', value: '4' } });
  rows = append(rows, { kind: 'stage-end', stageId: 'r2', ...observed('2026-12-08T06:00') });
  rows = append(rows, { kind: 'result', stageId: 'r2', ...observed('2026-12-08T06:05'), elapsedMinutes: '600',
    volumes: { before: { value: '1', unit: 'L' }, after: { value: '1.8', unit: 'L' } } });
  rows = append(rows, { kind: 'assessment', resultId: 'r8', ...observed('2026-12-08T06:10'), judgment: { kind: 'description', text: 'Równy miękisz' } });
  rows = append(rows, { kind: 'photo', resultId: 'r8', photoId: 'photo-1', ...observed('2026-12-08T06:11') });
  const view = render(<BatchWorkspace initial={load(rows, 'r8')} />);
  expect(screen.getByRole('heading', { name: /wersja historyczna 8/ })).toBeTruthy();
  expect(screen.getByText('Nieznana podstawa', { exact: false })).toBeTruthy();
  expect(screen.getByText('Temperatura — Ciasto: 24 °C')).toBeTruthy();
  expect(screen.getByText('Temperatura — Ciasto: 25 °C')).toBeTruthy();
  expect(screen.getByText('Temperatura — Urządzenie: 4 °C')).toBeTruthy();
  expect(screen.getByText(/Brak pomiaru: od/)).toBeTruthy();
  expect(screen.getAllByText(/2026-12-08 06:00:00/).map(time => time.getAttribute('datetime'))).toContain('2026-12-08T05:00:00.000Z');
  expect(screen.getByText('Czas etapu: 600 min')).toBeTruthy();
  expect(screen.getByText('0,8 l').parentElement?.textContent).toBe('Zmiana objętości: 0,8 l od 1 l');
  expect(screen.getByText('Brak oceny')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('button', { name: /Zapisz/ })).toBeNull();
  expect(screen.getByRole('link', { name: 'Wersja 7' }).getAttribute('href')).toBe('/fermentation-observations/partia-1?revision=r7');
  view.rerender(<BatchWorkspace initial={load(rows, undefined, false)} />);
  expect(screen.queryByRole('button', { name: /Zapisz/ })).toBeNull();
  expect(screen.getByText('Równy miękisz').parentElement?.textContent).toMatch(/06:10:00.*Autor: konto 42.*Zapisano/);
  const image = screen.getByRole('img', { name: 'Zdjęcie miękiszu z tej partii' });
  expect(image.getAttribute('src')).toBe('/fermentation-observations/partia-1/photos/photo-1');
  act(() => fireEvent.error(image));
  expect(screen.getByText('Zapisane zdjęcie jest niedostępne.')).toBeTruthy();
});
