// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RawDraft } from '../schema';
import type { OrderDetail, OrderPage } from '../read';
import type { SaveOrderCommand, VerifyOrderCommand, ConfirmOrderCommand } from '../commands';
import { requiredAcknowledgments } from '../commands';
import { freezeVerification } from '../snapshot';
import { b2bFixture, b2bNow, b2bPublications, b2bSupportedCheck } from '@/tests/fixtures/b2b-orders';
const mocks = vi.hoisted(() => ({ save: vi.fn(), verify: vi.fn(), confirm: vi.fn(), load: vi.fn(), metadata: vi.fn() }));
vi.mock('../order.actions', () => ({ saveOrderAction: mocks.save, verifyOrderAction: mocks.verify, confirmOrderAction: mocks.confirm, loadOrderAction: mocks.load, loadOrderMetadataAction: mocks.metadata }));
import OrderWorkspace from './OrderWorkspace';

const page = <T,>(docs: T[]): OrderPage<T> => ({ docs, page: 1, totalDocs: docs.length, totalPages: 1, hasNextPage: false, hasPrevPage: false });
const metadata = { ok: true as const, metadata: { ...page([{ id: 1, versionKey: 'recipe:1:v1', name: 'Syntetyczny A' }]), options: [{ id: 1, versionKey: 'recipe:1:v1', name: 'Syntetyczny A' }], emptyMessage: null } };
function detail(input = b2bFixture()): OrderDetail {
  const head = { id: 1, orderKey: 'O', version: 1, actor: 1, createdAt: b2bNow, body: { schemaVersion: 1 as const, input } };
  return { orderKey: 'O', head, selectedRevision: head, headVerification: null, latestVerification: null, selectedVerification: null, confirmation: null, readOnly: false, confirmationPreview: null, revisions: page([{ id: 1, orderKey: 'O', version: 1, createdAt: b2bNow }]), verifications: page([]) };
}
function verified(order = detail()): OrderDetail {
  const snapshot = freezeVerification(order.head.body.input, b2bPublications, b2bNow);
  const check = { id: 2, orderKey: order.orderKey, sequence: 1, revisionId: order.head.id, actor: 1, createdAt: b2bNow, body: { schemaVersion: 1 as const, revisionDigest: 'a'.repeat(64), checks: snapshot.input.checks, note: '', snapshot } };
  return { ...order, headVerification: check, latestVerification: check, selectedVerification: check, confirmationPreview: { revisionId: order.head.id, verificationId: check.id, capacity: snapshot.capacity, requiredAcknowledgments: requiredAcknowledgments(snapshot.capacity) } };
}
function mount(order: OrderDetail | null = null) { return render(<OrderWorkspace initial={{ ok: true, order, recent: page([]) }} initialMetadata={metadata} />); }
function fill(label: string, value: string) { fireEvent.change(screen.getByLabelText(label), { target: { value } }); }
function click(name: string) { fireEvent.click(screen.getByRole('button', { name })); }
function intake() {
  for (const [label, value] of Object.entries({ 'Przestrzeń źródła': 'synthetic', 'Kontrahent w źródle': 'K', 'Numer przyjęcia / zamówienia źródłowego': 'K/123', 'Identyfikator kontrahenta': 'K', 'Nazwa kontrahenta': 'Syntetyczny K', 'Osoba kontaktowa': 'Kontakt testowy', 'Rola kontaktu': 'zakupy', 'E-mail': 'synthetic@example.invalid', 'Sposób realizacji': 'pickup', 'Instrukcje realizacji': 'Odbiór o terminie', 'Termin lokalny (z sekundami)': '2026-12-04T06:00:00', 'Strefa IANA': 'Europe/Warsaw', 'Offset UTC': '+01:00', 'Numer umowy': 'K', 'Wersja umowy': 'v1', 'Kontrahent umowy': 'K', 'Poświadczenie źródła warunków': 'Ręcznie przepisano K-v1', 'Obowiązuje od (ISO z offsetem)': '2026-12-01T00:00:00Z', 'Obowiązuje do (ISO z offsetem)': '2026-12-31T23:59:59Z', 'Granice okresu': 'closed', 'Zastosowanie okresu': 'deadline' })) fill(label, value);
  click('Dodaj warunki SKU');
  for (const [label, value] of Object.entries({ 'SKU umowy 1': 'A', 'Publikacja umowy 1': '1', 'Jednostka umowy 1': 'piece', 'Cena umowy PLN 1': '8', 'Waluta umowy 1': 'PLN', 'Podstawa ceny umowy 1': 'net', 'MOQ umowy 1': '20', 'Jednostka MOQ 1': 'piece', 'Agregacja MOQ 1': 'per-sku-order' })) fill(label, value);
  click('Dodaj pozycję');
  const row = (screen.getByLabelText('Warunki dla pozycji 1') as HTMLSelectElement).options[1].value;
  for (const [label, value] of Object.entries({ 'Warunki dla pozycji 1': row, 'SKU pozycji 1': 'B', 'Ilość pozycji 1': '10', 'Jednostka pozycji 1': 'piece', 'Cena pozycji PLN 1': '7', 'Waluta pozycji 1': 'PLN', 'Podstawa ceny pozycji 1': 'net' })) fill(label, value);
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.save.mockImplementation(async (command: SaveOrderCommand) => { const order = detail(command.input); return { ok: true, result: order.head, order }; });
  mocks.verify.mockImplementation(async (command: VerifyOrderCommand) => { const order = verified(detail({ ...b2bFixture(), checks: command.checks })); return { ok: true, result: order.headVerification, order }; });
  mocks.confirm.mockImplementation(async (command: ConfirmOrderCommand) => { const order = verified(); const confirmation = { id: 3, orderKey: 'O', revisionId: 1, verificationId: 2, actor: 1, createdAt: b2bNow, body: { schemaVersion: 1 as const, revisionDigest: 'a'.repeat(64), verificationDigest: 'b'.repeat(64), decision: command.decision, capacity: order.confirmationPreview!.capacity } }; return { ok: true, result: confirmation, order: { ...order, confirmation, readOnly: true } }; });
});
afterEach(cleanup);

