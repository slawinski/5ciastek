import { expect, it } from 'vitest';
import { missing, sourced } from '@/tests/fixtures/investment-scenarios';
import type { GrowthCase, ScenarioGrowthInput } from '../investment-scenarios/schema-growth';
import { compareGrowthObservation, evaluateGrowthEconomics, type GrowthPeriodEvidence } from './growth';

const months = ['2027-01', '2027-02', '2027-03'];
const period = '2027-Q1';
const pln = (value: string) => sourced(value, 'PLN', period);
const payment = (id: string, date: string | null, value: string) => ({ id, date, amount: pln(value) });
function sale(id: string, date: string, units: string, settlements: GrowthCase['sales'][number]['settlements'], unsettled = '0'): GrowthCase['sales'][number] {
  return { id, date, productId: 'A', channel: 'shop', units: sourced(units, 'piece', period), unitPrice: sourced('20', 'PLN/piece', period), dueBy: null, allocations: [], settlements, unsettled: pln(unsettled) };
}
function cost(id: string, date: string, amount: string, options: Partial<GrowthCase['costs'][number]> = {}): GrowthCase['costs'][number] {
  return { id, date, amount: pln(amount), category: 'other', behavior: 'fixed', grossCost: false, settlements: [payment(`${id}-paid`, date, amount)], unsettled: pln('0'), ...options };
}
const zeroMaterialCosts = () => months.flatMap(month => (['rent', 'seller'] as const).map(category => cost(`${category}-${month}`, `${month}-20`, '0', { category })));
function fixture(): Pick<ScenarioGrowthInput, 'baseline' | 'growth'> & { operational: Pick<ScenarioGrowthInput['operational'], 'openingWip'> } {
  const cases: GrowthCase[] = (['pessimistic', 'base', 'optimistic'] as const).map((kind, i) => ({
    kind, rationale: 'Synthetic monthly volume bound', drivers: [{ id: 'volume', assumption: sourced(String(450 + 50 * i), 'piece', period) }],
    sales: months.map(month => sale(`sale-${month}`, `${month}-20`, String(450 + 50 * i), [payment(`receipt-${month}`, `${month}-20`, String(9000 + 1000 * i))])),
    costs: [...months.map(month => cost(`opex-${month}`, `${month}-20`, '8000')), ...zeroMaterialCosts()],
    cash: [{ id: 'oven', kind: 'capex', date: '2026-12-31', amount: pln('12000') }],
    labor: [], breakEven: { kind: 'all-fixed', evidence: sourced('1', 'day', period) },
  }));
  const noChange = sourced('0', 'day', period);
  const calendar = months.map(month => ({ date: `${month}-20`, profileDate: '2026-11-25', evidence: sourced('1', 'day', period),
    openingWip: noChange, closingWip: noChange, replenishment: noChange, outsidePeriodWork: noChange, channels: [] }));
  return { baseline: { id: 'shop', version: 'v1', description: 'Existing bakery', source: 'Synthetic baseline', period: { start: '2026-01-01', end: '2026-12-31' } },
    operational: { openingWip: [] },
    growth: { currency: 'PLN', taxBasis: 'net', horizon: { start: '2026-12-31', operatingStart: '2027-01-01', end: '2027-03-31' }, calendar, cases } };
}

it('reproduces AE2 from earned sales and separately dated receipts and OPEX', () => {
  const result = evaluateGrowthEconomics(fixture());
  for (const [i, report] of result.cases.entries()) {
    expect(report.opening).toMatchObject({ capex: { value: '12000.00' }, cashBalance: { value: '-12000.00' }, breakEven: null });
    expect(report.months.map(row => row.cashBalance.value)).toEqual(Array(3).fill(`${1000 + i * 1000}.00`));
    expect(report.months.map(row => row.breakEven?.value)).toEqual(Array(3).fill('8000.00'));
    expect(report.months[2].cumulativeCash.value).toBe(`${-9000 + i * 3000}.00`);
    expect(report.recovery.status).toBe('not-recovered');
  }
});

