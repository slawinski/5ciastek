import { z } from 'zod';
import { publicationSnapshotSchema } from './schema';
import { scenarioV2Schema } from './schema-v2';
import { evidenceSchema, keySchema, known, textSchema, type Evidence } from './values';
import { add, compare, decimal, times, ratio } from '../economics-investment/money';

const date = z.string().date();
export const MAX_GROWTH_OPERATING_MONTHS = 120;
export const ENGINE_V3 = 'investment-scenario/3' as const;
const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const units = ['piece', 'person', 'person-min', 'min', 'day', 'g', 'kg', 'PLN', 'PLN/piece', 'PLN/person-hour', '%', 'ratio', 'batch'] as const;
const evidence = <U extends typeof units[number]>(unit: U) => evidenceSchema.refine(row => row.unit === unit, `Wymagana jednostka: ${unit}.`);
const whole = (unit: 'piece' | 'person') => evidence(unit).refine(row => row.status === 'missing' || /^\d+$/.test(row.value), 'Wymagana liczba całkowita.');
const money = evidence('PLN');
const pieces = whole('piece');
const minutes = evidence('min');
const day = evidence('day');
const rowList = <T extends z.ZodType>(schema: T, max = 2000) => z.array(schema).max(max);
const ids = rowList(keySchema, 200);
const exact = (row: Evidence) => row.status !== 'missing' && /^\d+(?:\.\d+)?$/.test(row.value) ? decimal(row.value) : null;
const windowFields = { start: clock, end: clock, evidence: day };
const serviceWindow = z.strictObject(windowFields).refine(row => row.start <= row.end, 'Okno obsługi nie może przechodzić przez północ.');

export const growthCaseLabels = { pessimistic: 'Pesymistyczny', base: 'Bazowy', optimistic: 'Optymistyczny' } as const;
const caseKind = z.enum(['pessimistic', 'base', 'optimistic']);
const familySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('additional-person'), roleId: keySchema, headcount: whole('person'), skills: day, availability: day, operationIds: ids }),
  z.strictObject({ kind: z.literal('additional-shift'), roleIds: ids, handoff: day, overnightCoverage: day,
    shifts: rowList(z.strictObject({ id: keySchema, date, ...windowFields }), 366) }),
  z.strictObject({ kind: z.literal('mixer'), resourceId: keySchema, model: textSchema, setupMinutes: minutes, cleaningMinutes: minutes, operationIds: ids }),
  z.strictObject({ kind: z.literal('retarder'), resourceId: keySchema, handoff: day, technologicalWindowMinutes: minutes, operationIds: ids }),
  z.strictObject({ kind: z.literal('oven'), resourceId: keySchema, chamber: textSchema, turnaroundMinutes: minutes, operationIds: ids }),
  z.strictObject({ kind: z.literal('second-store'), channel: keySchema, roleId: keySchema, transferMinutes: minutes, transferWindow: serviceWindow, staffedSalesCapacity: pieces }),
  z.strictObject({ kind: z.literal('b2b-growth'), channel: keySchema, orderCapacity: pieces, packingCapacity: pieces, dispatchCapacity: pieces, dispatchWindow: serviceWindow, paymentTerms: day }),
]);

const settlement = z.strictObject({ id: keySchema, date: date.nullable(), amount: money });
const accrual = { id: keySchema, date, settlements: rowList(settlement, 200), unsettled: money };
const saleSchema = z.strictObject({ ...accrual, productId: keySchema, channel: keySchema, units: pieces,
  unitPrice: evidence('PLN/piece'), dueBy: clock.nullable(), allocations: rowList(z.strictObject({ lotId: keySchema, units: pieces }), 200),
});

