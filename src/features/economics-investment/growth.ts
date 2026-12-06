import { z } from 'zod';
import { MAX_GROWTH_OPERATING_MONTHS, type GrowthCase, type ScenarioGrowthInput } from '../investment-scenarios/schema-growth';
import { keySchema, textSchema, type Evidence } from '../investment-scenarios/values';
import type { Rational } from '../recipes/precision';
import { allocatePool } from './allocation';
import { add, ceil, compare, decimal, divide, money, ratio, subtract, times } from './money';
import type { evaluateMonth } from './month';

type GrowthInput = Pick<ScenarioGrowthInput, 'baseline' | 'growth'> & { operational: Pick<ScenarioGrowthInput['operational'], 'openingWip'> };
type Horizon = GrowthInput['growth']['horizon'];
type Period = { key: string; start: string; end: string; partial: boolean };
type Reason = { inputId: string; reason: string };
type Amount = { id: string; value: Rational | null };
type Sale = GrowthCase['sales'][number] & Amount;
type FlowKind = GrowthCase['cash'][number]['kind'] | 'receipt' | 'opex';
type DatedFlow = Amount & { date: string; kind: FlowKind };
type MonthQualification = Pick<NonNullable<ReturnType<typeof evaluateMonth>>, 'period' | 'repeatability' | 'boundaryStock' | 'ledger'>;
type Cost = GrowthCase['costs'][number] & Amount;

/** Server-derived evidence for an exact case, date slice and incremental basis; never pass opening-mode totals. */
export interface GrowthPeriodEvidence {
  caseKind: GrowthCase['kind'];
  period: Pick<Period, 'start' | 'end'>;
  baselineId: string;
  baselineVersion: string;
  taxBasis: GrowthInput['growth']['taxBasis'];
  denominators?: { batches?: Evidence; personMinutes?: Evidence; bottleneckMinutes?: Evidence };
  laborTime?: { costId: string; personMinutes: Evidence; hourlyRate?: Evidence }[];
  workingCapital?: { report: MonthQualification; preparationCosts: { expenseId: string; costId: string }[] };
  /** Net is an independently sourced whole-business owner amount, never an incremental cash delta. */
  owner?: { economicValue?: Evidence; charges?: Evidence; net?: Evidence };
}
const zero = ratio(0n);
const sum = (values: Rational[]) => values.reduce(add, zero);
const exact = (value: Rational) => ({ numerator: String(value.numerator), denominator: String(value.denominator) });
const fromExact = (value: ReturnType<typeof exact>) => ratio(BigInt(value.numerator), BigInt(value.denominator));
const readAmount = (row: Evidence) => row.status === 'missing' ? null : decimal(row.value);
const show = (value: Rational | null) => value === null ? null : money(value);
const scopedAmount = (row: Evidence | undefined, unit: string, period: Period) => row && row.status !== 'missing' && row.unit === unit &&
  row.period === (period.partial ? `${period.start}/${period.end}` : period.key) ? readAmount(row) : null;
const ids = (rows: Amount[]) => rows.map(row => row.id);
const unknown = (rows: Amount[]): Reason[] => rows.filter(row => row.value === null).map(row => ({ inputId: row.id, reason: 'Brak kwoty źródłowej.' }));
const total = (rows: Amount[]) => sum(rows.map(row => row.value ?? zero));

function metric(known: Rational, inputIds: string[], reasons: Reason[] = [], unit = 'PLN') {
  return { status: reasons.length ? 'unverified' as const : 'qualified' as const,
    value: reasons.length ? null : money(known), exact: reasons.length ? null : exact(known), knownSubtotal: money(known), unit, inputIds, reasons };
}

const gap = (inputId: string, reason: string): Reason => ({ inputId, reason });
const samePeriod = (a: Pick<Period, 'start' | 'end'>, b: Pick<Period, 'start' | 'end'>) => a.start === b.start && a.end === b.end;