it('submits actual typed intake, shows independent B/10/7 issues and allows corrected save/verify/confirm', async () => {
  mount(); intake();
  let saved: RawDraft;
  mocks.save.mockImplementation(async (command: SaveOrderCommand) => { saved = command.input; const order = detail(saved); return { ok: true, result: order.head, order }; });
  mocks.verify.mockImplementation(async (command: VerifyOrderCommand) => { const order = verified(detail({ ...saved, checks: command.checks })); return { ok: true, result: order.headVerification, order }; });
  click('Zapisz szkic'); await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
  expect(mocks.save.mock.calls[0][0].input.items[0]).toMatchObject({ sku: 'B', quantity: '10', unitPricePLN: '7' });
  click('Zapisz weryfikację'); await waitFor(() => expect(screen.getByText(/SKU nie odpowiada/)).toBeTruthy());
  const issues = screen.getAllByRole('link').map(link => link.textContent).join(' ');
  expect(issues).toMatch(/MOQ/); expect(issues).toMatch(/cen/i);
  fill('SKU pozycji 1', 'A'); fill('Ilość pozycji 1', '30'); fill('Cena pozycji PLN 1', '8');
  expect(screen.getByRole('button', { name: 'Zapisz weryfikację' }).matches(':disabled')).toBe(true);
  click('Zapisz szkic'); await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2));
  click('Zapisz weryfikację'); await waitFor(() => expect(screen.getByText('Warunki handlowe: poprawne')).toBeTruthy());
  fill('Uzasadnienie decyzji', 'Decyzja ręczna mimo braków');
  for (const box of screen.getAllByRole('checkbox', { name: /Przyjmuję.*(WRK|OPT|STK)/ })) fireEvent.click(box);
  click('Potwierdź zamówienie'); await waitFor(() => expect(mocks.confirm).toHaveBeenCalledTimes(1));
  expect(mocks.confirm.mock.calls[0][0].decision.acknowledgments).toHaveLength(3);
  await waitFor(() => expect(screen.getByText(/Potwierdzenie #3/)).toBeTruthy());
  expect(screen.queryByRole('button', { name: 'Zapisz szkic' })).toBeNull();
});
it('leaves price, MOQ and interpretations missing and renders source excerpts as escaped plain text', async () => {
  mount(); fill('Rodzaj źródła', 'email'); fill('Wybrany fragment źródła', '<script>alert(1)</script>');
  fill('Przestrzeń źródła', 'mail'); fill('Kontrahent w źródle', 'K'); fill('Numer przyjęcia / zamówienia źródłowego', 'M1');
  click('Dodaj warunki SKU'); click('Dodaj pozycję'); click('Zapisz szkic');
  await waitFor(() => expect(mocks.save).toHaveBeenCalled());
  expect(mocks.save.mock.calls[0][0].input.agreement).toMatchObject({ boundary: '', applicability: '', rows: [expect.objectContaining({ unitPricePLN: '', moq: '', aggregation: '' })] });
  cleanup(); const order = detail(); order.selectedRevision.body.input.source.excerpt = '<script>alert(1)</script>'; order.readOnly = true; mount(order);
  expect(screen.getByText('<script>alert(1)</script>')).toBeTruthy(); expect(document.querySelector('script')).toBeNull();
});
it('validates missing intake identity and links/focuses the actual field before any action', async () => {
  mount(); click('Zapisz szkic'); expect(mocks.save).not.toHaveBeenCalled(); expect(screen.getByRole('alert')).toBeTruthy();
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Przestrzeń źródła')));
  expect(screen.getByRole('link', { name: /Przestrzeń źródła/ }).getAttribute('href')).toBe(`#${document.activeElement!.id}`);
});
it('captures every sourced capacity field and optional saleable-mass values through controls', async () => {
  mount(detail());
  fireEvent.click(screen.getByRole('checkbox', { name: 'Podaj masę handlową dla warunków 1', hidden: true }));
  fill('Masa sztuki w g 1', '250'); fill('Źródło masy sztuki 1', 'karta-produktu'); fill('Wersja źródła masy sztuki 1', 'v2');
  fill('Stan WRK', 'limited');
  for (const [label, value] of Object.entries({ 'Podstawa WRK': 'Sprawdzenie ręczne', 'Źródło WRK': 'grafik-1', 'Wersja źródła WRK': 'v1', 'Sprawdzono (ISO z offsetem) WRK': b2bNow, 'Aktualne do (ISO z offsetem) WRK': '2026-12-05T00:00:00Z', 'Obejmowany termin (ISO z offsetem) WRK': '2026-12-04T05:00:00Z', 'Uwzględnione zobowiązania WRK': 'Istniejące 50 uwzględniono.' })) fill(label, value);
  fireEvent.click(screen.getByRole('checkbox', { name: /WRK: obejmuje pozycję 1/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /WRK: źródło jawnie/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Podaj pozostałą ilość WRK dla pozycji 1', hidden: true }));
  fill('Pozostała ilość WRK pozycji 1', '20'); fill('Jednostka pozostałej ilości WRK pozycji 1', 'piece');
  click('Zapisz szkic'); await waitFor(() => expect(mocks.save).toHaveBeenCalled());
  expect(mocks.save.mock.calls[0][0].input.agreement.rows[0].gramsPerPiece).toEqual({ grams: '250', sourceReference: 'karta-produktu', sourceVersion: 'v2' });
  click('Zapisz weryfikację'); await waitFor(() => expect(mocks.verify).toHaveBeenCalled());
  expect(mocks.verify.mock.calls[0][0].checks.WRK).toEqual({ state: 'limited', basis: 'Sprawdzenie ręczne', sourceReference: 'grafik-1', sourceVersion: 'v1', checkedAt: b2bNow, validUntil: '2026-12-05T00:00:00Z', deadline: '2026-12-04T05:00:00Z', lineIds: ['L1'], fullMix: true, accountedCommitments: 'Istniejące 50 uwzględniono.', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] });
});
it('shows persisted independent errors on reopen, with stable field anchors after removing a row', () => {
  const input = b2bFixture(); input.items[0] = { ...input.items[0], sku: 'B', quantity: '10', unitPricePLN: '7' };
  mount(verified(detail(input)));
  const link = screen.getByRole('link', { name: /SKU pozycji 1.*SKU nie odpowiada/ });
  expect(link.getAttribute('href')).toBe(`#${screen.getByLabelText('SKU pozycji 1').id}`);
  click('Dodaj pozycję'); const secondId = screen.getByLabelText('SKU pozycji 2').id; click('Usuń pozycję 1');
  expect(screen.getByLabelText('SKU pozycji 1').id).toBe(secondId);
});
it('distinguishes price, publication and MOQ errors for each agreement row', () => {
  const input = b2bFixture();
  input.agreement.rows.push({ ...input.agreement.rows[0], id: 'R2', sku: 'B' });
  for (const row of input.agreement.rows) { row.unitPricePLN = ''; row.publicationId = null; row.moq = ''; }
  mount(verified(detail(input)));
  for (const n of [1, 2]) {
    for (const [label, control] of [['Cena PLN', 'Cena umowy PLN'], ['Publikacja umowy', 'Publikacja umowy'], ['MOQ', 'MOQ umowy']]) {
      const link = screen.getByRole('link', { name: new RegExp(`^${label} ${n}:`) });
      const field = screen.getByLabelText(`${control} ${n}`);
      expect(link.getAttribute('href')).toBe(`#${field.id}`);
      fireEvent.click(link); expect(document.activeElement).toBe(field);
    }
  }
});
it('associates every displayed field error with the actual input, select and textarea', async () => {
  const order = detail();
  const issues = [
    { path: ['agreement', 'rows', 0, 'unitPricePLN'], code: 'price', message: 'Sprawdź cenę.' },
    { path: ['agreement', 'rows', 0, 'unitPricePLN'], code: 'currency', message: 'Sprawdź podstawę ceny.' },
    { path: ['agreement', 'rows', 0, 'publicationId'], code: 'publication', message: 'Wskaż publikację.' },
    { path: ['source', 'excerpt'], code: 'source', message: 'Sprawdź fragment źródła.' },
  ];
  mocks.save.mockResolvedValueOnce({ ok: false, category: 'validation', message: 'Sprawdź pola.', issues });
  mount(order); click('Zapisz szkic');
  await waitFor(() => expect(screen.getByText('Sprawdź pola.')).toBeTruthy());
  const ids: string[] = [];
  for (const [label, tag, messages] of [
    ['Cena umowy PLN 1', 'INPUT', ['Sprawdź cenę.', 'Sprawdź podstawę ceny.']],
    ['Publikacja umowy 1', 'SELECT', ['Wskaż publikację.']],
    ['Wybrany fragment źródła', 'TEXTAREA', ['Sprawdź fragment źródła.']],
  ] as const) {
    const control = screen.getByLabelText(label);
    expect(control.tagName).toBe(tag);
    expect(control.getAttribute('aria-invalid')).toBe('true');
    const descriptions = control.getAttribute('aria-describedby')!.split(' ');
    expect(descriptions).toHaveLength(messages.length);
    descriptions.forEach((id, index) => {
      expect(id).toBe(`${control.id}-error-${index + 1}`);
      expect(document.getElementById(id)?.textContent).toContain(messages[index]);
      ids.push(id);
    });
    expect(screen.getByRole(tag === 'SELECT' ? 'combobox' : 'textbox', { name: label })).toBe(control);
  }
  expect(new Set(ids).size).toBe(ids.length);
  const excerpt = screen.getByLabelText('Wybrany fragment źródła');
  expect(excerpt.closest('details')?.open).toBe(false);
  fireEvent.click(screen.getByRole('link', { name: /Wybrany fragment źródła: Sprawdź fragment/ }));
  expect(excerpt.closest('details')?.open).toBe(true);
  expect(document.activeElement).toBe(excerpt);
  fill('Cena umowy PLN 1', '9');
  expect(screen.queryByText('Sprawdź cenę.')).toBeNull();
  expect(screen.getByLabelText('Cena umowy PLN 1').hasAttribute('aria-describedby')).toBe(false);
  expect(screen.getByLabelText('Cena umowy PLN 1').getAttribute('aria-invalid')).not.toBe('true');
});
it('does not reassign saved row errors to a new row after removal', () => {
  const input = b2bFixture(); input.agreement.rows[0].unitPricePLN = '';
  mount(verified(detail(input)));
  const original = screen.getByLabelText('Cena umowy PLN 1');
  expect(original.getAttribute('aria-invalid')).toBe('true');
  const description = original.getAttribute('aria-describedby')!;
  click('Dodaj warunki SKU');
  const secondId = screen.getByLabelText('Cena umowy PLN 2').id;
  click('Usuń warunki SKU 1');
  const remaining = screen.getByLabelText('Cena umowy PLN 1');
  expect(remaining.id).toBe(secondId);
  expect(remaining.getAttribute('aria-invalid')).not.toBe('true');
  expect(document.getElementById(description)).toBeNull();
  expect(screen.queryByRole('link', { name: /^Cena PLN 1:/ })).toBeNull();
});
it('reads confirmed required qualifications from frozen capacity with Polish units and numbered SKU scope', () => {
  const input = b2bFixture();
  const lineId = 'c8f19a49-19d1-45b2-8229-49bc65806d13';
  const rowId = '64c1fa79-1b73-4b6a-9e10-dfb49772b960';
  input.items[0] = { ...input.items[0], id: lineId, contractRowId: rowId };
  input.agreement.rows[0].id = rowId;
  input.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', lineIds: [lineId], residuals: [{ lineId, quantity: '20', unit: 'piece' }] };
  input.checks.OPT = { ...b2bSupportedCheck(), lineIds: [lineId], fullMix: false };
  input.checks.STK = { ...b2bSupportedCheck(), lineIds: [lineId] };
  const order = verified(detail(input));
  const capacity = order.confirmationPreview!.capacity;
  const tokens = [...requiredAcknowledgments(capacity), 'f'.repeat(64)];
  order.confirmation = { id: 3, orderKey: 'O', revisionId: 1, verificationId: 2, actor: 1, createdAt: b2bNow, body: { schemaVersion: 1, revisionDigest: 'a'.repeat(64), verificationDigest: 'b'.repeat(64), decision: { intent: 'confirm', reason: 'Jawna decyzja', acknowledgments: tokens }, capacity } };
  order.head = { ...order.head, id: 4, body: { ...order.head.body, input: b2bFixture() } };
  order.readOnly = true; mount(order);
  expect(screen.getByText('Pozycja 1 (SKU A)', { selector: 'strong' })).toBeTruthy();
  expect(screen.getByText(/Wybrane warunki 1: SKU A.*sztuki.*MOQ 20 sztuki/)).toBeTruthy();
  const confirmation = screen.getByRole('heading', { name: 'Potwierdzenie #3' }).closest('section')!;
  const qualifications = within(confirmation).getByRole('heading', { name: 'Przyjęte wymagane kwalifikacje' }).closest('section')!;
  expect(qualifications.textContent).toContain('WRK: Ograniczenie');
  expect(qualifications.textContent).toContain('OPT: Zakres potwierdzony ręcznie');
  expect(qualifications.textContent).toContain('bez potwierdzenia pełnego zestawu');
  expect(qualifications.textContent).toContain('pozycje: 1 (SKU A)');
  expect(qualifications.textContent).not.toContain('STK:');
  expect(within(confirmation).getByText(/Najwyżej 20 sztuki dla pozycji 1 \(SKU A\)/)).toBeTruthy();
  for (const token of tokens) expect(confirmation.textContent).toContain(token);
  const primary = Array.from(confirmation.querySelectorAll('h3, h4, p, li')).filter(node => !node.closest('details')).map(node => node.textContent).join(' ');
  expect(primary).not.toMatch(/piece|[a-f0-9]{64}/);
  expect(primary).not.toContain(lineId); expect(primary).not.toContain(rowId);
  expect(document.body.textContent).toContain(lineId); expect(document.body.textContent).toContain(rowId);
});
it('keeps preview scope on saved head items while the operator edits local SKU and rows', () => {
  const input = b2bFixture();
  input.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] };
  mount(verified(detail(input)));
  const preview = screen.getByRole('group', { name: '7. Jawne potwierdzenie zobowiązania' });
  fill('SKU pozycji 1', 'B'); click('Dodaj pozycję'); click('Usuń pozycję 1');
  expect(within(preview).getByText(/Najwyżej 20 sztuki dla pozycji 1 \(SKU A\)/)).toBeTruthy();
  expect(preview.textContent).not.toContain('SKU B');
});
it('retains the selected publication when paging metadata and never rewrites contract fields', async () => {
  render(<OrderWorkspace initial={{ ok: true, order: detail(), recent: page([]) }} initialMetadata={{ ...metadata, metadata: { ...metadata.metadata, hasNextPage: true, totalPages: 2 } }} />);
  mocks.metadata.mockResolvedValueOnce({ ok: true, metadata: { ...metadata.metadata, page: 2, options: [{ id: 2, name: 'Publikacja druga', versionKey: 'P2' }] } });
  click('Następna strona publikacji'); await waitFor(() => expect(mocks.metadata).toHaveBeenCalledWith(2));
  await waitFor(() => expect((screen.getByLabelText('Publikacja umowy 1') as HTMLSelectElement).value).toBe('1'));
  fill('Podstawa ceny umowy 1', 'gross'); fill('Jednostka pozycji 1', 'kg'); click('Zapisz szkic');
  await waitFor(() => expect(mocks.save).toHaveBeenCalled());
  expect(mocks.save.mock.calls[0][0].input).toMatchObject({ agreement: { rows: [expect.objectContaining({ unitPricePLN: '8', basis: 'gross' })] }, items: [expect.objectContaining({ quantity: '30', unit: 'kg', basis: 'net' })] });
});
it('retains an explicit saved publication ID outside the first metadata page without manufacturing metadata', () => {
  const input = b2bFixture(); input.agreement.rows[0].publicationId = 101;
  mount(detail(input));
  expect((screen.getByLabelText('Publikacja umowy 1') as HTMLSelectElement).value).toBe('101');
  expect(screen.getByRole('option', { name: /Zapisany identyfikator #101/ })).toBeTruthy();
});
it('checks excerpt UTF-8 bytes before persistence and preserves the actual text on known errors', async () => {
  mount(detail()); fill('Wybrany fragment źródła', 'ą'.repeat(9000)); click('Zapisz szkic');
  expect(mocks.save).not.toHaveBeenCalled(); expect(screen.getByRole('alert').textContent).toContain('16 KiB');
  fill('Wybrany fragment źródła', 'Ważny fragment'); mocks.save.mockResolvedValueOnce({ ok: false, category: 'conflict', kind: 'state', appended: false, message: 'Stan zmieniony.' });
  click('Zapisz szkic'); await waitFor(() => expect(screen.getByText('Stan zmieniony.')).toBeTruthy());
  expect((screen.getByLabelText('Wybrany fragment źródła') as HTMLTextAreaElement).value).toBe('Ważny fragment');
});
it('resolves an ambiguous operation only by exact replay or explicit coherent history reload', async () => {
  mount(detail()); mocks.save.mockRejectedValueOnce(new Error('timeout')); click('Zapisz szkic');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Ponów dokładnie tę operację' })).toBeTruthy());
  const fresh = detail(); fresh.head.body.input.customer.name = 'Odczyt po zapisie'; mocks.load.mockResolvedValueOnce({ ok: true, order: fresh, recent: page([]) });
  click('Odczytaj historię i odrzuć lokalne zmiany'); await waitFor(() => expect(mocks.load).toHaveBeenCalledWith({ orderKey: 'O' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Ponów dokładnie tę operację' })).toBeNull());
  expect((screen.getByLabelText('Nazwa kontrahenta') as HTMLInputElement).value).toBe('Odczyt po zapisie');
});
it('keeps unsaved business edits separate from explicit current checks', async () => {
  mount(verified()); fill('Ilość pozycji 1', '20');
  expect(screen.getByRole('button', { name: 'Zapisz weryfikację' }).matches(':disabled')).toBe(true);
  expect(screen.getByRole('button', { name: 'Potwierdź zamówienie' }).matches(':disabled')).toBe(true);
  click('Odrzuć niezapisane zmiany'); fill('Stan WRK', 'failed'); fill('Podstawa WRK', 'Brak odczytu grafiku');
  expect(screen.getByRole('button', { name: 'Potwierdź zamówienie' }).matches(':disabled')).toBe(true);
  click('Zapisz weryfikację'); await waitFor(() => expect(mocks.verify).toHaveBeenCalled());
  expect(mocks.verify.mock.calls[0][0].checks.WRK).toEqual({ state: 'failed', basis: 'Brak odczytu grafiku' });
});
it('renders a scoped residual 20 without changing requested 30 or inventing capacity', () => {
  const input = b2bFixture(); input.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] }; mount(verified(detail(input)));
  expect(screen.getAllByText(/Wykonalność niezweryfikowana/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Najwyżej 20 sztuki.*pozycji 1 \(SKU A\)/).length).toBeGreaterThan(0);
  expect((screen.getByLabelText('Ilość pozycji 1') as HTMLInputElement).value).toBe('30');
});
it('refreshes qualification tokens after known no-append expiry and requires a fresh deliberate intent', async () => {
  const order = verified(); mount(order); fill('Uzasadnienie decyzji', 'Jawna decyzja');
  for (const box of screen.getAllByRole('checkbox', { name: /Przyjmuję/ })) fireEvent.click(box);
  mocks.confirm.mockResolvedValueOnce({ ok: false, category: 'conflict', kind: 'qualification', appended: false, message: 'Źródło wygasło.', capacity: { ...order.confirmationPreview!.capacity, checks: [{ kind: 'WRK', state: 'stale', lineIds: ['L1'], fullMix: false, reasons: ['Upłynął okres aktualności źródła.'] }] }, requiredAcknowledgments: ['c'.repeat(64)] });
  click('Potwierdź zamówienie'); await waitFor(() => expect(screen.getByText('Źródło wygasło.')).toBeTruthy());
  expect(screen.queryByText(/Potwierdzenie #/)).toBeNull(); expect(screen.getByRole('button', { name: 'Potwierdź zamówienie' }).matches(':disabled')).toBe(true);
  fireEvent.click(screen.getByRole('checkbox', { name: /Przyjmuję.*WRK/ })); click('Potwierdź zamówienie');
  await waitFor(() => expect(mocks.confirm).toHaveBeenCalledTimes(2));
  expect(mocks.confirm.mock.calls[1][0].requestKey).not.toBe(mocks.confirm.mock.calls[0][0].requestKey);
  expect(mocks.confirm.mock.calls[1][0].decision.acknowledgments).toEqual(['c'.repeat(64)]);
});
it.each(['save', 'verify', 'confirm'] as const)('retains the exact ambiguous %s intent, blocks edits and double clicks, retries unchanged', async kind => {
  mount(verified());
  if (kind === 'confirm') { fill('Uzasadnienie decyzji', 'Jawna decyzja'); for (const box of screen.getAllByRole('checkbox', { name: /Przyjmuję/ })) fireEvent.click(box); }
  let resolve: (value: object) => void = () => {};
  mocks[kind].mockImplementationOnce(() => new Promise(done => { resolve = done; })).mockResolvedValueOnce({ ok: false, category: 'denied', message: 'Brak dostępu.' });
  const label = { save: 'Zapisz szkic', verify: 'Zapisz weryfikację', confirm: 'Potwierdź zamówienie' }[kind];
  click(label); click(label); expect(mocks[kind]).toHaveBeenCalledTimes(1);
  await act(async () => resolve({ ok: false, category: 'unconfirmed', message: 'Odpowiedź nieznana.' }));
  expect(screen.getByLabelText('Nazwa kontrahenta').matches(':disabled')).toBe(true);
  click('Ponów dokładnie tę operację'); await waitFor(() => expect(mocks[kind]).toHaveBeenCalledTimes(2));
  expect(mocks[kind].mock.calls[1][0]).toEqual(mocks[kind].mock.calls[0][0]);
  expect(await screen.findByText('Brak dostępu.')).toBeTruthy();
});
it('uses globally latest verification as expected base even when head has no check', async () => {
  const order = verified(); order.head = { ...order.head, id: 4, version: 2 }; order.selectedRevision = order.head; order.headVerification = null; order.confirmationPreview = null; mount(order);
  click('Zapisz weryfikację'); await waitFor(() => expect(mocks.verify).toHaveBeenCalled());
  expect(mocks.verify.mock.calls[0][0]).toMatchObject({ revisionId: 4, expectedRevisionId: 4, expectedVerificationId: 2 });
});
it('shows full pinned values without mutation forms, preserving both selections across pages and reload', async () => {
  const order = verified(); order.readOnly = true; order.revisions.hasNextPage = true; order.verifications.hasNextPage = true;
  render(<OrderWorkspace initial={{ ok: true, order, recent: page([]) }} initialMetadata={metadata} selection={{ orderKey: 'O', revisionId: 1, verificationId: 2 }} />);
  expect(screen.queryByLabelText('Nazwa kontrahenta')).toBeNull(); expect(screen.getByText('synthetic@example.invalid')).toBeTruthy();
  const href = screen.getByRole('link', { name: 'Następna strona wersji' }).getAttribute('href')!;
  expect(href).toContain('revision=1'); expect(href).toContain('verification=2'); expect(href).toContain('revisionPage=2');
  mocks.load.mockResolvedValueOnce({ ok: true, order, recent: page([]) }); click('Odczytaj historię i odrzuć lokalne zmiany');
  await waitFor(() => expect(mocks.load).toHaveBeenCalledWith({ orderKey: 'O', revisionId: 1, verificationId: 2 }));
  expect(screen.queryByLabelText('Nazwa kontrahenta')).toBeNull();
});
it('ignores a completion after route unmount and synchronizes current projection after old replay', async () => {
  let resolve: (value: object) => void = () => {}; mocks.save.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const mounted = mount(detail()); click('Zapisz szkic'); mounted.unmount(); mount();
  await act(async () => resolve({ ok: true, result: detail().head, order: detail() }));
  expect((screen.getByLabelText('Nazwa kontrahenta') as HTMLInputElement).value).toBe('');
  cleanup(); mount(detail()); const current = detail(); current.head.body.input.customer.name = 'Aktualna projekcja';
  mocks.save.mockResolvedValueOnce({ ok: true, result: detail().head, order: current }); click('Zapisz szkic');
  await waitFor(() => expect((screen.getByLabelText('Nazwa kontrahenta') as HTMLInputElement).value).toBe('Aktualna projekcja'));
});
it('distinguishes denied, not-found, metadata empty and source failure', () => {
  for (const [category, message] of [['denied', 'Brak dostępu.'], ['not-found', 'Nie znaleziono historii.']] as const) {
    render(<OrderWorkspace initial={{ ok: false, category, message }} initialMetadata={metadata} />); expect(screen.getByRole('alert').textContent).toContain(message); expect(screen.queryByLabelText('Nazwa kontrahenta')).toBeNull(); cleanup();
  }
  render(<OrderWorkspace initial={{ ok: true, order: null, recent: page([]) }} initialMetadata={{ ok: true, metadata: { ...metadata.metadata, options: [], emptyMessage: 'Brak dostępnych publikacji' } }} />);
  expect(screen.getByText('Brak dostępnych publikacji')).toBeTruthy(); cleanup();
  render(<OrderWorkspace initial={{ ok: true, order: null, recent: page([]) }} initialMetadata={{ ok: false, category: 'source', message: 'Nie udało się odczytać źródła.' }} />);
  expect(screen.getByText('Nie udało się odczytać źródła.')).toBeTruthy();
});
