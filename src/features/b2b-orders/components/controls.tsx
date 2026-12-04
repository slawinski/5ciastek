import { createContext, useContext } from 'react';
import type { RawAgreementRow, RawDraft, RawItem } from '../schema';
import { InputField } from '@/components/InputField';

export const units = [['piece', 'sztuki'], ['g', 'g'], ['kg', 'kg']] as const;
export const bases = [['net', 'netto'], ['gross', 'brutto']] as const;
export const FieldErrors = createContext<Readonly<Record<string, string[]>>>({});
export const fieldId = (path: readonly (string | number)[]) => `b2b-${path.map(part => encodeURIComponent(String(part))).join('-')}`;
export function issueFieldId(path: (string | number)[], draft: RawDraft) {
  if (!path.length) return 'b2b-errors';
  const stable = [...path];
  if (stable[0] === 'items' && typeof stable[1] === 'number') stable[1] = draft.items[stable[1]]?.id ?? stable[1];
  if (stable[0] === 'agreement' && stable[1] === 'rows' && typeof stable[2] === 'number') stable[2] = draft.agreement.rows[stable[2]]?.id ?? stable[2];
  if (stable[0] === 'checks' && stable[2] === 'residuals' && typeof stable[3] === 'number') {
    const check = draft.checks[stable[1] as keyof RawDraft['checks']];
    if (check.state === 'supported' || check.state === 'limited') stable[3] = check.residuals[stable[3]]?.lineId ?? stable[3];
  }
  if (stable.at(-1) === 'id') stable.pop();
  return fieldId(stable);
}
export function issueLabel(path: (string | number)[]) {
  const field = String(path.at(-1));
  if (path[0] === 'items' && typeof path[1] === 'number') {
    const names: Record<string, string> = { sku: 'SKU pozycji', quantity: 'Ilość pozycji', unit: 'Jednostka pozycji', unitPricePLN: 'Cena pozycji PLN', currency: 'Waluta pozycji', basis: 'Podstawa ceny pozycji', contractRowId: 'Warunki dla pozycji' };
    return `${names[field] ?? 'Pozycja'} ${path[1] + 1}`;
  }
  const names: Record<string, string> = { source: 'Źródło', namespace: 'Przestrzeń źródła', customerReference: 'Kontrahent w źródle / umowie', orderReference: 'Numer przyjęcia / zamówienia źródłowego', excerpt: 'Wybrany fragment źródła', customer: 'Kontrahent', reference: 'Identyfikator / numer', name: 'Nazwa kontrahenta', contactName: 'Osoba kontaktowa', contactRole: 'Rola kontaktu', email: 'E-mail', phone: 'Telefon', local: 'Termin lokalny', zone: 'Strefa IANA', offset: 'Offset UTC', mode: 'Sposób realizacji', instructions: 'Instrukcje realizacji', agreement: 'Umowa', rows: 'Warunki SKU', sku: 'SKU umowy', publicationId: 'Publikacja umowy', unit: 'Jednostka', unitPricePLN: 'Cena PLN', currency: 'Waluta', basis: 'Podstawa', moq: 'MOQ', moqUnit: 'Jednostka MOQ', aggregation: 'Agregacja MOQ', boundary: 'Granice okresu', applicability: 'Zastosowanie okresu', validFrom: 'Obowiązuje od', validUntil: 'Aktualne / obowiązuje do', attestation: 'Poświadczenie źródła warunków', checks: 'Sprawdzenia zdolności', note: 'Notatka weryfikatora', reason: 'Uzasadnienie decyzji', items: 'Pozycje', deadline: 'Termin' };
  if (path[0] === 'agreement' && path[1] === 'rows' && typeof path[2] === 'number') return `${names[field] ?? 'Warunek'} ${path[2] + 1}`;
  return names[field] ?? 'Wskazane pole formularza';
}
/** Local form controls retain raw strings; only the server interprets commercial values. */
export function Field<T extends string>({ label, path, value, onChange, options, multiline = false, max = 128 }: {
  label: string; path: readonly (string | number)[]; value: T; onChange: (value: T) => void;
  options?: readonly (readonly [string, string])[]; multiline?: boolean; max?: number;
}) {
  const id = fieldId(path);
  const errors = useContext(FieldErrors)[id];
  const aria = { 'aria-invalid': errors?.length ? true : undefined, 'aria-describedby': errors?.join(' ') || undefined };
  if (options) return <div><label htmlFor={id}>{label}</label><select {...aria} id={id} name={id} value={value} onChange={event => onChange(event.target.value as T)}><option value="">— wybierz jawnie —</option>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></div>;
  if (multiline) return <div><label htmlFor={id}>{label}</label><textarea {...aria} id={id} name={id} value={value} maxLength={max} onChange={event => onChange(event.target.value as T)} /></div>;
  return <InputField {...aria} id={id} name={id} label={label} value={value} maxLength={max} onChange={event => onChange(event.target.value as T)} />;
}
export const newItem = (): RawItem => ({ id: crypto.randomUUID(), contractRowId: '', sku: '', quantity: '', unit: '', unitPricePLN: '', currency: '', basis: '' });
export const newAgreementRow = (): RawAgreementRow => ({ id: crypto.randomUUID(), sku: '', publicationId: null, unit: '', unitPricePLN: '', currency: '', basis: '', moq: '', moqUnit: '', aggregation: '', gramsPerPiece: null });
export const emptyDraft = (): RawDraft => ({
  source: { kind: 'form', namespace: '', customerReference: '', orderReference: '', documentReference: '', documentVersion: '', occurredAt: '', excerpt: '' },
  customer: { reference: '', name: '', contactName: '', contactRole: '', email: '', phone: '' },
  fulfillment: { mode: '', instructions: '' }, deadline: { local: '', zone: '', offset: '' }, items: [],
  agreement: { reference: '', version: '', customerReference: '', attestation: '', validFrom: '', validUntil: '', boundary: '', applicability: '', rows: [] },
  checks: { WRK: { state: 'missing', basis: '' }, OPT: { state: 'missing', basis: '' }, STK: { state: 'missing', basis: '' } },
});
