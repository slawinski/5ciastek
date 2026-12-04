import type { ReactNode } from 'react';
import type { OrderDetail } from '../read';
import type { CapacityResult } from '../capacity';
import type { RawItem } from '../schema';
import styles from './OrderWorkspace.module.css';
import { issueLabel } from './controls';

const labels: Record<string, string> = {
  source: 'Źródło', kind: 'Rodzaj', namespace: 'Przestrzeń źródła', customerReference: 'Kontrahent źródła / umowy', orderReference: 'Numer przyjęcia', documentReference: 'Dokument', documentVersion: 'Wersja dokumentu', occurredAt: 'Czas źródła', excerpt: 'Wybrany fragment źródła',
  customer: 'Kontrahent', reference: 'Identyfikator / numer', name: 'Nazwa', contactName: 'Osoba kontaktowa', contactRole: 'Rola kontaktu', email: 'E-mail', phone: 'Telefon', fulfillment: 'Realizacja', mode: 'Sposób realizacji', instructions: 'Instrukcje', deadline: 'Termin', local: 'Czas lokalny', zone: 'Strefa IANA', offset: 'Offset UTC', instant: 'Chwila UTC',
  items: 'Pozycje', id: 'Identyfikator', contractRowId: 'Warunki umowy', sku: 'SKU', quantity: 'Ilość', unit: 'Jednostka', unitPricePLN: 'Cena jednostkowa PLN', currency: 'Waluta', basis: 'Podstawa', agreement: 'Umowa', version: 'Wersja', attestation: 'Poświadczenie źródła', validFrom: 'Obowiązuje od', validUntil: 'Aktualne / obowiązuje do', boundary: 'Granice okresu', applicability: 'Zastosowanie okresu', rows: 'Warunki SKU', publicationId: 'Publikacja', moq: 'MOQ', moqUnit: 'Jednostka MOQ', aggregation: 'Agregacja MOQ', gramsPerPiece: 'Masa handlowa sztuki', grams: 'Gramy', sourceReference: 'Źródło', sourceVersion: 'Wersja źródła',
  checks: 'Sprawdzenia zdolności', state: 'Stan', checkedAt: 'Sprawdzono', lineIds: 'Zakres pozycji', fullMix: 'Pełny zestaw', accountedCommitments: 'Uwzględnione zobowiązania', residuals: 'Pozostałe ilości', lineId: 'Pozycja', unitPriceGrosz: 'Cena jednostkowa w groszach', publication: 'Zamrożona publikacja', versionKey: 'Klucz wersji', code: 'Kod',
};
const values: Record<string, string> = { form: 'Formularz', email: 'E-mail', 'manual-source': 'Inne źródło', pickup: 'Odbiór', delivery: 'Dostawa', piece: 'sztuki', net: 'netto', gross: 'brutto', closed: 'Oba końce włącznie', deadline: 'Według terminu realizacji', 'per-sku-order': 'Per SKU w zamówieniu', missing: 'Brak danych', unverified: 'Niezweryfikowane', failed: 'Błąd źródła', stale: 'Nieaktualne', supported: 'Zakres potwierdzony ręcznie', limited: 'Ograniczenie' };
type EvidenceValue = string | number | boolean | null | EvidenceValue[] | { [key: string]: EvidenceValue };
function Fields({ value, field }: { value: EvidenceValue; field?: string }): ReactNode {
  if (value === null || value === '') return <span>Nie podano</span>;
  if (typeof value === 'boolean') return <span>{value ? 'Tak' : 'Nie'}</span>;
  if (typeof value !== 'object') return <span className={styles.plain}>{field && ['kind', 'mode', 'unit', 'moqUnit', 'basis', 'boundary', 'applicability', 'aggregation', 'state'].includes(field) ? values[String(value)] ?? String(value) : String(value)}</span>;
  if (Array.isArray(value)) return value.length ? <ol>{value.map((item, index) => <li key={index}><Fields value={item} /></li>)}</ol> : <span>Brak</span>;
  return <dl className={styles.evidence}>{Object.entries(value).map(([key, item]) => <div key={key}><dt>{labels[key] ?? key}</dt><dd><Fields value={item} field={key} /></dd></div>)}</dl>;
}
function lineReference(lineId: string, items: RawItem[]) {
  const index = items.findIndex(item => item.id === lineId);
  return index < 0 ? '—' : `${index + 1} (SKU ${items[index].sku || '—'})`;
}
function CapacityChecks({ checks, items }: { checks: CapacityResult['checks']; items: RawItem[] }) {
  return <ul>{checks.map(check => <li key={check.kind}><strong>{check.kind}: {values[check.state]}</strong> — {check.fullMix ? 'pełny zestaw' : 'bez potwierdzenia pełnego zestawu'}; pozycje: {check.lineIds.map(id => lineReference(id, items)).join(', ') || 'brak wskazanego zakresu'}{check.reasons.map((reason, index) => <p key={index}>{reason}</p>)}</li>)}</ul>;
}
export function CapacityEvidence({ capacity, items }: { capacity: CapacityResult; items: RawItem[] }) {
  return <section className={styles.notice}><h3>{capacity.label}</h3><p>Ocena na {capacity.evaluatedAt}. To ręczne źródła, nie rezerwacja ani automatyczna optymalizacja.</p>
    <CapacityChecks checks={capacity.checks} items={items} />
    {capacity.bounds.map(bound => <p key={bound.lineId}>Najwyżej {bound.maximum} {values[bound.unit] ?? bound.unit} dla pozycji {lineReference(bound.lineId, items)} ({bound.sources.join(', ')}). {bound.exceeded ? 'Zamówiona ilość przekracza ten zakres.' : 'Granica tylko we wskazanym zakresie.'} Dotychczasowe zobowiązania pozostają bez zmian.</p>)}
    <details><summary>Techniczne identyfikatory zakresu</summary>{capacity.checks.map(check => <p key={check.kind}>{check.kind}: {check.lineIds.join(', ') || 'brak wskazanego zakresu'}</p>)}{capacity.bounds.map(bound => <p key={bound.lineId}>{bound.lineId}: {bound.maximum} {values[bound.unit] ?? bound.unit} ({bound.sources.join(', ')})</p>)}</details>
  </section>;
}
/** Frozen saved evidence is never replaced with current source metadata. */
export default function OrderEvidence({ order }: { order: OrderDetail }) {
  const revision = order.selectedRevision, verification = order.selectedVerification;
  const confirmation = order.confirmation?.revisionId === revision.id && (!verification || order.confirmation.verificationId === verification.id) ? order.confirmation : null;
  const input = revision.body.input;
  return <section className={styles.section}><h3>Zapisana wersja v{revision.version} (#{revision.id})</h3><p>Autor #{revision.actor} · {revision.createdAt}. Zapis szkicu nie potwierdza zamówienia.</p>
    <p>Umowa {input.agreement.reference || '—'} / {input.agreement.version || '—'} · kontrahent {input.customer.reference || '—'} · termin {input.deadline.local || '—'} ({input.deadline.zone || '—'}, {input.deadline.offset || '—'}).</p>
    <p>Obowiązywanie: {input.agreement.validFrom || 'nie podano'} → {input.agreement.validUntil || 'nie podano'} · {values[input.agreement.boundary] ?? 'granice niepodane / nieobsługiwane'} · {values[input.agreement.applicability] ?? 'zastosowanie niepodane / nieobsługiwane'}.</p>
    <ul>{input.items.map(item => {
      const rows = input.agreement.rows.filter(row => row.id === item.contractRowId), row = rows.length === 1 ? rows[0] : null;
      return <li key={item.id}><strong>Pozycja {lineReference(item.id, input.items)}</strong>: zamówiono SKU {item.sku || '—'}, {item.quantity || '—'} {values[item.unit] ?? (item.unit || '—')} po {item.unitPricePLN || 'nie podano'} {item.currency || 'waluta niepodana'} {values[item.basis] ?? 'podstawa niepodana'}.
        {row ? <p>Wybrane warunki {input.agreement.rows.indexOf(row) + 1}: SKU {row.sku || '—'} · cena {row.unitPricePLN || 'nie podano'} {row.currency || 'waluta niepodana'} {values[row.basis] ?? 'podstawa niepodana'} / {values[row.unit] ?? (row.unit || 'jednostka niepodana')} · MOQ {row.moq || 'nie podano'} {values[row.moqUnit] ?? (row.moqUnit || 'jednostka niepodana')} · {values[row.aggregation] ?? 'agregacja niepodana / nieobsługiwana'}.</p> : <p>Brak jednoznacznego przypisania warunków umowy.</p>}
      </li>;
    })}</ul>
    <details open={order.readOnly}><summary>Pełne zapisane dane źródła, klienta, pozycji i umowy</summary><Fields value={revision.body.input} /></details>
    {verification && <section><h3>Weryfikacja #{verification.id}</h3><p>Autor #{verification.actor} · {verification.createdAt} · wersja #{verification.revisionId}</p><p>Warunki handlowe: { { passed: 'poprawne', failed: 'błędy', unsupported: 'nieobsługiwana interpretacja' }[verification.body.snapshot.commercial.status] }</p>
      {order.readOnly && <ul>{verification.body.snapshot.commercial.issues.map((issue, index) => <li key={index}>{issueLabel(issue.path)}: {issue.message}</li>)}</ul>}
      {verification.body.snapshot.publicationEvidence.status === 'failed' && <p role="alert">Nie udało się odczytać źródła publikacji.</p>}
      <details open={order.readOnly}><summary>Sprawdzenia i zamrożone wartości weryfikacji</summary><p>Notatka: {verification.body.note || 'Nie podano'}</p><Fields value={verification.body.checks} />{verification.body.snapshot.commercial.normalized && <Fields value={verification.body.snapshot.commercial.normalized} />}</details>
      <CapacityEvidence capacity={verification.body.snapshot.capacity} items={verification.body.snapshot.input.items} />
    </section>}
    {confirmation && <section><h3>Potwierdzenie #{confirmation.id}</h3><p>Autor #{confirmation.actor} · {confirmation.createdAt} · wersja #{confirmation.revisionId} · weryfikacja #{confirmation.verificationId}</p><p>Uzasadnienie: {confirmation.body.decision.reason}</p>
      <section><h4>Przyjęte wymagane kwalifikacje</h4>{confirmation.body.capacity.checks.some(check => check.state !== 'supported' || !check.fullMix) ? <CapacityChecks checks={confirmation.body.capacity.checks.filter(check => check.state !== 'supported' || !check.fullMix)} items={input.items} /> : <p>Brak wymaganych kwalifikacji</p>}</section>
      <details><summary>Techniczne tokeny potwierdzenia</summary><ul>{confirmation.body.decision.acknowledgments.map((token, index) => <li key={index}>{token}</li>)}</ul></details>
      <CapacityEvidence capacity={confirmation.body.capacity} items={input.items} /></section>}
  </section>;
}