function breakEvenRevenue(basis: GrowthCase['breakEven'], earned: Sale[], fixed: Amount[], variable: Amount[]) {
  const costIds = ids([...fixed, ...variable]);
  const inputIds = ['breakEven', ...costIds, ...(basis.kind === 'constant-ratio' ? ids(earned) : [])];
  const unavailable = (reasons: Reason[], status: 'unverified' | 'no-finite-solution' = 'unverified') =>
    ({ status, value: null, exact: null, knownSubtotal: null, unit: 'PLN', inputIds, reasons });
  const problems = unknown([...fixed, ...variable]);
  if (!fixed.length) problems.push(gap('fixedCost', 'Brak jawnego budżetu stałego, w tym potwierdzonego zera.'));
  if (basis.evidence.status === 'missing') problems.push(gap('breakEven', basis.evidence.reason));
  if (problems.length) return unavailable(problems);
  const required = (value: Rational) => metric(ratio(ceil(times(value, ratio(100n))), 100n), inputIds);
  const fixedTotal = total(fixed);
  if (basis.kind === 'all-fixed') {
    return variable.some(row => row.value?.numerator !== 0n) ? unavailable([gap('breakEven', 'Pozycje zmienne są sprzeczne z podstawą wyłącznie stałą.')]) : required(fixedTotal);
  }
  // The declared shares describe sold pieces per SKU/channel, not capacity or revenue shares.
  const mixKey = (row: { productId: string; channel: string }) => JSON.stringify([row.productId, row.channel]);
  const byMix = new Map<string, Rational>();
  const shares = basis.mix.map(part => readAmount(part.share));
  const units = earned.map(row => readAmount(row.units));
  const sold = sum(units.map(value => value ?? zero));
  const revenue = total(earned);
  earned.forEach((row, i) => byMix.set(mixKey(row), add(byMix.get(mixKey(row)) ?? zero, units[i] ?? zero)));
  if (!variable.length || revenue.numerator <= 0n || unknown(earned).length || units.some(value => value === null) || shares.some(value => value === null) ||
      compare(sum(shares.map(value => value ?? zero)), ratio(1n)) !== 0n ||
      basis.mix.some((part, i) => compare(times(shares[i] ?? zero, sold), byMix.get(mixKey(part)) ?? zero) !== 0n)) {
    return unavailable([gap('breakEven', 'Brak dodatniego przychodu, jawnych kosztów zmiennych lub uzgodnionego miksu sprzedaży.')]);
  }
  const contribution = subtract(revenue, total(variable));
  if (fixedTotal.numerator === 0n && contribution.numerator >= 0n) return required(zero);
  if (contribution.numerator <= 0n) return unavailable([gap('breakEven', 'Niedodatnia stopa wkładu.')], fixedTotal.numerator > 0n ? 'no-finite-solution' : 'unverified');
  return required(divide(times(fixedTotal, revenue), contribution));
}

