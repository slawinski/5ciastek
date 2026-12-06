import { evaluateGrowthEconomics } from '../economics-investment/growth';
import { evaluateGrowthFeasibility } from './growth-feasibility';
import { ENGINE_V3, type SavedGrowthInput } from './schema-growth';

export function evaluateScenarioGrowth(saved: SavedGrowthInput) {
  const { process, stock: { recipeRequirements, ...stock }, ...feasibility } = evaluateGrowthFeasibility(saved);
  // Opening-week economics and its monthly basis are not incremental growth evidence.
  const economics = evaluateGrowthEconomics(saved.input);
  return { engineVersion: ENGINE_V3, process, stock, recipeRequirements, feasibility, economics };
}