function validateGrowth({ baseline, operational, growth, family }: z.infer<typeof growthEnvelope>, ctx: z.RefinementCtx) {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  const unique = (values: string[], path: (string | number)[]) => {
    if (new Set(values).size !== values.length) issue(path, 'Powtórzona tożsamość.');
  };
  const { start, operatingStart, end } = growth.horizon;
  if (start > operatingStart || operatingStart > end) issue(['growth', 'horizon'], 'Nieprawidłowa kolejność okresów.');
  const monthIndex = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
  if (monthIndex(end) - monthIndex(operatingStart) >= MAX_GROWTH_OPERATING_MONTHS) issue(['growth', 'horizon'], 'Horyzont przekracza 120 miesięcy operacyjnych.');
  if (baseline.period.start > baseline.period.end) issue(['baseline', 'period'], 'Nieprawidłowa kolejność okresów.');
  const products = new Set(operational.products.map(row => row.id));
  const lots = new Map(operational.lots.map(row => [row.id, row]));
  const resources = new Map(operational.resources.map(row => [row.id, row]));
  const operationIds = new Set(operational.operations.map(row => row.id));
  const operatingDate = (value: string) => value >= operatingStart && value <= end;
  const checkRole = (id: string, path: (string | number)[]) => { if (resources.get(id)?.kind !== 'role') issue(path, 'Nieznana rola.'); };
  if ('roleId' in family) checkRole(family.roleId, ['family', 'roleId']);
  if ('roleIds' in family) {
    unique(family.roleIds, ['family', 'roleIds']);
    family.roleIds.forEach(id => checkRole(id, ['family', 'roleIds']));
    unique(family.shifts.map(row => row.id), ['family', 'shifts']);
    family.shifts.forEach((row, i) => { if (!operatingDate(row.date) || row.start === row.end) issue(['family', 'shifts', i], 'Nieprawidłowy termin zmiany.'); });
  }
  if ('resourceId' in family && resources.get(family.resourceId)?.kind !== 'equipment') issue(['family', 'resourceId'], 'Nieznane urządzenie.');
  if ('operationIds' in family) {
    unique(family.operationIds, ['family', 'operationIds']);
    if (family.operationIds.some(id => !operationIds.has(id))) issue(['family', 'operationIds'], 'Nieznana operacja.');
  }
  unique(growth.calendar.map(row => row.date), ['growth', 'calendar']);
  growth.calendar.forEach((row, i) => {
    const path = ['growth', 'calendar', i];
    if (!operatingDate(row.date)) issue([...path, 'date'], 'Data poza okresem operacyjnym.');
    if (row.profileDate !== null && (row.profileDate < operational.interval.start.slice(0, 10) || row.profileDate > operational.interval.end.slice(0, 10) || operational.interval.end.startsWith(`${row.profileDate}T00:00:00`))) issue([...path, 'profileDate'], 'Profil poza tygodniem.');
    unique(row.channels.map(channel => channel.channel), [...path, 'channels']);
    row.channels.forEach((channel, j) => { if (channel.roleId !== null) checkRole(channel.roleId, [...path, 'channels', j, 'roleId']); });
    unique((row.carry ?? []).map(part => part.lotId), [...path, 'carry']);
    if (row.carry?.some(part => lots.get(part.lotId)?.kind !== 'finished' || lots.get(part.lotId)?.quantity?.unit === 'g')) issue([...path, 'carry'], 'Przeniesienie wymaga partii wyrobu gotowego w sztukach.');
  });
  unique(growth.cases.map(row => row.kind), ['growth', 'cases']);
  growth.cases.forEach((row, i) => {
    const path = ['growth', 'cases', i];
    unique(row.drivers.map(driver => driver.id), [...path, 'drivers']);
    unique((row.periodEvidence ?? []).map(item => item.period.start), [...path, 'periodEvidence']);
    row.periodEvidence?.forEach((item, j) => {
      const field = [...path, 'periodEvidence', j];
      if (item.period.start > item.period.end || !operatingDate(item.period.start) || !operatingDate(item.period.end) || item.period.start.slice(0, 7) !== item.period.end.slice(0, 7)) issue([...field, 'period'], 'Dowody muszą dotyczyć jednego okresu operacyjnego w horyzoncie.');
      unique(item.laborTime.map(line => line.costId), [...field, 'laborTime']);
      item.laborTime.forEach(line => { if (!row.costs.some(cost => cost.id === line.costId && cost.category === 'labor' && cost.date >= item.period.start && cost.date <= item.period.end)) issue([...field, 'laborTime'], 'Dowód czasu wymaga pozycji kosztu pracy w tym okresie.'); });
      unique(item.preparationCosts.map(line => line.expenseId), [...field, 'preparationCosts']);
      unique(item.preparationCosts.map(line => line.costId), [...field, 'preparationCosts']);
    });
    const accruals = [...row.sales, ...row.costs];
    unique([...accruals, ...row.cash, ...accruals.flatMap(line => line.settlements)].map(line => line.id), path);
    row.sales.forEach((sale, j) => {
      const field = [...path, 'sales', j];
      if (!products.has(sale.productId) || !operatingDate(sale.date)) issue(field, 'Sprzedaż wymaga produktu i daty operacyjnej.');
      unique(sale.allocations.map(allocation => allocation.lotId), [...field, 'allocations']);
      let total = ratio(0n);
      for (const allocation of sale.allocations) {
        const lot = lots.get(allocation.lotId);
        if (lot?.kind !== 'finished' || lot.productId !== sale.productId || (lot.quantity && lot.quantity.unit !== 'piece')) issue([...field, 'allocations'], 'Przydział wymaga partii gotowej tego produktu w sztukach.');
        total = add(total, exact(allocation.units) ?? ratio(0n));
      }
      const units = exact(sale.units);
      if (units !== null && compare(total, units) > 0n) issue([...field, 'allocations'], 'Przydziały przekraczają pozycję sprzedaży.');
    });
    row.costs.forEach((cost, j) => { if (cost.date < start || cost.date > end) issue([...path, 'costs', j, 'date'], 'Koszt poza horyzontem.'); });
    for (const [j, line] of accruals.entries()) {
      const field = j < row.sales.length ? [...path, 'sales', j] : [...path, 'costs', j - row.sales.length];
      let total;
      if ('units' in line) {
        const units = exact(line.units); const price = exact(line.unitPrice);
        total = units && price ? times(units, price) : null;
      } else total = exact(line.amount);
      const accounted = [line.unsettled, ...line.settlements.map(part => part.amount)].reduce((sum, amount) => add(sum, exact(amount) ?? ratio(0n)), ratio(0n));
      if (total && compare(accounted, total) > 0n) issue([...field, 'settlements'], 'Rozliczenie przekracza kwotę źródłową.');
      if (line.settlements.some(part => part.date !== null && part.date < start)) issue([...field, 'settlements'], 'Termin płatności przed horyzontem.');
    }
    row.cash.forEach((line, j) => {
      const field = [...path, 'cash', j];
      if (line.date !== null && line.date < start) issue([...field, 'date'], 'Termin płatności przed horyzontem.');
      const targets = line.kind === 'sale-reversal' ? row.sales : line.kind === 'cost-reversal' ? row.costs : null;
      if (targets ? !targets.some(target => target.id === line.reversesId) : line.reversesId !== undefined) issue([...field, 'reversesId'], 'Korekta wymaga właściwej pozycji źródłowej.');
    });
    unique(row.labor.map(line => line.roleId), [...path, 'labor']);
    unique(row.labor.map(line => line.costId), [...path, 'labor']);
    row.labor.forEach((line, j) => {
      const field = [...path, 'labor', j];
      checkRole(line.roleId, [...field, 'roleId']);
      if (!row.costs.some(cost => cost.id === line.costId && cost.category === 'labor')) issue([...field, 'costId'], 'Podstawa pracy wymaga pozycji kosztu pracy.');
      unique(line.allocations.map(part => part.productId), [...field, 'allocations']);
      const sum = line.allocations.reduce((total, part) => add(total, exact(part.share) ?? ratio(0n)), ratio(0n));
      if (compare(sum, ratio(1n)) > 0n || line.allocations.some(part => !products.has(part.productId))) issue([...field, 'allocations'], 'Sprzeczne udziały alokacji pracy.');
    });
    if (row.breakEven.kind === 'constant-ratio') {
      const mix = row.breakEven.mix;
      unique(mix.map(part => JSON.stringify([part.productId, part.channel])), [...path, 'breakEven', 'mix']);
      const sum = mix.reduce((total, part) => add(total, exact(part.share) ?? ratio(0n)), ratio(0n));
      if (compare(sum, ratio(1n)) > 0n || mix.some(part => !products.has(part.productId))) issue([...path, 'breakEven', 'mix'], 'Sprzeczne udziały miksu.');
    }
  });
  unique(operational.movements.map(row => row.id), ['operational', 'movements']);
  operational.resources.forEach((row, i) => {
    if (row.unit !== row.capacity.unit || (row.kind === 'role' && row.unit !== 'person')) issue(['operational', 'resources', i, 'capacity'], 'Niezgodna jednostka zasobu.');
  });
  operational.operations.forEach((row, i) => {
    // Keep scheduled instants inside the supported date representation, even on untrusted input.
    const timeFits = (value: string | null) => value === null || Number(value) <= 5_256_000;
    if (!timeFits(known(row.duration)) || !timeFits(row.phase?.offsetMinutes ?? null)) issue(['operational', 'operations', i], 'Czas operacji poza zakresem.');
    row.demands.forEach((demand, j) => {
      if (demand.amount.unit !== demand.unit) issue(['operational', 'operations', i, 'demands', j], 'Niezgodna jednostka zapotrzebowania.');
      if (!timeFits(demand.offsetMinutes) || !timeFits(known(demand.duration))) issue(['operational', 'operations', i, 'demands', j], 'Czas zapotrzebowania poza zakresem.');
    });
  });
}
const costSchema = z.strictObject({ ...accrual, category: z.enum(['ingredients', 'packaging', 'labor', 'energy', 'service', 'rent', 'seller', 'transfer', 'other']),
  behavior: z.enum(['fixed', 'variable']), grossCost: z.boolean(), amount: money });