function periods({ start, operatingStart, end }: Horizon): Period[] {
  // UTC is only a Gregorian calendar utility here; cash uses local date strings, never instants.
  const previous = new Date(`${operatingStart}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  const opening = start < operatingStart ? [{ key: 'opening', start, end: previous.toISOString().slice(0, 10), partial: false }] : [];
  const months: Period[] = [];
  for (let cursor = new Date(`${operatingStart.slice(0, 7)}-01T00:00:00Z`);;) {
    const first = cursor.toISOString().slice(0, 10);
    if (months.length === MAX_GROWTH_OPERATING_MONTHS) throw new RangeError(`Horyzont przekracza ${MAX_GROWTH_OPERATING_MONTHS} miesięcy operacyjnych.`);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    const last = new Date(cursor.valueOf() - 86400000).toISOString().slice(0, 10);
    if (first > end) break;
    months.push({ key: first.slice(0, 7), start: first < operatingStart ? operatingStart : first, end: last > end ? end : last, partial: first < operatingStart || last > end });
    if (last >= end) break;
  }
  return [...opening, ...months];
}

function recover(dated: DatedFlow[], hasCapexEvidence: boolean, problems: Reason[]): {
  status: 'unverified' | 'no-capex' | 'recovered' | 'not-recovered'; finalCapexDate: string | null;
  date: string | null; laterDropDate: string | null; reasons: Reason[];
  daily: { date: string; inputIds: string[]; knownCashBalance: string; cumulativeCash: string }[];
} {
  const days = new Map<string, { balance: Rational; ids: string[] }>();
  let finalCapexDate: string | null = null;
  for (const row of dated) {
    if (row.kind === 'capex' && row.value?.numerator && (!finalCapexDate || row.date > finalCapexDate)) finalCapexDate = row.date;
    const day = days.get(row.date) ?? { balance: zero, ids: [] };
    day.balance = add(day.balance, row.value ?? zero);
    day.ids.push(row.id); days.set(row.date, day);
  }
  let running = zero;
  let date: string | null = null;
  let laterDropDate: string | null = null;
  const daily = [...days].sort(([a], [b]) => a.localeCompare(b)).map(([day, value]) => {
    running = add(running, value.balance);
    if (finalCapexDate && day >= finalCapexDate) {
      if (!date && running.numerator >= 0n) date = day;
      else if (date && !laterDropDate && running.numerator < 0n) laterDropDate = day;
    }
    return { date: day, inputIds: value.ids, knownCashBalance: money(value.balance), cumulativeCash: money(running) };
  });
  const reasons = hasCapexEvidence ? problems : [...problems, gap('capex', 'Brak jawnego nakładu lub źródłowego zera.')];
  const status = !hasCapexEvidence ? 'unverified' : !finalCapexDate ? 'no-capex' : reasons.length ? 'unverified' : date ? 'recovered' : 'not-recovered';
  return { status, finalCapexDate, date: status === 'recovered' ? date : null, laterDropDate: status === 'recovered' ? laterDropDate : null, daily,
    reasons: status === 'unverified' ? reasons : [] };
}

function laborAllocation(cost: Cost, period: Period, selection?: GrowthCase['labor'][number], source?: GrowthPeriodEvidence['laborTime']) {
  const candidates = source?.filter(row => row.costId === cost.id) ?? [];
  const time = candidates.length === 1 ? candidates[0] : undefined;
  const minutes = scopedAmount(time?.personMinutes, 'person-min', period);
  const rate = scopedAmount(time?.hourlyRate, 'PLN/person-hour', period);
  const shares = selection?.allocations.map(row => row.share.status === 'missing' ? null : row.share.value) ?? [];
  const pool = allocatePool(minutes, cost.value, shares.map(share => share ?? '0'));
  const reasons = [
    ...(!selection || !pool.reconciled || shares.some(share => share === null) ? [gap(cost.id, 'Brak pełnej alokacji kosztu pracy.')] : []),
    ...(cost.value === null ? unknown([cost]) : []),
    ...(selection?.basis === 'allocated-time' && (!minutes || !rate || !cost.value || compare(times(divide(minutes, ratio(60n)), rate), cost.value) !== 0n)
      ? [gap(cost.id, 'Koszt pracy nie odpowiada źródłowemu czasowi i stawce badanego okresu.')] : []),
  ];
  return { costId: cost.id, roleId: selection?.roleId ?? null, basis: selection?.basis ?? null,
    amount: show(cost.value), status: reasons.length ? 'unverified' as const : 'qualified' as const, reasons,
    allocations: selection?.allocations.map((row, i) => ({ productId: row.productId,
      personMinutes: shares[i] === null ? null : show(pool.allocations[i].quantity), amount: shares[i] === null ? null : show(pool.allocations[i].amount) })) ?? [] };
}

function reconcileWip(wip: GrowthInput['operational']['openingWip'], incurred: Cost[], period: Period, bridge?: GrowthPeriodEvidence['workingCapital']): Reason[] {
  if (!wip.length && !bridge) return [];
  if (!bridge || period.partial || bridge.report.period !== period.key || bridge.report.repeatability.status !== 'qualified') {
    return [gap(wip[0]?.id ?? period.key, 'Brak kwalifikowanego uzgodnienia zapasu, WIP i przygotowania dla badanego okresu.')];
  }
  const { report, preparationCosts } = bridge;
  const reasons: Reason[] = [];
  const expenseIds = new Set<string>(); const costIds = new Set<string>();
  for (const link of preparationCosts) {
    const source = report.ledger.filter(row => row.expenseId === link.expenseId);
    const cost = incurred.find(row => row.id === link.costId);
    // The existing month owner supplies qualified stock and preparation, never a cost to add again.
    if (expenseIds.has(link.expenseId) || costIds.has(link.costId) || source.length !== 1 || source[0].amount === null ||
      !cost?.value || show(cost.value) !== source[0].amount || (!cost.settlements.length && cost.value.numerator > 0n) ||
      cost.settlements.some(row => row.date === null || row.amount.status === 'missing')) {
      reasons.push(gap(link.costId, 'Nieuzgodniony lub powtórzony koszt albo termin płatności za odtworzenie.'));
    }
    expenseIds.add(link.expenseId); costIds.add(link.costId);
  }
  for (const row of wip) {
    const boundary = report.boundaryStock.find(stock => (stock.itemId === `wip:${row.id}` || stock.sourceParts.includes(row.id)) && stock.unit === row.quantity.unit);
    if (!boundary || compare(decimal(boundary.opening), decimal(row.quantity.value)) !== 0n ||
      (compare(decimal(boundary.closing), decimal(boundary.opening)) < 0n && !boundary.sourceParts.some(id => costIds.has(id) || expenseIds.has(id)))) {
      reasons.push(gap(row.id, 'Brak powiązania WIP lub kosztu odtworzenia z przypiętym tygodniem.'));
    }
  }
  return reasons;
}

function calculateCase(input: GrowthCase, { growth, operational, baseline }: GrowthInput, buckets: Period[], evidence: readonly GrowthPeriodEvidence[]) {
  const { horizon, calendar } = growth;
  const sales = input.sales.map(row => {
    const units = readAmount(row.units); const price = readAmount(row.unitPrice);
    return { ...row, value: units && price ? times(units, price) : null };
  });
  const costs = input.costs.map(row => ({ ...row, value: readAmount(row.amount) }));
  const accruals = [...sales, ...costs];
  const payments = [
    ...sales.flatMap(row => row.settlements.map(part => ({ ...part, value: readAmount(part.amount), accrualId: row.id, kind: 'receipt' as const }))),
    ...costs.flatMap(row => row.settlements.map(part => ({ ...part, value: readAmount(part.amount), accrualId: row.id, kind: 'opex' as const }))),
    ...input.cash.map(row => ({ ...row, value: readAmount(row.amount), accrualId: row.reversesId ?? null })),
  ];
  type Payment = typeof payments[number];
  const signed = (row: Payment) => row.kind === 'receipt' || row.kind === 'other-in' || row.kind === 'cost-reversal' ? row.value : row.value && subtract(zero, row.value);
  const undated = payments.filter(row => row.date === null && row.value?.numerator !== 0n);
  const undatedKinds = new Set(undated.map(row => row.kind));
  const settlementGaps = accruals.flatMap(row => {
    const accounted = [row.unsettled, ...row.settlements.map(part => part.amount)].map(readAmount);
    return row.value === null || accounted.some(part => part === null) || compare(sum(accounted.map(value => value ?? zero)), row.value) !== 0n
      ? [gap(row.id, 'Brak pełnego uzgodnienia rozliczenia pozycji.')] : [];
  });
  // An unexplained amount or an undated nonzero payment could affect any bucket.
  const timingGaps = [...settlementGaps, ...undated.map(row => gap(row.id, 'Brak daty przepływu.'))];
  const salesByPeriod = new Map<string, typeof sales>();
  const costsByPeriod = new Map<string, typeof costs>();
  const cashByPeriod = new Map<string, Payment[]>();
  function group<T extends { date: string | null }>(rows: T[], target: Map<string, T[]>) {
    for (const row of rows) {
      if (row.date === null || row.date > horizon.end) continue;
      const key = row.date < horizon.operatingStart ? 'opening' : row.date.slice(0, 7);
      const bucket = target.get(key) ?? [];
      bucket.push(row); target.set(key, bucket);
    }
  }
  group(sales, salesByPeriod); group(costs, costsByPeriod); group(payments, cashByPeriod);
  const calendarByPeriod = new Map<string, typeof calendar>();
  group(calendar, calendarByPeriod);
  const laborByCost = new Map(input.labor.map(row => [row.costId, row]));
  const labor: ReturnType<typeof laborAllocation>[] = [];
  const caseEvidence = evidence.filter(row => row.caseKind === input.kind && row.baselineId === baseline.id && row.baselineVersion === baseline.version && row.taxBasis === growth.taxBasis);
  let cumulative = zero;
  const priorCashPeriods: string[] = [];
  const cumulativeReasons: Reason[] = [];
  const recoveryCostGaps: Reason[] = [];
  // Store timing gaps that cannot be assigned to a date once, rather than copying them into every bucket.
  const cashTimingRef = timingGaps.length ? [gap('cashTiming', 'Nieuzgodnione terminy lub rozliczenia przypadku; zob. pozycje gotówki przypadku.')] : [];
  const reports = buckets.map(period => {
    const earned = salesByPeriod.get(period.key) ?? [];
    const incurred = costsByPeriod.get(period.key) ?? [];
    const dated = cashByPeriod.get(period.key) ?? [];
    const fixed = incurred.filter(row => row.behavior === 'fixed');
    const variable = incurred.filter(row => row.behavior === 'variable');
    const gross = incurred.filter(row => row.grossCost);
    const earnedIds = ids(earned);
    const revenue = total(earned);
    const contribution = subtract(revenue, total(variable));
    const revenueReasons = unknown(earned);
    const contributionReasons = [...revenueReasons, ...unknown(variable)];
    const operatingReasons = [...contributionReasons, ...unknown(fixed)];
    const contributionIds = [...earnedIds, ...ids(variable)];
    const per = (denominator: Rational | null, unit: string, inputIds: string[]) => metric(
      denominator && denominator.numerator > 0n ? divide(contribution, denominator) : zero,
      [...contributionIds, ...inputIds], [...contributionReasons, ...(denominator && denominator.numerator > 0n ? [] : [gap(unit, 'Brak dodatniego mianownika na tej samej podstawie.')])], unit);
    const quantities = earned.map(row => readAmount(row.units));
    const matching = caseEvidence.filter(row => samePeriod(row.period, period));
    const support = matching.length === 1 ? matching[0] : undefined;
    const laborRows = incurred.filter(row => row.category === 'labor').map(row => laborAllocation(row, period, laborByCost.get(row.id), support?.laborTime));
    labor.push(...laborRows);
    const denominators = support?.denominators;
    const personMinutes = scopedAmount(denominators?.personMinutes, 'person-min', period);
    const profiles = calendarByPeriod.get(period.key) ?? [];
    const profileDates = new Set(profiles.map(profile => profile.date));
    const boundaryReasons = period.key === 'opening' ? [] : [
      ...(!profiles.length ? [gap(period.key, 'Brak jawnego kalendarza powtarzania.')] : []),
      ...earned.filter(row => !profileDates.has(row.date)).map(row => gap(row.id, 'Brak kalendarza dnia sprzedaży.')),
      ...profiles.flatMap(row => [
        ...(!row.profileDate || row.evidence.status === 'missing' ? [gap(row.date, 'Brak źródłowego mapowania do tygodnia.')] : []),
        ...(['openingWip', 'closingWip', 'replenishment', 'outsidePeriodWork'] as const).flatMap(field =>
          row[field].status === 'missing' ? [gap(`${row.date}:${field}`, 'Brak uzgodnienia zapasu, WIP lub pracy poza okresem.')] : []),
      ]),
      ...reconcileWip(operational.openingWip, incurred, period, support?.workingCapital),
      ...laborRows.flatMap(row => row.reasons),
    ];
    const cashBalance = total(dated.map(row => ({ id: row.id, value: signed(row) })));
    cumulative = add(cumulative, cashBalance);
    if (dated.length) priorCashPeriods.push(period.key);
    const cashReasons = unknown(dated);
    if (cashReasons.length) cumulativeReasons.push(gap(period.key, 'Brak kwoty przepływu w tym okresie.'));
    const breakEven = period.key === 'opening' ? null : breakEvenRevenue(input.breakEven, earned, fixed, variable);
    const flow = (kind: Payment['kind']) => {
      const rows = dated.filter(row => row.kind === kind);
      return metric(total(rows), ids(rows), [...unknown(rows), ...(undatedKinds.has(kind) ? cashTimingRef : [])]);
    };
    const missingMaterialCosts = (['rent', 'seller'] as const).flatMap(category => incurred.some(row => row.category === category && row.value !== null)
      ? [] : [gap(category, category === 'rent' ? 'Brak jawnego kosztu najmu.' : 'Brak jawnego kosztu sprzedawcy.')]);
    if (period.key !== 'opening') recoveryCostGaps.push(...missingMaterialCosts.map(row => gap(`${period.key}:${row.inputId}`, row.reason)));
    const ownerCharges = scopedAmount(support?.owner?.charges, 'PLN', period);
    const ownerEconomicValue = scopedAmount(support?.owner?.economicValue, 'PLN', period);
    const ownerNet = scopedAmount(support?.owner?.net, 'PLN', period);
    const ownerReasons = [...operatingReasons, ...missingMaterialCosts,
      ...(ownerCharges ? [] : [gap('ownerCharges', 'Brak uzgodnionych podatków i składek właściciela.')]),
      ...(ownerNet ? [] : [gap('ownerNet', 'Gotówka wariantu nie potwierdza dochodu netto właściciela.')])];
    const recurring = dated.filter(row => row.kind !== 'capex' && row.kind !== 'deposit' && row.kind !== 'initial-stock');
    const repeatabilityReasons = [...boundaryReasons, ...operatingReasons, ...cashReasons, ...cashTimingRef];
    return { period, breakEven, support: support ?? null,
      repeatability: period.key === 'opening' ? null : { status: repeatabilityReasons.length ? 'unverified' as const : 'qualified' as const,
        inputIds: [...profileDates, ...operational.openingWip.map(row => row.id), ...(support?.workingCapital?.preparationCosts.map(row => row.costId) ?? [])], reasons: repeatabilityReasons },
      revenue: metric(revenue, earnedIds, revenueReasons),
      grossCost: metric(total(gross), ids(gross), unknown(gross)),
      grossMargin: metric(subtract(revenue, total(gross)), [...earnedIds, ...ids(gross)], [...revenueReasons, ...unknown(gross)]),
      variableCost: metric(total(variable), ids(variable), unknown(variable)),
      fixedCost: metric(total(fixed), ids(fixed), unknown(fixed)),
      contribution: metric(contribution, contributionIds, contributionReasons),
      operatingResult: metric(subtract(contribution, total(fixed)), [...contributionIds, ...ids(fixed)], operatingReasons),
      opex: metric(total(incurred), ids(incurred), unknown(incurred)),
      ownerNet: metric(ownerNet ?? zero, ['ownerNet', 'ownerCharges', ...ids(incurred)], ownerReasons),
      ownerNetTarget: ownerReasons.length || !ownerNet || period.partial || period.key === 'opening' ? 'unverified' as const :
        compare(ownerNet, decimal('6000')) >= 0n ? 'met' as const : 'not-met' as const,
      ownerCharges: metric(ownerCharges ?? zero, ['ownerCharges'], ownerCharges ? [] : ownerReasons.filter(row => row.inputId === 'ownerCharges')),
      ownerEconomicValue: metric(ownerEconomicValue ?? zero, ['ownerEconomicValue'], ownerEconomicValue ? [] : [gap('ownerEconomicValue', 'Brak źródłowej wartości ekonomicznej pracy właściciela.')]),
      recurringCash: period.key === 'opening' ? null : metric(total(recurring.map(row => ({ id: row.id, value: signed(row) }))), ids(recurring),
        [...repeatabilityReasons, ...missingMaterialCosts, ...(period.partial ? [gap(period.key, 'Niepełny miesiąc nie potwierdza miesięcznej nadwyżki.')] : [])]),
      ratios: { perPiece: per(quantities.some(value => value === null) ? null : sum(quantities.map(value => value ?? zero)), 'PLN/piece', earnedIds),
        perBatch: per(scopedAmount(denominators?.batches, 'batch', period), 'PLN/batch', ['batches']),
        perPersonHour: per(personMinutes && divide(personMinutes, ratio(60n)), 'PLN/person-hour', ['personMinutes']),
        perBottleneckMinute: per(scopedAmount(denominators?.bottleneckMinutes, 'min', period), 'PLN/min', ['bottleneckMinutes']) },
      receipts: flow('receipt'), paidOpex: flow('opex'), capex: flow('capex'), deposit: flow('deposit'), initialStock: flow('initial-stock'),
      replenishment: flow('replenishment'), ownerWithdrawals: flow('owner-withdrawal'), ownerTaxes: flow('owner-tax'),
      cashBalance: metric(cashBalance, ids(dated), [...cashReasons, ...cashTimingRef]),
      cumulativeCash: metric(cumulative, [...priorCashPeriods], [...cumulativeReasons, ...cashTimingRef]),
    };
  });
  const inHorizon: DatedFlow[] = payments.flatMap(row => row.date !== null && row.date <= horizon.end ? [{ ...row, date: row.date, value: signed(row) }] : []);
  const scheduledCapex = payments.filter(row => row.kind === 'capex');
  const capexKnown = scheduledCapex.length > 0 && scheduledCapex.every(row => row.date !== null && row.date > horizon.end ||
    row.value !== null && (row.date !== null || row.value.numerator === 0n));
  const recovery = recover(inHorizon, capexKnown, [...recoveryCostGaps, ...cashTimingRef, ...unknown(inHorizon), ...reports.flatMap(row => row.repeatability?.reasons ?? [])]);
  return { kind: input.kind, rationale: input.rationale, drivers: input.drivers,
    opening: reports.find(row => row.period.key === 'opening') ?? null,
    months: reports.filter(row => row.period.key !== 'opening'),
    accruals: accruals.map(row => ({ id: row.id, kind: 'units' in row ? 'sale' as const : 'cost' as const, date: row.date,
      amount: show(row.value), unsettled: show(readAmount(row.unsettled)), settlementIds: row.settlements.map(part => part.id) })),
    payments: payments.map(row => ({ id: row.id, accrualId: row.accrualId, kind: row.kind, date: row.date, signedAmount: show(signed(row)),
      timing: row.date === null ? 'undated' : row.date > horizon.end ? 'after-horizon' : 'in-horizon' as const })),
    cashTiming: timingGaps, recovery, labor,
  };
}

export const rangeMetrics = ['revenue', 'grossMargin', 'contribution', 'operatingResult', 'opex', 'capex', 'receipts', 'paidOpex', 'cashBalance', 'cumulativeCash', 'breakEven'] as const;
type GrowthMetric = typeof rangeMetrics[number];
type CaseReport = ReturnType<typeof calculateCase>;
type BucketReport = CaseReport['months'][number];

function rangeFor(rows: (BucketReport | null)[], field: GrowthMetric, driverReasons: Reason[]) {
  const metrics = rows.map(row => row?.[field]);
  const problems = [...driverReasons, ...metrics.flatMap(row => row?.exact ? [] : row?.reasons.length ? row.reasons : [gap(field, 'Brak porównywalnego wyniku w co najmniej jednym przypadku.')])];
  const inputIds = [...new Set(metrics.flatMap(row => row?.inputIds ?? []))];
  if (problems.length) return { status: 'unverified' as const, min: null, max: null, exact: null, inputIds, reasons: problems };
  const values = metrics.flatMap(row => row?.exact ? [fromExact(row.exact)] : []).sort((a, b) => compare(a, b) < 0n ? -1 : compare(a, b) > 0n ? 1 : 0);
  const min = values[0]; const max = values[values.length - 1];
  return { status: 'qualified' as const, min: money(min), max: money(max), exact: { min: exact(min), max: exact(max) }, inputIds, reasons: [] };
}

function driverBounds(cases: CaseReport[]) {
  // IDs identify the same assumption across cases; global case rationale lives on the case itself.
  const units = new Map(cases.find(row => row.kind === 'base')?.drivers.map(row => [row.id, row.assumption.unit]));
  return cases.flatMap(row => [
    ...(!units.size || row.drivers.length !== units.size ? [gap(row.kind, 'Brak wspólnego zestawu założeń trzech przypadków.')] : []),
    ...row.drivers.flatMap(driver => driver.assumption.status === 'missing' || units.get(driver.id) !== driver.assumption.unit
      ? [gap(`${row.kind}:${driver.id}`, 'Brak źródłowej wartości lub zgodnej jednostki założenia.')] : []),
  ]);
}

/** Use validated U1 inputs. No operational or opening-budget totals are added implicitly. */
export function evaluateGrowthEconomics(input: GrowthInput, evidence: readonly GrowthPeriodEvidence[] = []) {
  const { baseline, growth } = input;
  const { currency, taxBasis, horizon } = growth;
  const buckets = periods(horizon);
  const cases = growth.cases.map(row => calculateCase(row, input, buckets, evidence));
  const drivers = driverBounds(cases);
  const ranges = buckets.map((period, i) => {
    const aligned = cases.map(row => period.key === 'opening' ? row.opening : row.months[i - (buckets[0].key === 'opening' ? 1 : 0)]);
    const metrics = Object.fromEntries(rangeMetrics.map(field => [field, rangeFor(aligned, field, drivers)])) as Record<GrowthMetric, ReturnType<typeof rangeFor>>;
    return { period, metrics };
  });
  return { basis: { baseline, currency, taxBasis }, horizon, cases, rangeKind: 'assumptions-only' as const, ranges };
}

export type GrowthEconomicsReport = ReturnType<typeof evaluateGrowthEconomics>;

const date = z.string().date();
const datePeriod = z.strictObject({ start: date, end: date });
export const growthObservationSchema = z.strictObject({
  caseKind: z.enum(['pessimistic', 'base', 'optimistic']), metric: z.enum(rangeMetrics), period: datePeriod,
  basis: z.strictObject({ baseline: z.strictObject({ id: keySchema, version: keySchema, period: datePeriod }), currency: z.literal('PLN'), taxBasis: z.enum(['gross', 'net']) }),
  unit: keySchema, value: z.string().max(40).regex(/^-?\d+(?:\.\d{1,9})?$/).nullable(), source: textSchema,
  measuredAt: date, classification: z.enum(['actual', 'synthetic']),
});
export type GrowthObservation = z.infer<typeof growthObservationSchema>;

/** Compare only after the caller has reauthorized and validated the pinned report. No observation is stored. */
export function compareGrowthObservation(report: GrowthEconomicsReport, observation: GrowthObservation) {
  const fail = (reason: string) => ({ status: 'unverified' as const, reason, delta: null, inRange: null });
  const parsed = growthObservationSchema.safeParse(observation);
  if (!parsed.success) return fail('Brak poprawnego źródła lub podstawy obserwacji.');
  const { basis, caseKind, metric, period, measuredAt, source, classification, value, unit } = parsed.data;
  const pinned = report.basis.baseline;
  if (basis.currency !== report.basis.currency || basis.taxBasis !== report.basis.taxBasis || basis.baseline.id !== pinned.id ||
      basis.baseline.version !== pinned.version || !samePeriod(basis.baseline.period, pinned.period) || measuredAt <= period.end || value === null) {
    return fail('Niezgodna podstawa, data lub brak wartości obserwacji.');
  }
  const forecast = report.cases.find(row => row.kind === caseKind);
  const bucket = forecast && [forecast.opening, ...forecast.months].find(row => row && samePeriod(row.period, period));
  const estimate = bucket?.[metric];
  if (!estimate?.exact || estimate.unit !== unit) return fail('Brak kwalifikowanej prognozy dla tej miary, jednostki i okresu.');
  const range = report.ranges.find(row => samePeriod(row.period, period))?.metrics[metric];
  const observed = decimal(value);
  return { status: 'compared' as const, classification, source, measuredAt, caseKind, metric, period, unit, forecast: estimate.value, observed: money(observed),
    delta: money(subtract(observed, fromExact(estimate.exact))),
    inRange: range?.exact ? compare(observed, fromExact(range.exact.min)) >= 0n && compare(observed, fromExact(range.exact.max)) <= 0n : null };
}
