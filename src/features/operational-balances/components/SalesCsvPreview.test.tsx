// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import SalesCsvPreview from './SalesCsvPreview';
import { COLUMNS } from '../csv';

afterEach(cleanup);
const publications = [{ id: 1, versionKey: '1:1', name: 'Chleb' }];
const row = 'P,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross';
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
  resolveRead(new ArrayBuffer(0));
  await waitFor(() => expect(screen.queryByText(/Odczytywanie/)).toBeNull());
  expect((screen.getByLabelText('Lub wklej CSV z nagłówkami') as HTMLTextAreaElement).value).toBe('');
  fireEvent.change(screen.getByLabelText(/Plik CSV/), { target: { files: [{ size: 1, arrayBuffer: () => Promise.reject(new Error('read failed')) }] } });
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Nie odczytano/));
});
it('keeps no-publication state distinct from an empty CSV', () => {
  render(<SalesCsvPreview publications={[]} />);
  expect(screen.getByRole('status').textContent).toMatch(/Brak opublikowanych/);
  expect(screen.queryByRole('button', { name: 'Sprawdź CSV' })).toBeNull();
});