it('counts installments once, discloses late and unpaid amounts, and preserves known cash for undated amounts', () => {
  const input = fixture();
  const row = input.growth.cases[1];
  row.sales = [sale('invoice', '2027-01-20', '50', [payment('first', '2027-01-20', '400'), payment('last', '2027-03-20', '600')])];
  row.costs = [];
  row.cash.push({ id: 'refill', date: '2027-02-01', kind: 'replenishment', amount: pln('100') });
  const calculate = () => evaluateGrowthEconomics(input).cases[1];
  expect(calculate().months.map(m => [m.revenue.value, m.cashBalance.value])).toEqual([['1000.00', '400.00'], ['0.00', '-100.00'], ['0.00', '600.00']]);
  row.sales[0].settlements[1].date = '2027-04-01';
  expect(calculate().payments).toContainEqual(expect.objectContaining({ id: 'last', accrualId: 'invoice', timing: 'after-horizon', signedAmount: '600.00' }));
  expect(calculate().months[2].cashBalance.value).toBe('0.00');
  row.sales[0].settlements[1].date = null;
  expect(calculate().months[0].cashBalance).toMatchObject({ status: 'unverified', value: null, knownSubtotal: '400.00' });
  row.sales[0].settlements.pop();
  expect(calculate().months[0].cashBalance.value).toBeNull();
  row.sales[0].unsettled = pln('600');
  expect(calculate().accruals[0].unsettled).toBe('600.00');
  expect(calculate().months[0].cashBalance.value).toBe('400.00');
});

it('distinguishes gross margin, contribution, operating and cash, retaining known figures if rent is missing', () => {
  const input = fixture(); const row = input.growth.cases[1]; const date = '2027-01-20';
  row.sales = [sale('invoice', date, '10', [payment('receipt', date, '180')], '20')];
  row.costs = [cost('product', date, '60', { behavior: 'variable', grossCost: true }), cost('energy', date, '40', { behavior: 'variable' }),
    cost('rent', date, '50', { category: 'rent', settlements: [payment('rent-paid', date, '30')], unsettled: pln('20') })];
  row.breakEven = { kind: 'constant-ratio', evidence: sourced('1', 'day', period), mix: [{ productId: 'A', channel: 'shop', share: sourced('1', 'ratio', period) }] };
  const month = () => evaluateGrowthEconomics(input).cases[1].months[0];
  expect(month()).toMatchObject({ grossMargin: { value: '140.00' }, contribution: { value: '100.00' }, operatingResult: { value: '50.00' },
    cashBalance: { value: '50.00' }, receipts: { value: '180.00' }, paidOpex: { value: '130.00' }, breakEven: { value: '100.00' },
    ratios: { perPiece: { value: '10.00' }, perBatch: { value: null }, perPersonHour: { value: null }, perBottleneckMinute: { value: null } } });
  row.costs[2].amount = missing('PLN');
  expect(month()).toMatchObject({ contribution: { value: '100.00' }, operatingResult: { value: null },
    cashBalance: { value: null, knownSubtotal: '50.00' }, ownerNet: { value: null } });
});

it.each([
  ['1', '0.5', '0.01', 'qualified', '0.02'], // 0.01 / 0.975 rounds UP, not to nearest
  ['1', '20', '1', 'no-finite-solution', null],
  ['1', '21', '1', 'no-finite-solution', null],
  ['1', '20', '0', 'qualified', '0.00'],
  ['1', '21', '0', 'unverified', null],
  ['0', '0', '1', 'unverified', null],
])('uses an exact mixed-cost threshold for sold %s, variable %s and fixed %s', (units, variable, fixed, status, value) => {
  const input = fixture(); const row = input.growth.cases[1]; const date = '2027-01-20';
  row.sales = [sale('invoice', date, units, [], units === '0' ? '0' : '20')];
  row.costs = [cost('variable', date, variable, { behavior: 'variable' }), cost('fixed', date, fixed)];
  row.breakEven = { kind: 'constant-ratio', evidence: sourced('1', 'day', period), mix: [{ productId: 'A', channel: 'shop', share: sourced('1', 'ratio', period) }] };
  const threshold = () => evaluateGrowthEconomics(input).cases[1].months[0].breakEven;
  expect(threshold()).toMatchObject({ status, value });
  row.breakEven.mix[0].share = missing('ratio');
  expect(threshold()).toMatchObject({ status: 'unverified', value: null });
});

