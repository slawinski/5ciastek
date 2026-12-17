import * as migration_20261124_172929_mvp_zero from './20261124_172929_mvp_zero';
import * as migration_20261125_155445_mvp_one from './20261125_155445_mvp_one';
import * as migration_20261127_093515_mvp_two_comparisons from './20261127_093515_mvp_two_comparisons';
import * as migration_20261127_160015_production_plans from './20261127_160015_production_plans';
import * as migration_20261202_173815_sales_admissions from './20261202_173815_sales_admissions';
import * as migration_20261203_121312_workforce from './20261203_121312_workforce';
import * as migration_20261203_200444_b2b_orders from './20261203_200444_b2b_orders';
import * as migration_20261207_102018_demand_recommendations from './20261207_102018_demand_recommendations';
import * as migration_20261207_111857_fermentation_observations from './20261207_111857_fermentation_observations';
import * as migration_20261207_133919_quality_journal from './20261207_133919_quality_journal';
import * as migration_20261207_150143_kopiec_intelligence from './20261207_150143_kopiec_intelligence';
import * as migration_20261208_131929_production_records from './20261208_131929_production_records';
import * as migration_20261210_153603_recipe_archive from './20261210_153603_recipe_archive';
import * as migration_20261210_185837_recipe_procedures from './20261210_185837_recipe_procedures';
import * as migration_20261210_215640_dough_portion_formats from './20261210_215640_dough_portion_formats';
import * as migration_20261217_171835_baking_profiles from './20261217_171835_baking_profiles';

export const migrations = [
  {
    up: migration_20261124_172929_mvp_zero.up,
    down: migration_20261124_172929_mvp_zero.down,
    name: '20261124_172929_mvp_zero',
  },
  {
    up: migration_20261125_155445_mvp_one.up,
    down: migration_20261125_155445_mvp_one.down,
    name: '20261125_155445_mvp_one',
  },
  {
    up: migration_20261127_093515_mvp_two_comparisons.up,
    down: migration_20261127_093515_mvp_two_comparisons.down,
    name: '20261127_093515_mvp_two_comparisons',
  },
  {
    up: migration_20261127_160015_production_plans.up,
    down: migration_20261127_160015_production_plans.down,
    name: '20261127_160015_production_plans',
  },
  {
    up: migration_20261202_173815_sales_admissions.up,
    down: migration_20261202_173815_sales_admissions.down,
    name: '20261202_173815_sales_admissions',
  },
  {
    up: migration_20261203_121312_workforce.up,
    down: migration_20261203_121312_workforce.down,
    name: '20261203_121312_workforce',
  },
  {
    up: migration_20261203_200444_b2b_orders.up,
    down: migration_20261203_200444_b2b_orders.down,
    name: '20261203_200444_b2b_orders',
  },
  {
    up: migration_20261207_102018_demand_recommendations.up,
    down: migration_20261207_102018_demand_recommendations.down,
    name: '20261207_102018_demand_recommendations',
  },
  {
    up: migration_20261207_111857_fermentation_observations.up,
    down: migration_20261207_111857_fermentation_observations.down,
    name: '20261207_111857_fermentation_observations',
  },
  {
    up: migration_20261207_133919_quality_journal.up,
    down: migration_20261207_133919_quality_journal.down,
    name: '20261207_133919_quality_journal',
  },
  {
    up: migration_20261207_150143_kopiec_intelligence.up,
    down: migration_20261207_150143_kopiec_intelligence.down,
    name: '20261207_150143_kopiec_intelligence',
  },
  {
    up: migration_20261208_131929_production_records.up,
    down: migration_20261208_131929_production_records.down,
    name: '20261208_131929_production_records',
  },
  {
    up: migration_20261210_153603_recipe_archive.up,
    down: migration_20261210_153603_recipe_archive.down,
    name: '20261210_153603_recipe_archive',
  },
  {
    up: migration_20261210_185837_recipe_procedures.up,
    down: migration_20261210_185837_recipe_procedures.down,
    name: '20261210_185837_recipe_procedures',
  },
  {
    up: migration_20261210_215640_dough_portion_formats.up,
    down: migration_20261210_215640_dough_portion_formats.down,
    name: '20261210_215640_dough_portion_formats',
  },
  {
    up: migration_20261217_171835_baking_profiles.up,
    down: migration_20261217_171835_baking_profiles.down,
    name: '20261217_171835_baking_profiles'
  },
];
