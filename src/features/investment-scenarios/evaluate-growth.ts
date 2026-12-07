import { evaluateGrowthEconomics, type GrowthPeriodEvidence } from '../economics-investment/growth';
import { evaluateEconomics } from '../economics-investment/evaluate';
import { evaluateMonth } from '../economics-investment/month';
import { evaluateGrowthFeasibility } from './growth-feasibility';
import { ENGINE_V3, type SavedGrowthInput } from './schema-growth';
import { economicInput } from './versioned';

export function evaluateScenarioGrowth(saved: SavedGrowthInput) {
  const { process, stock: { recipeRequirements, ...stock }, ...feasibility } = evaluateGrowthFeasibility(saved);
  const { baseline, growth, operational } = saved.input;
  const month = operational.month;
  const monthDates = month ? growth.calendar.filter(day => day.date.startsWith(month.period)) : [];
  const matchingCalendar = month && monthDates.length === month.calendar.length && month.calendar.every(day =>
    monthDates.some(row => row.date === day.date && row.profileDate !== null && row.profileDate === day.productionProfile && row.profileDate === day.salesProfile));
  const monthly = operational.openingWip.length && month?.taxBasis === growth.taxBasis && matchingCalendar
    ? evaluateMonth({ input: operational, publications: saved.publications }, process, stock, evaluateEconomics(economicInput({ input: operational, publications: saved.publications }), stock, process)) : null;
  const evidence: GrowthPeriodEvidence[] = growth.cases.flatMap(row => (row.periodEvidence ?? []).map(item => ({
    caseKind: row.kind, period: item.period, baselineId: baseline.id, baselineVersion: baseline.version,
    taxBasis: growth.taxBasis, denominators: item.denominators, owner: item.owner, laborTime: item.laborTime,
    ...(monthly && monthly.period === item.period.start.slice(0, 7) ? { workingCapital: {
      report: { period: monthly.period, repeatability: monthly.repeatability, boundaryStock: monthly.boundaryStock, ledger: monthly.ledger },
      preparationCosts: item.preparationCosts,
    } } : {}),
  })));
  const economics = evaluateGrowthEconomics(saved.input, evidence);
  return { engineVersion: ENGINE_V3, process, stock, recipeRequirements, feasibility, economics };
}
