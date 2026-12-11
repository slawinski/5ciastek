// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { loginHref, returnDestination } from '@/features/auth/navigation';
import { batchStartHref, readBatchStartSearch } from '@/features/production-records/start-handoff';
import { batchStartPayloadSchema } from '@/features/production-records/schema';
import RecipeWorkbench from './RecipeWorkbench';
import type { Publication } from './Catalog';

const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock('@/features/production-records/record.actions', () => ({ saveProductionRecordAction: save }));

const publication: Publication = { id: 11, recipe: 1, version: 1, snapshot: {
  name: 'Brioche', description: 'Syntetyczne', yield: 5, process: [{ instruction: 'Mieszanie' }],
  totalGrams: '1000.000', portionGrams: '200.000', unit: 'g',
  ingredients: [{ ingredientId: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna', mass: '500' },
    { ingredientId: 2, name: 'Woda', kind: 'water', mass: '500' }],
  formats: [{ id: 'roll', name: 'Bułki', doughGrams: '60', dividerCapacity: 30 }, { id: 'toast', name: 'Tostowy', doughGrams: '3200' }],
} };
const v2 = { ...publication, id: 12, version: 2 };
const sites = [{ id: 'north', label: 'Północ' }, { id: 'south', label: 'Południe' }];
const props = { desktop: true, headingRef: null, versions: [publication, v2], onVersionChange: vi.fn(), onBack: vi.fn(), startSites: sites };
const quantity = (name: string) => screen.getByRole<HTMLInputElement>('spinbutton', { name: `Liczba sztuk: ${name}` });
const enter = (name: string, value: string) => fireEvent.change(quantity(name), { target: { value } });
const startButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Utwórz i rozpocznij partię' });
const chooseSite = (value: string) => fireEvent.change(screen.getByLabelText('Zakład produkcyjny'), { target: { value } });

afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('scales one mixed dough, shows excess separately, and submits only the selected inputs to the chosen site', async () => {
  save.mockResolvedValue({ ok: false, code: 'invalid', message: 'Odmowa' });
  render(<RecipeWorkbench {...props} publication={publication} />);
  expect(startButton().disabled).toBe(true);
  enter('Bułki', '55');
  enter('Tostowy', '1');
  expect(screen.getByRole('status').textContent).toContain('56 szt. zamówionych 6,5 kg ciasta');
  expect(screen.getByText('Szczegóły podziału').closest('details')?.open).toBe(false);
  expect(screen.getByText(/Cykle: 1 po 30 szt.*Ręcznie: 25 szt\./)).toBeTruthy();
  expect(screen.getAllByText('3250 g')).toHaveLength(2);
  fireEvent.click(screen.getByRole('switch', { name: 'Pełny dodatkowy cykl: Bułki', checked: false }));
  expect(screen.getByRole('status').textContent).toContain('56 szt. zamówionych 6,8 kg ciasta');
  expect(screen.getByRole('status').textContent).toContain('Nadmiar: 5 szt. / 300 g');
  expect(screen.getByText(/Cykle: 2 po 30 szt.*Nadmiar: 5 szt. \/ 300 g/)).toBeTruthy();

  expect(startButton().disabled).toBe(true);
  chooseSite('south');
  fireEvent.click(startButton());
  await screen.findByText('Odmowa');
  expect(save).toHaveBeenCalledWith('south', expect.objectContaining({ kind: 'start_guided_batch', payload: {
    publicationId: '11', plannedPieces: 56, portions: [
      { formatId: 'roll', pieces: 55, division: 'extra-cycle' }, { formatId: 'toast', pieces: 1, division: 'manual-remainder' },
    ],
  } }));
});

it('submits 100 formats directly even when the compatibility URL would exceed its cap', async () => {
  save.mockResolvedValue({ ok: false, code: 'invalid', message: 'Odmowa' });
  const formats = Array.from({ length: 100 }, (_, index) => ({ id: `format-${index}`, name: `Format ${index}`, doughGrams: '60' }));
  render(<RecipeWorkbench {...props} publication={{ ...publication, snapshot: { ...publication.snapshot, formats } }} />);
  chooseSite('north');
  expect(startButton().disabled).toBe(true);
  const inputs = screen.getAllByRole('spinbutton');
  act(() => { for (const input of inputs) fireEvent.change(input, { target: { value: '1' } }); });
  expect(screen.queryByRole('link', { name: 'Utwórz partię' })).toBeNull();
  fireEvent.click(startButton());
  await screen.findByText('Odmowa');
  expect(save).toHaveBeenCalledTimes(1);
  const [site, command] = save.mock.calls[0];
  expect(site).toBe('north');
  const payload = batchStartPayloadSchema.parse(command.payload);
  expect(payload).toEqual({ publicationId: '11', plannedPieces: 100,
    portions: formats.map(({ id }) => ({ formatId: id, pieces: 1, division: 'manual-remainder' })),
  });
  expect(batchStartHref(payload)).toBeUndefined();
});

it('keeps the existing unformatted workbench link for site selection', () => {
  render(<RecipeWorkbench {...props} publication={{ ...publication, snapshot: { ...publication.snapshot, formats: undefined } }} />);
  fireEvent.click(screen.getByRole('button', { name: '20 szt.' }));
  expect(screen.getByRole('link', { name: 'Utwórz partię' }).getAttribute('href')).toBe('/production-records?publicationId=11&plannedPieces=20');
  expect(screen.queryByLabelText('Zakład produkcyjny')).toBeNull();
});

it('still parses existing bounded handoff links through login and rejects invalid search values', () => {
  const start = { publicationId: '11', plannedPieces: 56, portions: [
    { formatId: 'roll', pieces: 55, division: 'extra-cycle' as const }, { formatId: 'toast', pieces: 1, division: 'manual-remainder' as const },
  ] };
  const href = batchStartHref(start)!;
  const origin = 'http://localhost';
  const records = new URL(href, origin);
  const search = Object.fromEntries(records.searchParams);
  const login = new URL(loginHref(records.pathname, search), origin);
  expect(returnDestination(login.searchParams.get('returnTo'))).toBe(href);
  expect(readBatchStartSearch(search)).toEqual(start);
  for (const portions of [[search.portions], '[', '[]', 'a'.repeat(6_001), search.portions.replace('"pieces":55', '"pieces":55,"doughGrams":"1"')]) {
    expect(readBatchStartSearch({ ...search, portions })).toBeUndefined();
  }
  expect(readBatchStartSearch({ ...search, plannedPieces: '61' })).toBeUndefined();
  const max = String(Number.MAX_SAFE_INTEGER);
  const unsafe = String(Number.MAX_SAFE_INTEGER + 1);
  expect(readBatchStartSearch({ publicationId: max, plannedPieces: max })).toEqual({ publicationId: max, plannedPieces: Number.MAX_SAFE_INTEGER });
  expect(readBatchStartSearch({ publicationId: max, plannedPieces: unsafe })).toBeUndefined();
  expect(readBatchStartSearch({ publicationId: unsafe, plannedPieces: max })).toBeUndefined();
});

it('clears inputs on version change but retries the exact in-flight start after an unconfirmed response', async () => {
  let resolve!: (value: { ok: false; code: 'unconfirmed'; message: string }) => void;
  save.mockReturnValueOnce(new Promise(done => { resolve = done; })).mockResolvedValue({ ok: false, code: 'invalid', message: 'Odmowa' });
  const { rerender } = render(<RecipeWorkbench {...props} publication={publication} startSites={[sites[0]]} />);
  enter('Bułki', '55');
  fireEvent.click(screen.getByRole('button', { name: 'Utwórz i rozpocznij partię' }));
  rerender(<RecipeWorkbench {...props} publication={v2} />);
  chooseSite('south');
  expect(quantity('Bułki').value).toBe('');
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Uruchamianie…' }).disabled).toBe(true);
  await act(async () => resolve({ ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ponów ten sam start' }));
  await screen.findByText('Odmowa');
  expect(save.mock.calls[0][1].payload).toEqual({ publicationId: '11', plannedPieces: 55,
    portions: [{ formatId: 'roll', pieces: 55, division: 'manual-remainder' }] });
  expect(save.mock.calls[1]).toEqual(save.mock.calls[0]);
  expect(save.mock.calls[0][0]).toBe('north');
  enter('Bułki', '30');
  fireEvent.click(screen.getByRole('button', { name: 'Utwórz i rozpocznij partię' }));
  await screen.findByText('Odmowa');
  expect(save.mock.calls[2][0]).toBe('south');
  expect(save.mock.calls[2][1].payload).toMatchObject({ publicationId: '12', plannedPieces: 30 });
  expect(save.mock.calls[2][1].requestKey).not.toBe(save.mock.calls[0][1].requestKey);
});