it('nets same-day flows and reports first recovery after the final CAPEX, including a later drop', () => {
  const input = fixture(); const row = input.growth.cases[1];
  row.sales = []; row.costs = zeroMaterialCosts();
  row.cash = [
    { ...payment('opening', '2026-12-31', '100'), kind: 'capex' },
    { ...payment('early-crossing', '2027-01-05', '150'), kind: 'other-in' },
    { ...payment('final-capex', '2027-02-01', '100'), kind: 'capex' },
    { ...payment('receipt', '2027-02-01', '60'), kind: 'other-in' },
    { ...payment('deposit', '2027-02-01', '20'), kind: 'deposit' },
    { ...payment('later-crossing', '2027-02-02', '20'), kind: 'other-in' },
    { ...payment('later-drop', '2027-03-01', '20'), kind: 'other-out' },
    { ...payment('outside-capex', '2027-04-01', '100'), kind: 'capex' },
  ];
  const report = () => evaluateGrowthEconomics(input).cases[1].recovery;
  expect(report()).toMatchObject({ status: 'recovered', finalCapexDate: '2027-02-01', date: '2027-02-02', laterDropDate: '2027-03-01' });
  expect(report().daily).toContainEqual(expect.objectContaining({ date: '2027-02-01', cumulativeCash: '-10.00' }));
  row.cash.splice(5, 1);
  expect(report()).toMatchObject({ status: 'not-recovered', date: null });
  input.growth.calendar[1].replenishment = missing('day');
  expect(report().status).toBe('unverified');
  row.cash = [{ ...payment('none', null, '0'), kind: 'capex' }];
  expect(report().status).toBe('no-capex');
});

it('uses all three aligned case values for the assumption envelope, never a confidence interval', () => {
  const input = fixture();
  const envelope = () => evaluateGrowthEconomics(input).ranges.find(row => row.period.key === '2027-01');
  expect(envelope()?.metrics.cashBalance).toMatchObject({ status: 'qualified', min: '1000.00', max: '3000.00' });
  const base = input.growth.cases[1];
  base.sales[0].units = sourced('600', 'piece', period);
  base.sales[0].settlements[0].amount = pln('12000');
  base.drivers[0].assumption = sourced('600', 'piece', period);
  expect(envelope()?.metrics.cashBalance).toMatchObject({ status: 'qualified', min: '1000.00', max: '4000.00' });
  input.growth.cases[2].drivers[0].assumption = missing('piece');
  const result = evaluateGrowthEconomics(input);
  expect(result.ranges[1].metrics.cashBalance).toMatchObject({ status: 'unverified', min: null, max: null });
  expect(result.cases[2].months[0].cashBalance.value).toBe('3000.00');
});