const cashSchema = z.strictObject({ id: keySchema, date: date.nullable(), amount: money,
  kind: z.enum(['capex', 'deposit', 'initial-stock', 'replenishment', 'other-in', 'other-out', 'owner-withdrawal', 'owner-tax', 'sale-reversal', 'cost-reversal']),
  reversesId: keySchema.optional(),
});
const laborSchema = z.strictObject({ roleId: keySchema, costId: keySchema, basis: z.enum(['roster', 'allocated-time']),
  allocations: rowList(z.strictObject({ productId: keySchema, share: evidence('ratio') }), 200),
});
export const growthPeriodInputSchema = z.strictObject({
  period: z.strictObject({ start: date, end: date }),
  denominators: z.strictObject({ batches: evidence('batch'), personMinutes: evidence('person-min'), bottleneckMinutes: minutes }),
  owner: z.strictObject({ economicValue: money, charges: money, net: money }),
  laborTime: rowList(z.strictObject({ costId: keySchema, personMinutes: evidence('person-min'), hourlyRate: evidence('PLN/person-hour') }), 200),
  preparationCosts: rowList(z.strictObject({ expenseId: keySchema, costId: keySchema }), 200),
});
const caseSchema = z.strictObject({ kind: caseKind, rationale: textSchema,
  drivers: rowList(z.strictObject({ id: keySchema, assumption: evidenceSchema.refine(row => units.some(unit => unit === row.unit), 'Nieobsługiwana jednostka założenia.') }), 200),
  sales: rowList(saleSchema), costs: rowList(costSchema), cash: rowList(cashSchema), labor: rowList(laborSchema, 200),
  periodEvidence: rowList(growthPeriodInputSchema, MAX_GROWTH_OPERATING_MONTHS).optional(),
  breakEven: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('all-fixed'), evidence: day }),
    z.strictObject({ kind: z.literal('constant-ratio'), mix: rowList(z.strictObject({ productId: keySchema, channel: keySchema, share: evidence('ratio') }), 200), evidence: day }),
  ]),
});

