import { expect, it } from 'vitest';
import { monthlyFixture } from '@/tests/fixtures/investment-month';
import { missing, sourced } from './reference';
import { scenarioGrowthSchema, savedGrowthInputSchema, type ScenarioGrowthInput } from './schema-growth';

const horizon = { start: '2026-12-31', operatingStart: '2027-01-01', end: '2027-03-31' };
const source = sourced('1', 'day', '2027-Q1');
const families: ScenarioGrowthInput['family'][] = [
  { kind: 'additional-person', roleId: 'baker', headcount: sourced('1', 'person'), skills: source, availability: source, operationIds: ['prep-A'] },
  { kind: 'additional-shift', roleIds: ['baker'], handoff: source, overnightCoverage: source, shifts: [{ id: 'shift', date: '2027-01-02', start: '05:00', end: '08:00', evidence: source }] },
  { kind: 'mixer', resourceId: 'oven', model: 'M-X', setupMinutes: sourced('0', 'min'), cleaningMinutes: sourced('5', 'min'), operationIds: ['bake-A'] },
  { kind: 'retarder', resourceId: 'oven', operationIds: ['bake-A'], handoff: source, technologicalWindowMinutes: sourced('30', 'min') },
  { kind: 'oven', resourceId: 'oven', chamber: 'Komora B', operationIds: ['bake-A'], turnaroundMinutes: sourced('0', 'min') },
  { kind: 'second-store', channel: 'sklep-2', roleId: 'seller', transferMinutes: sourced('10', 'min'), transferWindow: { start: '07:00', end: '08:00', evidence: source }, staffedSalesCapacity: missing('piece', 'Brak pomiaru obsługi') },
  { kind: 'b2b-growth', channel: 'b2b', orderCapacity: sourced('50', 'piece'), packingCapacity: sourced('50', 'piece'), dispatchCapacity: sourced('50', 'piece'), dispatchWindow: { start: '07:00', end: '08:00', evidence: source }, paymentTerms: sourced('14', 'day') },
];

function fixture(family = families[0]): { input: ScenarioGrowthInput; publications: ReturnType<typeof monthlyFixture>['publications'] } {
  const { input, publications } = monthlyFixture();
  return { publications, input: { schemaVersion: 3, name: 'Rozwój', family,
    baseline: { id: 'operating', description: 'Bieżąca piekarnia', version: 'v1', period: { start: '2026-10-01', end: '2026-11-30' }, source: 'SYN-BASE-v1' },
    operational: input, growth: { horizon: { ...horizon }, currency: 'PLN', taxBasis: 'gross', calendar: [], cases: [
      { kind: 'pessimistic', rationale: 'Niższa sprzedaż', drivers: [], sales: [], costs: [], cash: [], labor: [], breakEven: { kind: 'all-fixed', evidence: source } },
      { kind: 'base', rationale: 'Podstawa', drivers: [], sales: [], costs: [], cash: [{ id: 'zero', kind: 'capex', date: '2026-12-31', amount: sourced('0', 'PLN') }], labor: [], breakEven: { kind: 'all-fixed', evidence: source } },
      { kind: 'optimistic', rationale: 'Wyższa sprzedaż', drivers: [], sales: [], costs: [], cash: [], labor: [], breakEven: { kind: 'all-fixed', evidence: source } },
    ] },
  } };
}

it('round-trips each growth family and frozen publication without losing explicit zero or provenance', () => {
  for (const family of families) {
    const saved = fixture(family);
    expect(scenarioGrowthSchema.parse(saved.input)).toEqual(saved.input);
    const readback = savedGrowthInputSchema.parse(JSON.parse(JSON.stringify(saved)));
    expect(readback).toEqual(saved);
    expect(readback.input.growth.cases.map(row => row.kind)).toEqual(['pessimistic', 'base', 'optimistic']);
    expect(readback.input.growth.cases[1].cash[0].amount).toMatchObject({ value: '0', source: 'Syntetyczny przykład SCN-AC-021', date: '2026-11-25', context: 'Jawne założenie demonstracyjne' });
  }
});

it.each([
  ['duplicate case', (input: ScenarioGrowthInput) => { input.growth.cases[2].kind = 'base'; }],
  ['duplicate cash row', (input: ScenarioGrowthInput) => { input.growth.cases[1].cash.push(input.growth.cases[1].cash[0]); }],
  ['impossible date', (input: ScenarioGrowthInput) => { input.growth.horizon.end = '2027-02-29'; }],
  ['reversed horizon', (input: ScenarioGrowthInput) => { input.growth.horizon.end = '2026-12-30'; }],
  ['wrong unit', (input: ScenarioGrowthInput) => { input.growth.cases[1].cash[0].amount = sourced('1', 'g'); }],
  ['negative quantity', (input: ScenarioGrowthInput) => { input.growth.cases[1].cash[0].amount = sourced('-1', 'PLN'); }],
  ['fractional pieces', (input: ScenarioGrowthInput) => { input.growth.cases[1].sales.push({ id: 'sale', date: '2027-01-02', channel: 'sklep', productId: 'A', dueBy: '07:30',
    units: sourced('2.5', 'piece'), unitPrice: sourced('20', 'PLN/piece'), unsettled: missing('PLN'), settlements: [], allocations: [{ lotId: 'lot-A', units: sourced('2.5', 'piece') }] }); }],
  ['allocations exceed declared sale', (input: ScenarioGrowthInput) => { input.growth.cases[1].sales.push({ id: 'sale', date: '2027-01-02', channel: 'sklep', productId: 'A', dueBy: '07:30',
    units: sourced('2', 'piece'), unitPrice: sourced('20', 'PLN/piece'), unsettled: missing('PLN'), settlements: [], allocations: [{ lotId: 'lot-A', units: sourced('3', 'piece') }] }); }],
] as const)('rejects %s at the boundary', (_name, mutate) => {
  const saved = fixture(); mutate(saved.input);
  expect(savedGrowthInputSchema.safeParse(saved).success).toBe(false);
});

it('rejects publication identity drift on frozen read', () => {
  const saved = fixture(); saved.publications[0].publicationId = 99;
  expect(savedGrowthInputSchema.safeParse(saved).success).toBe(false);
});

it('does not rescale a copied 20 kg / two-person / mixer X observation', () => {
  const saved = fixture();
  const prep = saved.input.operational.operations[0];
  prep.observationContext = { ...prep.context, batch: { value: '20000', unit: 'g' }, staff: 2, machine: 'mixer-X' };
  prep.context = { ...prep.observationContext, staff: 1, machine: 'mixer-Y' };
  const time = sourced('30', 'min');
  if (time.status === 'missing') throw new Error('Expected a sourced time');
  prep.duration = { ...time, status: 'measured' };
  expect(scenarioGrowthSchema.safeParse(saved.input).success).toBe(false);
  prep.duration = time;
  expect(scenarioGrowthSchema.safeParse(saved.input).success).toBe(false);
  prep.duration = { ...time, value: '42', observationRef: 'SYN-MIXER-X' };
  expect(scenarioGrowthSchema.parse(saved.input).operational.operations[0].duration).toEqual(prep.duration);
  prep.duration = missing('min', 'Brak czasu dla jednej osoby i mieszarki Y');
  expect(scenarioGrowthSchema.parse(saved.input).operational.operations[0].duration).toEqual(prep.duration);
});
