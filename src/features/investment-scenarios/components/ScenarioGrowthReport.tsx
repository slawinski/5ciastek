import { rangeMetrics } from '../../economics-investment/growth';
import type { PinnedGrowthRun } from '../comparison';
import { growthCaseLabels, type SavedGrowthInput } from '../schema-growth';
import { growthCashLabels, growthFamilies, growthLabels } from './ScenarioGrowthInputs';
import { scenarioInputLabels, type FormValue } from './ScenarioInputs';
import styles from './ScenarioWorkspace.module.css';

type GrowthReport = PinnedGrowthRun['body']['output'];
type Bucket = GrowthReport['economics']['cases'][number]['months'][number];
export const metricLabels = {
  revenue: 'Przychód należny', grossMargin: 'Marża brutto', contribution: 'Wkład kontrybucyjny', operatingResult: 'Wynik operacyjny', opex: 'OPEX (poniesiony)',
  capex: 'CAPEX', receipts: 'Wpływy', paidOpex: 'Zapłacony OPEX', cashBalance: 'Saldo okresu', cumulativeCash: 'Saldo skumulowane', breakEven: 'Próg rentowności',
  grossCost: 'Koszt marży brutto', variableCost: 'Koszty zmienne', fixedCost: 'Koszty stałe', deposit: 'Kaucja', initialStock: 'Zapas początkowy', replenishment: 'Odtworzenie zapasu',
  ownerNet: 'Dochód netto właściciela', ownerEconomicValue: 'Wartość pracy właściciela', ownerCharges: 'Obciążenia właściciela', ownerWithdrawals: 'Wypłaty właściciela', ownerTaxes: 'Podatki właściciela', recurringCash: 'Powtarzalna gotówka',
};
export const feasibilityLabels = { feasible: 'Wykonalny technologicznie', unverified: 'Wykonalność technologiczna niezweryfikowana', infeasible: 'Niewykonalny technologicznie w podanym zakresie' };
const scopes = { schedule: 'Harmonogram', production: 'Produkcja', stock: 'Zapasy', family: 'Rodzina wariantu', service: 'Obsługa', payment: 'Płatności' };
const recoveryLabels = { unverified: 'Nie wyznaczono', 'no-capex': 'Brak CAPEX w horyzoncie', recovered: 'Odzyskano w horyzoncie', 'not-recovered': 'Nie odzyskano w horyzoncie' };
const timing = { undated: 'Brak daty', 'after-horizon': 'Po horyzoncie — nie wliczono', 'in-horizon': 'W horyzoncie' };
const unitLabels: Record<string, string> = { 'PLN/piece': 'PLN/szt.', 'PLN/batch': 'PLN/partię', 'PLN/person-hour': 'PLN/osobogodz.', piece: 'szt.' };
const pln = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });
const decimal = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 9 });
export const localDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('.') : date;
export const localPeriod = ({ start, end }: { start: string; end: string }) => `${localDate(start)} – ${localDate(end)}`;
// Intl accepts exact decimal strings; the project's TS lib has only number/bigint overloads.
const formatDecimal = (formatter: Intl.NumberFormat, value: string) => (formatter.format as (value: string | number) => string)(value);
export const amountText = (value: string | null, unit = 'PLN') => value === null ? 'Brak danych' : unit === 'PLN' ? formatDecimal(pln, value) : `${formatDecimal(decimal, value)} ${unitLabels[unit] ?? unit}`;
export const periodTitle = (period: Bucket['period']) => `${period.key === 'opening' ? 'Okres otwarcia' : 'Miesiąc operacyjny'} · ${localPeriod(period)}${period.key !== 'opening' && period.partial ? ' (niepełny)' : ''}`;