const profileSchema = z.strictObject({ date, profileDate: date.nullable(), evidence: day,
  openingWip: day, closingWip: day, replenishment: day, outsidePeriodWork: day,
  channels: rowList(z.strictObject({ channel: keySchema, window: serviceWindow, capacity: pieces, roleId: keySchema.nullable() }), 200),
  carry: rowList(z.strictObject({ lotId: keySchema, units: pieces }), 200).optional(),
});

const growthEnvelope = z.strictObject({ schemaVersion: z.literal(3), name: textSchema, family: familySchema,
  baseline: z.strictObject({ id: keySchema, description: textSchema, version: keySchema, period: z.strictObject({ start: date, end: date }), source: textSchema }),
  operational: scenarioV2Schema,
  growth: z.strictObject({ horizon: z.strictObject({ start: date, operatingStart: date, end: date }), currency: z.literal('PLN'), taxBasis: z.enum(['gross', 'net']),
    calendar: rowList(profileSchema, 366), cases: z.array(caseSchema).min(3).max(3) }),
});
export const scenarioGrowthSchema = growthEnvelope.superRefine(validateGrowth);

export const savedGrowthInputSchema = z.strictObject({ input: scenarioGrowthSchema, publications: rowList(publicationSnapshotSchema, 200) }).superRefine(({ input, publications }, ctx) => {
  const byProduct = new Map(publications.map(row => [row.productId, row.publicationId]));
  if (byProduct.size !== publications.length || byProduct.size !== input.operational.products.length || input.operational.products.some(row => byProduct.get(row.id) !== row.publicationId)) {
    ctx.addIssue({ code: 'custom', path: ['publications'], message: 'Publikacje nie odpowiadają produktom zapisanej wersji.' });
  }
});
export type ScenarioGrowthInput = z.infer<typeof scenarioGrowthSchema>;
export type SavedGrowthInput = z.infer<typeof savedGrowthInputSchema>;
export type GrowthCase = z.infer<typeof caseSchema>;
