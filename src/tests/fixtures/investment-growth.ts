import type { ScenarioGrowthInput } from '@/features/investment-scenarios/schema-growth';
import { persistedMonthInput } from './investment-month';
import { missing, sourced } from './investment-scenarios';

export function growthVariants(publicationId: number, ingredientId: number): ScenarioGrowthInput[] {
  const operational = persistedMonthInput(publicationId, ingredientId);
  const proof = sourced('1', 'day', '2027-Q1');
  const months = ['2027-01', '2027-02', '2027-03'];
  const calendar = months.flatMap(month => Array.from({ length: 20 }, (_, i) => ({
    date: `${month}-${String(i + 1).padStart(2, '0')}`, profileDate: '2026-11-25', evidence: proof,
    openingWip: proof, closingWip: proof, replenishment: proof, outsidePeriodWork: proof,
    channels: [{ channel: 'sklep', roleId: 'seller', window: { start: '07:00', end: '08:00', evidence: proof }, capacity: sourced('100', 'piece') }],
  })));
  const person: ScenarioGrowthInput = { schemaVersion: 3, name: 'SYN — Dodatkowa osoba', operational,
    baseline: { id: 'bakery', version: 'v1', description: 'Piekarnia syntetyczna', source: 'SYN-BASE', period: { start: '2026-11-01', end: '2026-11-30' } },
    family: { kind: 'additional-person', roleId: 'baker', headcount: sourced('1', 'person'), skills: proof, availability: proof, operationIds: ['prep-A'] },
    growth: { horizon: { start: '2026-12-31', operatingStart: '2027-01-01', end: '2027-03-31' }, currency: 'PLN', taxBasis: 'gross', calendar,
      cases: (['pessimistic', 'base', 'optimistic'] as const).map((kind, index) => {
        const quantity = [20, 22, 25][index];
        const zero = sourced('0', 'PLN');
        return { kind, rationale: 'Syntetyczna zmiana wolumenu', drivers: [{ id: 'units', assumption: sourced(String(quantity), 'piece') }], labor: [], breakEven: { kind: 'all-fixed', evidence: proof },
          sales: calendar.map(({ date }, i) => sale(date, i, quantity)), costs: months.flatMap(month => [cost(month, 'rent', '9000'), cost(month, 'seller', '0')]),
          cash: [{ id: 'equipment', date: '2026-12-31', kind: 'capex', amount: zero }] };
      }) } };
  const oven = structuredClone(person);
  oven.name = 'SYN — Piec';
  oven.family = { kind: 'oven', resourceId: 'oven', chamber: 'Komora B', operationIds: ['bake-A'], turnaroundMinutes: sourced('0', 'min') };
  oven.growth.cases.forEach((row, index) => {
    const quantity = [22, 25, 27][index];
    row.drivers = [{ id: 'monthly-units', assumption: sourced(String([450, 500, 550][index]), 'piece') }];
    row.sales = calendar.map(({ date }, i) => sale(date, i, quantity + (index !== 1 && i % 2 === 0 ? 1 : 0)));
    row.costs = months.flatMap(month => [cost(month, 'rent', '8000'), cost(month, 'seller', '0')]);
    row.cash[0].amount = sourced('12000', 'PLN');
  });
  oven.growth.cases[1].periodEvidence = [{ period: { start: '2027-01-01', end: '2027-01-31' },
    denominators: { batches: sourced('20', 'batch', '2027-01'), personMinutes: sourced('2400', 'person-min', '2027-01'), bottleneckMinutes: sourced('600', 'min', '2027-01') },
    owner: { charges: sourced('2000', 'PLN', '2027-01'), net: sourced('6500', 'PLN', '2027-01'), economicValue: sourced('3000', 'PLN', '2027-01') },
    laborTime: [], preparationCosts: [] }];
  const store = structuredClone(person);
  store.name = 'SYN — Drugi sklep';
  store.family = { kind: 'second-store', channel: 'sklep', roleId: 'seller', transferMinutes: sourced('10', 'min'),
    transferWindow: { start: '07:00', end: '07:30', evidence: proof }, staffedSalesCapacity: missing('piece', 'Brak pomiaru obsługi') };
  store.growth.cases.forEach(row => row.costs.forEach(item => { if (item.category === 'rent') { item.amount = missing('PLN', 'Brak najmu'); item.settlements = []; } }));
  return [person, oven, store];
}

function sale(date: string, index: number, quantity: number) {
  const units = sourced(String(quantity), 'piece');
  return { id: `sale-${index}`, date, productId: 'A', channel: 'sklep', dueBy: '07:30', units,
    unitPrice: sourced('20', 'PLN/piece'), allocations: [{ lotId: 'lot-A', units }], unsettled: sourced('0', 'PLN'),
    settlements: [{ id: `receipt-${index}`, date: `${date.slice(0, 7)}-${date.startsWith('2027-02') ? '28' : '31'}`, amount: sourced(String(quantity * 20), 'PLN') }] };
}

function cost(month: string, category: 'rent' | 'seller', value: string) {
  const date = `${month}-${month === '2027-02' ? '28' : '31'}`;
  const amount = sourced(value, 'PLN');
  return { id: `${category}-${month}`, date, category, behavior: 'fixed' as const, grossCost: false,
    amount, unsettled: sourced('0', 'PLN'), settlements: [{ id: `pay-${category}-${month}`, date, amount }] };
}