it('compares a later synthetic observation against the pinned case and range, rejecting incompatible evidence', () => {
  const report = evaluateGrowthEconomics(fixture());
  const observation = { caseKind: 'base', metric: 'cashBalance', period: { start: '2027-01-01', end: '2027-01-31' },
    basis: { ...report.basis, baseline: { id: report.basis.baseline.id, version: report.basis.baseline.version, period: report.basis.baseline.period } },
    unit: 'PLN', value: '1500', source: 'Synthetic aggregate', measuredAt: '2027-02-01', classification: 'synthetic' } as const;
  expect(compareGrowthObservation(report, observation)).toMatchObject({ status: 'compared', delta: '-500.00', inRange: true, classification: 'synthetic' });
  expect(compareGrowthObservation(report, { ...observation, period: { ...observation.period, end: '2027-01-25' } }).status).toBe('unverified');
  expect(compareGrowthObservation(report, { ...observation, measuredAt: '2026-12-01' }).status).toBe('unverified');
  expect(compareGrowthObservation(report, { ...observation, basis: { ...observation.basis, taxBasis: 'gross' } }).status).toBe('unverified');
  expect(compareGrowthObservation(report, { ...observation, value: null }).status).toBe('unverified');
});

const january = { start: '2027-01-01', end: '2027-01-31' };
const jan = (value: string, unit = 'PLN') => sourced(value, unit, '2027-01');
function alignedEvidence(input: ReturnType<typeof fixture>): GrowthPeriodEvidence {
  return { caseKind: 'base', period: january, baselineId: input.baseline.id, baselineVersion: input.baseline.version, taxBasis: input.growth.taxBasis };
}

it('allocates 30 minutes at 60 PLN/hour once and uses only matching positive ratio denominators', () => {
  const input = fixture(); const base = input.growth.cases[1]; const date = '2027-01-20';
  base.sales = [sale('sale', date, '10', [payment('receipt', date, '200')])];
  base.costs = [cost('labor', date, '30', { category: 'labor', behavior: 'variable' })];
  base.labor = [{ roleId: 'baker', costId: 'labor', basis: 'allocated-time', allocations: ['A', 'B'].map(productId => ({ productId, share: jan('0.5', 'ratio') })) }];
  const evidence: GrowthPeriodEvidence = { ...alignedEvidence(input), laborTime: [{ costId: 'labor', personMinutes: jan('30', 'person-min'), hourlyRate: jan('60', 'PLN/person-hour') }],
    denominators: { batches: jan('1', 'batch'), personMinutes: jan('120', 'person-min'), bottleneckMinutes: jan('20', 'min') } };
  const report = () => evaluateGrowthEconomics(input, [evidence]).cases[1];
  expect(report().labor).toMatchObject([{ costId: 'labor', basis: 'allocated-time', status: 'qualified', amount: '30.00',
    allocations: [{ productId: 'A', personMinutes: '15.00', amount: '15.00' }, { productId: 'B', personMinutes: '15.00', amount: '15.00' }] }]);
  expect(report().months[0]).toMatchObject({ opex: { value: '30.00' }, ratios: {
    perBatch: { value: '170.00' }, perPersonHour: { value: '85.00' }, perBottleneckMinute: { value: '8.50' } } });
  base.labor[0].allocations = [];
  evidence.denominators!.personMinutes = jan('0', 'person-min');
  expect(report().labor[0]).toMatchObject({ status: 'unverified', amount: '30.00' });
  expect(report().months[0]).toMatchObject({ contribution: { value: '170.00' }, repeatability: { status: 'unverified' }, ratios: { perPersonHour: { value: null } } });
});

