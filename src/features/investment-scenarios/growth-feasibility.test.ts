import { expect, it } from 'vitest';
import { monthlyFixture } from '@/tests/fixtures/investment-month';
import { missing, sourced } from './reference';
import { evaluateGrowthFeasibility } from './growth-feasibility';
import type { GrowthCase, SavedGrowthInput } from './schema-growth';

const serviceDate = '2027-01-02';
const proof = sourced('1', 'day', '2027-01');
function fixture(): SavedGrowthInput {
  const { input, publications } = monthlyFixture();
  const cases: GrowthCase[] = (['pessimistic', 'base', 'optimistic'] as const).map((kind, i) => {
    const units = sourced(String(80 + i * 10), 'piece');
    return { kind, rationale: 'Trzy założenia ilości', drivers: [], costs: [], labor: [], breakEven: { kind: 'all-fixed', evidence: proof },
      cash: [{ id: 'outlay', kind: 'capex', amount: sourced('12000', 'PLN'), date: '2027-01-01' }], sales: [{ id: 'sale-A', date: serviceDate,
        productId: 'A', channel: 'sklep', units, unitPrice: sourced('20', 'PLN/piece'), dueBy: '07:30', unsettled: missing('PLN'), settlements: [], allocations: [{ lotId: 'lot-A', units }] }] };
  });
  return { publications, input: { schemaVersion: 3, name: 'Rozwój', baseline: { id: 'baseline', version: 'v1', description: 'Piekarnia', source: 'SYN-BASE', period: { start: '2026-11-01', end: '2026-11-30' } },
    operational: input, family: { kind: 'additional-person', roleId: 'baker', headcount: sourced('1', 'person'), skills: proof, availability: proof, operationIds: ['prep-A'] },
    growth: { horizon: { start: '2027-01-01', operatingStart: serviceDate, end: '2027-01-31' }, currency: 'PLN', taxBasis: 'gross', cases,
      calendar: [{ date: serviceDate, profileDate: '2026-11-25', evidence: proof, openingWip: proof, closingWip: proof, replenishment: proof, outsidePeriodWork: proof,
        channels: [{ channel: 'sklep', roleId: 'seller', window: { start: '07:00', end: '08:00', evidence: proof }, capacity: sourced('120', 'piece') }] }] } } };
}

it('qualifies people, oven and mixer using frozen process and stock, independently of negative cash', () => {
  const saved = fixture();
  const before = JSON.stringify(saved);
  const people = evaluateGrowthFeasibility(saved);
  expect(people.status).toBe('feasible');
  expect(people.cases.map(row => [row.kind, row.status, row.sales[0].readyUnits])).toEqual([
    ['pessimistic', 'feasible', '80'], ['base', 'feasible', '90'], ['optimistic', 'feasible', '100'],
  ]);
  expect(people.process.laborMinutes.baker).toBe(15);
  expect(people.process.availablePersonMinutes.baker).toBe(480);
  expect(JSON.stringify(saved)).toBe(before);
  saved.input.family = { kind: 'oven', resourceId: 'oven', chamber: 'Komora B', operationIds: ['bake-A'], turnaroundMinutes: sourced('0', 'min') };
  expect(evaluateGrowthFeasibility(saved).status).toBe('feasible');
  saved.input.family = { kind: 'mixer', resourceId: 'oven', model: 'Syntetyczny', operationIds: ['bake-A'], setupMinutes: sourced('0', 'min'), cleaningMinutes: sourced('0', 'min') };
  expect(evaluateGrowthFeasibility(saved).status).toBe('feasible');
});