/** Large frozen reports should not mount thousands of hidden ledger and source rows. */
export function GrowthDetails({ summary, children }: { summary: string; children: () => ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <details onToggle={event => setExpanded(event.currentTarget.open)}><summary>{summary}</summary>{expanded && children()}</details>;
}

function Reasons({ rows }: { rows: { inputId: string; reason: string }[] }) {
  return rows.length > 0 && <ul>{rows.map((row, i) => <li key={i}>{row.reason} ({row.inputId})</li>)}</ul>;
}
export function GrowthMetricValue({ row }: { row: { value: string | null; status: string; unit: string; knownSubtotal: string | null; reasons: { inputId: string; reason: string }[]; inputIds?: string[] } | null }) {
  if (!row || row.status === 'not-applicable') return <>Nie dotyczy / brak okresu</>;
  if (row.status === 'no-finite-solution') return <>Brak skończonego progu<Reasons rows={row.reasons} /></>;
  return <>
    {row.status === 'qualified' ? amountText(row.value, row.unit) : <>Nie wyznaczono{row.knownSubtotal !== null && <> · podsumowanie znanych pozycji: {amountText(row.knownSubtotal, row.unit)}</>}</>}
    <Reasons rows={row.reasons} />
    {!!row.inputIds?.length && <small> · Podstawa: {row.inputIds.join(', ')}</small>}
  </>;
}

export function GrowthQualification({ report, input }: { report: GrowthReport; input: SavedGrowthInput }) {
  const { feasibility, process } = report;
  const roles = input.input.operational.resources.filter(row => row.kind === 'role');
  return <>
    <p><strong>{feasibilityLabels[feasibility.status]}</strong></p>
    <p>Ocena dotyczy podanego harmonogramu i przydziałów, nie popytu ani wyniku finansowego.</p>
    <h5>Godziny w tygodniu wzorcowym według roli</h5>
    {roles.length ? <ul>{roles.map(role => <li key={role.id}>{role.name}: wymagane (znany nakład) {decimal.format((process.laborMinutes[role.id] ?? 0) / 60)} godz. / dostępne {Object.hasOwn(process.availablePersonMinutes, role.id) ? `${decimal.format(process.availablePersonMinutes[role.id] / 60)} godz.` : 'brak danych'}</li>)}</ul> : <p>Brak ról w tygodniu wzorcowym.</p>}
    {feasibility.cases.map(row => <details key={row.kind}>
      <summary>{growthCaseLabels[row.kind]} · {feasibilityLabels[row.status]}</summary>
      {row.reasons.length > 0 && <ul>{row.reasons.map((item, index) => <li key={index}>{scopes[item.scope]} · {item.status === 'infeasible' ? 'Naruszone ograniczenie' : 'Brak potwierdzenia'} · {item.date ? `${localDate(item.date)} · ` : ''}{item.detail} ({item.identity})</li>)}</ul>}
      <h5>Planowana sprzedaż i gotowe sztuki</h5>
      {row.sales.length ? <ul>{row.sales.map(sale => <li key={sale.saleId}>{localDate(sale.date)}{sale.dueBy ? `, do ${sale.dueBy}` : ', brak godziny'} · {sale.productId} / {sale.channel} · plan: {amountText(sale.plannedUnits, 'piece')} · gotowe: {amountText(sale.readyUnits, 'piece')} ({sale.saleId})</li>)}</ul> : <p>Nie podano pozycji sprzedaży.</p>}
    </details>)}
  </>;
}

export function GrowthBasis({ input }: { input: SavedGrowthInput['input'] }) {
  const { baseline, growth } = input;
  return <p>Podstawa odniesienia: {baseline.description} ({baseline.id}, wersja {baseline.version}, {localPeriod(baseline.period)}) · źródło: {baseline.source}. Horyzont: {localPeriod(growth.horizon)} · od {localDate(growth.horizon.operatingStart)} operacyjnie · PLN {growth.taxBasis === 'gross' ? 'brutto' : 'netto'}.</p>;
}

function Sources({ value }: { value: FormValue }) {
  if (value === null) return <>Brak danych</>;
  if (Array.isArray(value)) return value.length ? <ol>{value.map((item, i) => <li key={i}><Sources value={item} /></li>)}</ol> : <>Brak pozycji</>;
  if (typeof value !== 'object') return <>{typeof value === 'boolean' ? value ? 'Tak' : 'Nie' : localDate(String(value))}</>;
  if ('status' in value && 'unit' in value) return value.status === 'missing'
    ? <>Brak danych ({String(value.unit)}) — {String(value.reason)}</>
    : <>{value.status === 'measured' ? 'Pomiar' : 'Estymacja'}: {amountText(String(value.value), String(value.unit))} · źródło: {String(value.source)} · data: {localDate(String(value.date))} · wersja: {String(value.version)} · okres: {String(value.period)} · kontekst: {String(value.context)}{value.observationRef && ` · obserwacja: ${value.observationRef}`}</>;
  return <dl className={styles.sourceList}>{Object.entries(value).map(([field, item]) => <div key={field}><dt>{growthLabels[field] ?? scenarioInputLabels[field] ?? field}</dt><dd><Sources value={item} /></dd></div>)}</dl>;
}

export function ScenarioGrowthReport({ report, input, runId, revisionNumber, changed = false, unsaved = false, showQualification = true }: {
  report: GrowthReport; input: SavedGrowthInput; runId: number; revisionNumber: number; changed?: boolean; unsaved?: boolean; showQualification?: boolean;
}) {
  const { economics } = report;
  const week = Object.fromEntries(Object.entries(input.input.operational).filter(([field]) => !['schemaVersion', 'finance', 'investment', 'month'].includes(field)));
  return <article aria-label="Raport zapisanego przebiegu rozwoju" className={styles.report}>
    <h3>Raport rozwoju · wersja {revisionNumber} · przebieg {runId}</h3>
    <p>{unsaved ? 'Wynik dawnych wejść — formularz zawiera niezapisane zmiany.' : changed ? 'Wynik wcześniejszej zapisanej wersji — nie dotyczy bieżącej wersji formularza.' : 'Wynik zapisanej wersji.'} Silnik: {report.engineVersion}.</p>
    <h4>{input.input.name} · {growthFamilies[input.input.family.kind]}</h4>
    <GrowthBasis input={input.input} />
    {showQualification && <GrowthQualification input={input} report={report} />}
    <h4>Ekonomia trzech przypadków</h4>
    {economics.cases.map(row => <GrowthDetails key={row.kind} summary={`Ekonomia: ${growthCaseLabels[row.kind]}`}>{() => <>
      <p>Uzasadnienie: {row.rationale}</p>
      {[row.opening, ...row.months].map(bucket => bucket && <details key={bucket.period.key}>
        <summary>{periodTitle(bucket.period)}</summary>
        <dl className={styles.metricList}>{(Object.keys(metricLabels) as (keyof typeof metricLabels)[]).map(field => <div key={field}><dt>{metricLabels[field]}</dt><dd><GrowthMetricValue row={bucket[field]} /></dd></div>)}</dl>
        <p>Cel 6 000 PLN netto: {bucket.ownerNetTarget === 'met' ? 'osiągnięty' : bucket.ownerNetTarget === 'not-met' ? 'nieosiągnięty' : 'niepotwierdzony'}.</p>
        {bucket.repeatability && <><p>Powtarzalność: {bucket.repeatability.status === 'qualified' ? 'potwierdzona na podanej podstawie' : 'niezweryfikowana'}.</p><Reasons rows={bucket.repeatability.reasons} /></>}
        <details><summary>Wkład na jednostkę</summary><dl className={styles.metricList}>{Object.entries({ perPiece: 'Na sztukę', perBatch: 'Na partię', perPersonHour: 'Na osobogodzinę', perBottleneckMinute: 'Na minutę wąskiego gardła' }).map(([field, label]) => <div key={field}><dt>{label}</dt><dd><GrowthMetricValue row={bucket.ratios[field as keyof Bucket['ratios']]} /></dd></div>)}</dl></details>
      </details>)}
      <details><summary>Należności, koszty, płatności i alokacja pracy</summary>
        <h5>Pozycje należne lub poniesione</h5><ul>{row.accruals.map(line => <li key={line.id}>{localDate(line.date)} · {line.id} · {line.kind === 'sale' ? 'Sprzedaż' : 'Koszt'}: {amountText(line.amount)} · pozostało do rozliczenia: {amountText(line.unsettled)}{line.settlementIds.length > 0 && ` · płatności: ${line.settlementIds.join(', ')}`}</li>)}</ul>
        <h5>Płatności i inne przepływy</h5><ul>{row.payments.map(line => <li key={line.id}>{line.date ? localDate(line.date) : 'Brak daty'} · {line.id} · {line.kind === 'receipt' ? 'Wpływ' : line.kind === 'opex' ? 'Zapłacony OPEX' : growthCashLabels[line.kind]}: {amountText(line.signedAmount)} · {timing[line.timing]}{line.accrualId && ` · pozycja: ${line.accrualId}`}</li>)}</ul>
        <Reasons rows={row.cashTiming} />
        <h5>Alokacja pracy</h5><ul>{row.labor.map(line => <li key={line.costId}>{line.costId} · {line.roleId ?? 'brak roli'} · {line.basis === 'roster' ? 'Obsada' : line.basis === 'allocated-time' ? 'Przydzielony czas' : 'Brak podstawy'} · {amountText(line.amount)} · {line.status === 'qualified' ? 'zweryfikowana' : 'niezweryfikowana'}<Reasons rows={line.reasons} />{line.allocations.length > 0 && <ul>{line.allocations.map(item => <li key={item.productId}>{item.productId}: {amountText(item.amount)} / {amountText(item.personMinutes, 'osobomin')}</li>)}</ul>}</li>)}</ul>
      </details>
      <details><summary>Skumulowany odzysk CAPEX</summary>
        <p>{recoveryLabels[row.recovery.status]}{row.recovery.date && `: ${localDate(row.recovery.date)}`}. Dotyczy wyłącznie badanego horyzontu, nie oznacza trwałego zwrotu.</p>
        {row.recovery.finalCapexDate && <p>Ostatni CAPEX: {localDate(row.recovery.finalCapexDate)}.</p>}
        {row.recovery.laterDropDate && <p>Późniejszy spadek poniżej zera: {localDate(row.recovery.laterDropDate)}.</p>}
        <Reasons rows={row.recovery.reasons} />
        <ul>{row.recovery.daily.map(day => <li key={day.date}>{localDate(day.date)} · znane saldo dnia {amountText(day.knownCashBalance)} · skumulowane {amountText(day.cumulativeCash)} ({day.inputIds.join(', ')})</li>)}</ul>
      </details>
    </>}</GrowthDetails>)}
    <GrowthDetails summary="Zakres wyników z założeń (nie przedział ufności)">{() => <>
      {economics.ranges.map(({ period, metrics }) => <details key={period.key}><summary>{periodTitle(period)}</summary><dl className={styles.metricList}>{rangeMetrics.map(field => {
        const row = metrics[field];
        return <div key={field}><dt>{metricLabels[field]}</dt><dd>{row?.status === 'qualified' ? `${amountText(row.min)} – ${amountText(row.max)}` : 'Nie wyznaczono'}{row && <Reasons rows={row.reasons} />}</dd></div>;
      })}</dl></details>)}
    </>}</GrowthDetails>
    <GrowthDetails summary={`Zapisane wejścia i źródła: ${input.input.name}`}>{() => <>
      <h5>Publikacje receptur</h5><ul>{input.publications.map(row => <li key={row.productId}>{row.productId}: {row.snapshot.name} · {row.versionKey} (ID {row.publicationId})</li>)}</ul>
      <details><summary>Rodzina: {growthFamilies[input.input.family.kind]}</summary><Sources value={input.input.family} /></details>
      <details><summary>Tydzień, zapasy i źródła procesu</summary><Sources value={week} /></details>
      <details><summary>Kalendarz i uzgodnienia zapasu</summary><Sources value={input.input.growth.calendar} /></details>
      {input.input.growth.cases.map(({ kind, ...row }) => <details key={kind}><summary>Źródła: {growthCaseLabels[kind]}</summary><Sources value={row} /></details>)}
    </>}</GrowthDetails>
  </article>;
}
import { useState, type ReactNode } from 'react';