it('only closes a pinned 10 kg WIP boundary when the month owner reconciles 4 kg replacement and its 36 PLN cost is linked once', () => {
  const input = fixture(); const base = input.growth.cases[1]; const date = '2027-01-20';
  input.operational.openingWip = [{ id: 'wip', batchId: 'batch:A', operationId: 'prep', startedAt: '2026-11-24T20:00:00+01:00', quantity: { value: '10000', unit: 'g' },
    evidence: sourced('10000', 'g'), priorLabor: missing('person-min'), priorCost: missing('PLN'), coverage: [] }];
  base.costs.push(cost('replacement-six', date, '24', { behavior: 'variable' }), cost('replacement-four', date, '36', { behavior: 'variable' }));
  const evidence: GrowthPeriodEvidence = { ...alignedEvidence(input), workingCapital: {
    report: { period: '2027-01', repeatability: { status: 'qualified', value: '0.00', unit: 'qualification', period: '2027-01', basis: 'Kalendarz i odtworzenie zapasu', reasons: [] },
      boundaryStock: [{ itemId: 'wip:wip', unit: 'g', opening: '10000', closing: '6000', sourceParts: ['replacement-six', 'replacement-four'] }],
      ledger: [{ id: 'replacement-four', expenseId: 'external-four', basis: 'WIP', amount: '36.00', evidence: [jan('16'), jan('20')] }] },
    preparationCosts: [{ expenseId: 'external-four', costId: 'replacement-four' }],
  } };
  const month = () => evaluateGrowthEconomics(input, [evidence]).cases[1].months[0];
  expect(month()).toMatchObject({ repeatability: { status: 'qualified' }, variableCost: { value: '60.00' }, paidOpex: { value: '8060.00' } });
  evidence.workingCapital!.report.repeatability.status = 'unverified';
  expect(month().repeatability?.status).toBe('unverified');
  evidence.workingCapital!.report.repeatability.status = 'qualified';
  base.costs.at(-1)!.settlements[0].date = null;
  expect(month()).toMatchObject({ repeatability: { status: 'unverified' }, cashBalance: { value: null, knownSubtotal: '1976.00' } });
});

it('does not confirm dated CAPEX recovery if an operating month omits rent', () => {
  const input = fixture(); const row = input.growth.cases[1];
  row.cash[0].amount = pln('100');
  const report = () => evaluateGrowthEconomics(input).cases[1];
  expect(report().recovery.status).toBe('recovered');
  row.costs = row.costs.filter(cost => cost.id !== 'rent-2027-01');
  expect(report().months[0].cashBalance.value).toBe('2000.00');
  expect(report().recovery.status).toBe('unverified');
});

it('marks intersecting calendar months partial and does not compute a threshold for opening', () => {
  const input = fixture();
  input.growth.horizon.operatingStart = '2027-01-15';
  input.growth.horizon.end = '2027-03-20';
  const result = evaluateGrowthEconomics(input).cases[1];
  expect(result.opening).toMatchObject({ period: { start: '2026-12-31', end: '2027-01-14' }, breakEven: null });
  expect(result.months.map(row => row.period)).toEqual([
    { key: '2027-01', start: '2027-01-15', end: '2027-01-31', partial: true },
    { key: '2027-02', start: '2027-02-01', end: '2027-02-28', partial: false },
    { key: '2027-03', start: '2027-03-01', end: '2027-03-20', partial: true },
  ]);
});

it('keeps owner economic labor, withdrawals and taxes separate from independently evidenced net income', () => {
  const input = fixture(); const row = input.growth.cases[1]; const date = '2027-01-20';
  row.cash.push({ ...payment('withdrawal', date, '100'), kind: 'owner-withdrawal' }, { ...payment('tax', date, '200'), kind: 'owner-tax' });
  const evidence: GrowthPeriodEvidence = { ...alignedEvidence(input), owner: { charges: jan('200'), net: jan('6000'), economicValue: jan('300') } };
  const month = () => evaluateGrowthEconomics(input, [evidence]).cases[1].months[0];
  expect(month()).toMatchObject({ operatingResult: { value: '2000.00' }, cashBalance: { value: '1700.00' }, ownerEconomicValue: { value: '300.00' },
    ownerTaxes: { value: '200.00' }, ownerWithdrawals: { value: '100.00' }, ownerNet: { value: '6000.00' }, ownerNetTarget: 'met' });
  evidence.owner!.charges = missing('PLN');
  expect(month()).toMatchObject({ ownerNet: { value: null }, ownerNetTarget: 'unverified', cashBalance: { value: '1700.00' } });
});

it('stops excessive operating horizons before expanding month reports', () => {
  const input = fixture();
  input.growth.horizon.end = '2037-01-01';
  expect(() => evaluateGrowthEconomics(input)).toThrow(RangeError);
});