it('retains the second store and known ready quantities when staffed sales capacity is missing', () => {
  const saved = fixture();
  saved.input.family = { kind: 'second-store', channel: 'sklep', roleId: 'seller', transferMinutes: sourced('10', 'min'),
    transferWindow: { start: '07:00', end: '07:30', evidence: proof }, staffedSalesCapacity: missing('piece', 'Brak pomiaru obsługi') };
  saved.input.growth.cases.forEach(row => row.cash.push({ id: 'positive-other-flow', amount: sourced('13000', 'PLN'), date: serviceDate, kind: 'other-in' }));
  const report = evaluateGrowthFeasibility(saved);
  expect(report.status).toBe('unverified');
  expect(report.cases[2].sales[0].readyUnits).toBe('100');
  expect(report.cases[2].reasons).toContainEqual(expect.objectContaining({ scope: 'service', code: 'missing-evidence', identity: 'second-store' }));
});

it('does not allocate the same ready pieces twice across channels in one case', () => {
  const saved = fixture();
  const optimistic = saved.input.growth.cases[2];
  const extra = sourced('1', 'piece');
  optimistic.sales.push({ ...optimistic.sales[0], id: 'second-channel', channel: 'sklep-2', units: extra, allocations: [{ lotId: 'lot-A', units: extra }] });
  const channels = saved.input.growth.calendar[0].channels;
  channels.push({ ...channels[0], channel: 'sklep-2' });
  const result = evaluateGrowthFeasibility(saved);
  expect(result.cases.map(row => row.status)).toEqual(['feasible', 'feasible', 'infeasible']);
  expect(result.cases[2].sales[1]).toMatchObject({ plannedUnits: '1', readyUnits: '0' });
  expect(result.cases[2].reasons).toContainEqual(expect.objectContaining({ code: 'ready-shortfall', identity: 'second-channel' }));
});

it('does not retry a sale on an unmapped date or inherit a profile with an uncovered overnight commitment', () => {
  const saved = fixture();
  saved.input.growth.cases[2].sales[0].date = '2027-01-03';
  expect(evaluateGrowthFeasibility(saved).cases[2]).toMatchObject({ status: 'unverified', reasons: [{ code: 'calendar-gap' }] });
  saved.input.growth.cases[2].sales[0].date = serviceDate;
  const prep = saved.input.operational.operations[0];
  prep.requestedStart = '2026-11-24T23:50:00+01:00';
  prep.demands = [];
  prep.context.staff = 0;
  prep.duration = sourced('375', 'min');
  saved.input.operational.interval.start = '2026-11-24T00:00:00+01:00';
  saved.input.operational.lots.find(row => row.id === 'flour')!.availableAt = saved.input.operational.interval.start;
  saved.input.family = { kind: 'oven', resourceId: 'oven', chamber: 'Komora B', operationIds: ['bake-A'], turnaroundMinutes: sourced('0', 'min') };
  const report = evaluateGrowthFeasibility(saved);
  expect(report.cases[2].status).toBe('unverified');
  expect(report.cases[2].reasons).toContainEqual(expect.objectContaining({ code: 'overnight-overlap', identity: 'prep-A' }));
});

it('distinguishes known equipment overload from absent capacity and keeps missing time missing', () => {
  const saved = fixture();
  const oven = saved.input.operational.resources.find(row => row.id === 'oven')!;
  oven.capacity = sourced('99', 'piece');
  expect(evaluateGrowthFeasibility(saved).status).toBe('infeasible');
  oven.capacity = missing('piece');
  expect(evaluateGrowthFeasibility(saved).status).toBe('unverified');
  oven.capacity = sourced('100', 'piece');
  saved.input.operational.operations[0].duration = missing('min');
  const result = evaluateGrowthFeasibility(saved);
  expect(result.status).toBe('unverified');
  expect(result.process.operations[0].elapsedMinutes).toBeNull();
});

