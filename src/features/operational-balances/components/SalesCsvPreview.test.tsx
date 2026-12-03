// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ admit: vi.fn() }));
vi.mock('../admission.actions', () => ({ admitSalesAction: mocks.admit }));
import SalesCsvPreview from './SalesCsvPreview';
import { COLUMNS } from '../csv';
import { parseSalesCsv } from '../csv';
import type { AdmissionReceipt } from '../admission.schema';

afterEach(cleanup);
beforeEach(() => vi.resetAllMocks());
const publications = [{ id: 1, versionKey: '1:1', name: 'Chleb' }];
const row = 'P,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross';
const receipt: AdmissionReceipt = { id: 7, actor: 2, createdAt: '2026-11-30T10:00:00.000Z', body: { schemaVersion: 1, sourceKind: 'kopiec-gross-v1', zone: 'Europe/Warsaw', rows: [{ record: 2, source: parseSalesCsv(`${COLUMNS}\n${row}`)[0], status: 'accepted', reasons: [], cents: '5400', publication: publications[0] }], groups: [], summary: { accepted: 1, duplicate: 0, conflict: 0, error: 0, total: { quantity: '3', cents: '5400' } } } };
function prepare() {
  fireEvent.change(screen.getByLabelText('Lub wklej CSV z nagłówkami'), { target: { value: `${COLUMNS}\n${row}\n${row}` } });
  fireEvent.change(screen.getByLabelText(/Strefa IANA/), { target: { value: 'Europe/Warsaw' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sprawdź CSV' }));
  fireEvent.change(screen.getByLabelText('Źródło P / SKU CH'), { target: { value: '1' } });
}
it('maps explicitly, shows exact 54 PLN, removes stale totals and starts empty on remount', () => {
  const view = render(<SalesCsvPreview publications={publications} />); prepare();
  expect(screen.getAllByText(/54,00 PLN/).length).toBeGreaterThan(0);
  expect(screen.getByText('Powtórzona')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Źródło P / SKU CH'), { target: { value: '' } });
  expect(screen.queryByText(/54,00 PLN/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Wyczyść podgląd' }));
  expect(screen.queryByRole('table')).toBeNull();
  prepare(); view.unmount(); render(<SalesCsvPreview publications={publications} />);
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('');
});
it('shows structural errors without retaining the previous result and renders text literally', () => {
  render(<SalesCsvPreview publications={publications} />); prepare();
  fireEvent.change(screen.getByLabelText('Lub wklej CSV z nagłówkami'), { target: { value: `${COLUMNS}\n${row},extra` } });
  expect(screen.queryByRole('table')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Sprawdź CSV' }));
  expect(screen.getByRole('alert').textContent).toMatch(/liczba pól/); expect(document.activeElement).toBe(screen.getByRole('alert'));
  fireEvent.change(screen.getByLabelText('Lub wklej CSV z nagłówkami'), { target: { value: `${COLUMNS}\n${row.replace(',CH,', ',<img src=x>,')}` } });
  fireEvent.click(screen.getByRole('button', { name: 'Sprawdź CSV' }));
  expect(screen.getByLabelText('Źródło P / SKU <img src=x>')).toBeTruthy(); expect(document.querySelector('img')).toBeNull();
});
it('discards late file reads after clear and distinguishes read failure from empty input', async () => {
  render(<SalesCsvPreview publications={publications} />);
  let resolveRead: (data: ArrayBuffer) => void = () => {};
  const pending = new Promise<ArrayBuffer>(resolve => { resolveRead = resolve; });
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => pending }] } });
  fireEvent.click(screen.getByRole('button', { name: 'Wyczyść podgląd' }));
  await act(async () => { resolveRead(new TextEncoder().encode(`${COLUMNS}\n${row}`).buffer); await pending; });
  await waitFor(() => expect(screen.queryByText(/Odczytywanie/)).toBeNull());
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('');
  expect(screen.queryByRole('table')).toBeNull();
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => Promise.reject(new Error('read failed')) }] } });
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Nie odczytano/));
});
it('keeps no-publication state distinct from an empty CSV', () => {
  render(<SalesCsvPreview publications={[]} />);
  expect(screen.getByRole('status').textContent).toMatch(/Brak opublikowanych/);
  expect(screen.queryByRole('button', { name: 'Sprawdź CSV' })).toBeNull();
});
it('keeps the latest selected file when an earlier file read finishes last', async () => {
  render(<SalesCsvPreview publications={publications} />);
  let finishEarlier: (data: ArrayBuffer) => void = () => {};
  const earlier = new Promise<ArrayBuffer>(resolve => { finishEarlier = resolve; });
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => earlier }] } });
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('newest-file').buffer) }] } });
  await waitFor(() => expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('newest-file'));
  finishEarlier(new TextEncoder().encode('stale-file').buffer);
  await waitFor(() => expect(screen.queryByText(/Odczytywanie/)).toBeNull());
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('newest-file');
});
it('retains mappings after aggregate overflow so the operator can remove the offending group', () => {
  render(<SalesCsvPreview publications={publications} />);
  const large = row.replace(',3,', ',1,').replace(',20.00,', ',90071992547409.90,').replace(',10,retail', ',0,retail');
  fireEvent.change(screen.getByLabelText('Lub wklej CSV z nagłówkami'), { target: { value: `${COLUMNS}\n${large}\n${large.replace('P,7,CH,', 'P,8,OTHER,')}` } });
  fireEvent.change(screen.getByLabelText(/Strefa IANA/), { target: { value: 'Europe/Warsaw' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sprawdź CSV' }));
  fireEvent.change(screen.getByLabelText('Źródło P / SKU CH'), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText('Źródło P / SKU OTHER'), { target: { value: '1' } });
  expect(screen.getByRole('alert').textContent).toMatch(/zakres/);
  expect(screen.queryByRole('table')).toBeNull();
  fireEvent.change(screen.getByLabelText('Źródło P / SKU OTHER'), { target: { value: '' } });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('table')).toBeTruthy();
  expect(screen.getAllByText(/90071992547409,90 PLN/).length).toBeGreaterThan(0);
});
it('sends CSV only on explicit confirmation and renders the frozen server receipt', async () => {
  render(<SalesCsvPreview publications={publications} />); prepare();
  expect(mocks.admit).not.toHaveBeenCalled();
  let resolveSave: (value: object) => void = () => {};
  mocks.admit.mockImplementation(() => new Promise(resolve => { resolveSave = resolve; }));
  fireEvent.click(screen.getByRole('button', { name: 'Potwierdź przyjęcie' }));
  expect(screen.getByRole('textbox', { name: 'Lub wklej CSV z nagłówkami' }).matches(':disabled')).toBe(true);
  expect(screen.queryByRole('heading', { name: 'Zapisane rozliczenie #7' })).toBeNull();
  await act(async () => { resolveSave({ ok: true, receipt }); });
  expect(screen.getByRole('heading', { name: 'Zapisane rozliczenie #7' })).toBeTruthy();
  expect(mocks.admit.mock.calls[0][0]).toMatchObject({ zone: 'Europe/Warsaw', text: `${COLUMNS}\n${row}\n${row}`, mappings: [{ source: 'P', sourceSku: 'CH', publicationId: 1 }] });
});
it('retains the exact ambiguous command for retry and uses a new identity after edits', async () => {
  render(<SalesCsvPreview publications={publications} />); prepare();
  mocks.admit.mockRejectedValueOnce(new Error('connection lost')).mockResolvedValue({ ok: true, receipt });
  fireEvent.click(screen.getByRole('button', { name: 'Potwierdź przyjęcie' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Nie potwierdzono/));
  fireEvent.click(screen.getByRole('button', { name: 'Potwierdź przyjęcie' }));
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Zapisane rozliczenie #7' })).toBeTruthy());
  expect(mocks.admit.mock.calls[1][0]).toEqual(mocks.admit.mock.calls[0][0]);
  fireEvent.click(screen.getByRole('button', { name: 'Wyczyść podgląd' })); prepare();
  fireEvent.click(screen.getByRole('button', { name: 'Potwierdź przyjęcie' }));
  await waitFor(() => expect(mocks.admit).toHaveBeenCalledTimes(3));
  expect(mocks.admit.mock.calls[2][0].requestKey).not.toBe(mocks.admit.mock.calls[0][0].requestKey);
});
it.each(['resolve', 'reject'])('ignores stale A %s while replacement B is still pending', async kind => {
  render(<SalesCsvPreview publications={publications} />);
  let resolveA: (value: ArrayBuffer) => void = () => {}, rejectA: (error: Error) => void = () => {}, resolveB: (value: ArrayBuffer) => void = () => {};
  const a = new Promise<ArrayBuffer>((resolve, reject) => { resolveA = resolve; rejectA = reject; });
  const b = new Promise<ArrayBuffer>(resolve => { resolveB = resolve; });
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => a }] } });
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => b }] } });
  await act(async () => { if (kind === 'resolve') resolveA(new TextEncoder().encode('stale').buffer); else rejectA(new Error('stale')); });
  expect(screen.getByRole('status').textContent).toMatch(/Odczytywanie/); expect(screen.queryByRole('alert')).toBeNull();
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('');
  await act(async () => { resolveB(new TextEncoder().encode('new').buffer); });
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('new');
});