it('does not reuse a lot from the previous profile day without an explicit carry allocation', () => {
  const saved = fixture();
  const operational = saved.input.operational;
  operational.interval.end = '2026-11-27T00:00:00+01:00';
  operational.lots[0].expiresAt = '2026-11-26T23:00:00+01:00';
  operational.resources[1].availability.push({ start: '2026-11-26T07:00:00+01:00', end: '2026-11-26T15:00:00+01:00', zone: operational.interval.zone });
  const next = '2027-01-03';
  const day = { ...saved.input.growth.calendar[0], date: next, profileDate: '2026-11-26' };
  saved.input.growth.calendar.push(day);
  const base = saved.input.growth.cases[1];
  const units = sourced('10', 'piece');
  base.sales.push({ ...base.sales[0], id: 'next-sale', date: next, units, allocations: [{ lotId: 'lot-A', units }] });
  expect(evaluateGrowthFeasibility(saved).cases[1]).toMatchObject({ status: 'unverified', reasons: expect.arrayContaining([expect.objectContaining({ code: 'boundary-gap', date: next, identity: 'lot-A' })]) });
  saved.input.growth.calendar[1] = { ...day, carry: [{ lotId: 'lot-A', units }] };
  expect(evaluateGrowthFeasibility(saved).cases[1]).toMatchObject({ status: 'feasible', sales: [expect.anything(), { readyUnits: '10' }] });
  const surplus = sourced('11', 'piece');
  base.sales[1] = { ...base.sales[1], units: surplus, allocations: [{ lotId: 'lot-A', units: surplus }] };
  saved.input.growth.calendar[1].carry = [{ lotId: 'lot-A', units: surplus }];
  expect(evaluateGrowthFeasibility(saved).cases[1]).toMatchObject({ status: 'infeasible', sales: [expect.anything(), { readyUnits: '10' }] });
});

it('distinguishes known material shortage from missing material evidence', () => {
  const saved = fixture();
  const flour = saved.input.operational.lots.find(row => row.id === 'flour')!;
  flour.quantity = { value: '49999', unit: 'g' };
  flour.evidence = sourced('49999', 'g');
  expect(evaluateGrowthFeasibility(saved).status).toBe('infeasible');
  flour.quantity = { value: '50000', unit: 'g' };
  flour.evidence = missing('g');
  expect(evaluateGrowthFeasibility(saved).status).toBe('unverified');
});

it('keeps a missing B2B payment assumption separate from verified dispatch', () => {
  const saved = fixture();
  saved.input.family = { kind: 'b2b-growth', channel: 'sklep', orderCapacity: sourced('100', 'piece'), packingCapacity: sourced('100', 'piece'), dispatchCapacity: sourced('100', 'piece'),
    dispatchWindow: { start: '07:00', end: '08:00', evidence: proof }, paymentTerms: missing('day') };
  expect(evaluateGrowthFeasibility(saved).cases[2]).toMatchObject({ status: 'feasible', reasons: [{ scope: 'payment', status: 'unverified' }] });
});

it('does not count the same person for production and service at the same time', () => {
  const saved = fixture();
  const operating = saved.input.operational;
  const operation = { ...operating.operations[0], id: 'later-prep', requestedStart: '2026-11-25T07:25:00+01:00', readyBy: '2026-11-25T08:00:00+01:00' };
  operating.operations.push(operation);
  saved.input.growth.calendar[0].channels[0].roleId = 'baker';
  const result = evaluateGrowthFeasibility(saved);
  expect(result.cases[2]).toMatchObject({ status: 'infeasible', sales: [{ readyUnits: '100' }], reasons: [expect.objectContaining({ code: 'channel-capacity', scope: 'service' })] });
});

it('does not promise ready pieces already committed to a later stock movement in the profile', () => {
  const saved = fixture();
  const operating = saved.input.operational;
  const amount = sourced('10', 'piece');
  operating.movements.push({ ...operating.movements[0], id: 'existing-commitment', kind: 'consume',
    at: '2026-11-25T09:00:00+01:00', quantity: { value: '10', unit: 'piece' }, evidence: amount });
  const result = evaluateGrowthFeasibility(saved);
  expect(result.cases.map(row => row.status)).toEqual(['feasible', 'feasible', 'infeasible']);
  expect(result.cases[2].reasons).toContainEqual(expect.objectContaining({ code: 'ready-shortfall', scope: 'stock', identity: 'existing-commitment' }));
});
