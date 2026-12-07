import { z } from 'zod';
import { scenarioSchema, savedInputSchema, type SavedInput } from './schema';
import { reportSchema, runBodySchema } from './report-schema';
import { scenarioV2Schema, savedInputV2Schema, type SavedInputV2 } from './schema-v2';
import { monthReportSchema } from '../economics-investment/month';
import { investmentReportSchema } from '../economics-investment/investment';
import { scenarioGrowthSchema, savedGrowthInputSchema, growthPeriodInputSchema, MAX_GROWTH_OPERATING_MONTHS, ENGINE_V3 } from './schema-growth';
import type { evaluateScenarioGrowth } from './evaluate-growth';
import { rangeMetrics } from '../economics-investment/growth';

export const versionedScenarioSchema = z.discriminatedUnion('schemaVersion', [scenarioSchema, scenarioV2Schema, scenarioGrowthSchema]);
export const versionedSavedInputSchema = z.union([savedInputSchema, savedInputV2Schema, savedGrowthInputSchema]);
export const reportV2Schema = reportSchema.extend({ engineVersion: z.literal('investment-scenario/2'),
  monthly: monthReportSchema.nullable(),
  // Existing v2 runs predate U6; retain their exact stored output on read/replay.
  investment: investmentReportSchema.optional(),
  process: reportSchema.shape.process.extend({
    laborExposure: z.record(z.string(), z.strictObject({ before: z.number().nonnegative(), inside: z.number().nonnegative(), after: z.number().nonnegative() })),
    closingWip: z.array(z.strictObject({ operationId: z.string(), batchId: z.string(), start: z.string(), plannedEnd: z.string() })),
    windowChecks: z.array(z.strictObject({ windowId: z.string(), operationId: z.string(), status: z.enum(['checked', 'violated', 'unverified']), waitingMinutes: z.number().nullable(), excessMinutes: z.number().nullable(), source: z.string().nullable() })),
  }),
  recipeRequirements: z.array(reportSchema.shape.recipeRequirements.element.extend({ batchId: z.string() })),
  stock: reportSchema.shape.stock.extend({
    boundaries: z.strictObject({ opening: reportSchema.shape.stock.shape.lots, closing: reportSchema.shape.stock.shape.lots }),
    coverage: z.array(z.strictObject({ batchId: z.string(), status: z.enum(['verified', 'unverified']), ingredientId: z.number(), required: z.string(), fromWip: z.string(), allocated: z.string(), missing: z.string(), at: z.string().nullable() })),
    openingDepletion: z.array(z.strictObject({ lotId: z.string(), itemId: z.string(), unit: z.string().nullable(), opening: z.string().nullable(), closing: z.string().nullable(), sourceParts: z.array(z.string()) })),
  }),
});
export const runBodyV2Schema = z.strictObject({ input: savedInputV2Schema, output: reportV2Schema });

const date = z.string().date();
const amount = z.string().regex(/^-?\d+(?:\.\d+)?$/).nullable();
const exact = z.strictObject({ numerator: z.string().regex(/^-?\d+$/), denominator: z.string().regex(/^[1-9]\d*$/) });
const reasons = z.array(z.strictObject({ inputId: z.string(), reason: z.string() }));
const evidence = { inputIds: z.array(z.string()), reasons };
const qualification = z.enum(['qualified', 'unverified']);
const metricFields = { ...evidence, knownSubtotal: amount.unwrap(), unit: z.string() };
const metric = z.discriminatedUnion('status', [
  z.strictObject({ ...metricFields, status: z.literal('qualified'), exact, value: amount.unwrap() }),
  z.strictObject({ ...metricFields, status: z.literal('unverified'), exact: z.null(), value: z.null() }),
]);
const period = z.strictObject({ key: z.string(), start: date, end: date, partial: z.boolean() });
const growthSupport = growthPeriodInputSchema.omit({ preparationCosts: true }).extend({
  caseKind: scenarioGrowthSchema.shape.growth.shape.cases.element.shape.kind,
  baselineId: z.string(), baselineVersion: z.string(), taxBasis: z.enum(['gross', 'net']),
  workingCapital: z.strictObject({ report: monthReportSchema.pick({ period: true, repeatability: true, boundaryStock: true, ledger: true }), preparationCosts: growthPeriodInputSchema.shape.preparationCosts }).optional(),
});
const bucket = z.strictObject({ period, support: growthSupport.nullable(),
  breakEven: z.union([metric, z.strictObject({ ...metricFields, status: z.enum(['unverified', 'no-finite-solution']), knownSubtotal: z.null(), exact: z.null(), value: z.null() })]).nullable(),
  repeatability: z.strictObject({ ...evidence, status: qualification }).nullable(),
  revenue: metric, grossCost: metric, grossMargin: metric, variableCost: metric, fixedCost: metric, contribution: metric, operatingResult: metric, opex: metric,
  ownerNet: metric, ownerNetTarget: z.enum(['unverified', 'met', 'not-met']), ownerCharges: metric, ownerEconomicValue: metric, recurringCash: metric.nullable(),
  ratios: z.strictObject({ perPiece: metric, perBatch: metric, perPersonHour: metric, perBottleneckMinute: metric }),
  receipts: metric, paidOpex: metric, capex: metric, deposit: metric, initialStock: metric, replenishment: metric, ownerWithdrawals: metric, ownerTaxes: metric,
  cashBalance: metric, cumulativeCash: metric,
});
const growth = scenarioGrowthSchema.shape.growth.shape;
const growthCase = growth.cases.element.shape;
const range = z.discriminatedUnion('status', [
  z.strictObject({ ...evidence, reasons: z.array(z.never()).length(0), status: z.literal('qualified'), min: amount.unwrap(), max: amount.unwrap(), exact: z.strictObject({ min: exact, max: exact }) }),
  z.strictObject({ ...evidence, status: z.literal('unverified'), min: z.null(), max: z.null(), exact: z.null() }),
]);
const economics = z.strictObject({
  basis: z.strictObject({ baseline: scenarioGrowthSchema.shape.baseline, currency: growth.currency, taxBasis: growth.taxBasis }), horizon: growth.horizon,
  rangeKind: z.literal('assumptions-only'), ranges: z.array(z.strictObject({ period, metrics: z.record(z.enum(rangeMetrics), range) })).max(MAX_GROWTH_OPERATING_MONTHS + 1),
  cases: z.array(z.strictObject({ kind: growthCase.kind, rationale: growthCase.rationale, drivers: growthCase.drivers,
    opening: bucket.nullable(), months: z.array(bucket).max(MAX_GROWTH_OPERATING_MONTHS),
    accruals: z.array(z.strictObject({ id: z.string(), kind: z.enum(['sale', 'cost']), date, amount, unsettled: amount, settlementIds: z.array(z.string()) })),
    payments: z.array(z.strictObject({ id: z.string(), accrualId: z.string().nullable(), kind: z.union([growthCase.cash.element.shape.kind, z.enum(['receipt', 'opex'])]), date: date.nullable(), signedAmount: amount, timing: z.enum(['undated', 'after-horizon', 'in-horizon']) })),
    cashTiming: reasons,
    recovery: z.strictObject({ status: z.enum(['unverified', 'no-capex', 'recovered', 'not-recovered']), finalCapexDate: date.nullable(), date: date.nullable(), laterDropDate: date.nullable(), reasons,
      daily: z.array(z.strictObject({ date, inputIds: z.array(z.string()), knownCashBalance: amount.unwrap(), cumulativeCash: amount.unwrap() })) }),
    labor: z.array(z.strictObject({ costId: z.string(), roleId: z.string().nullable(), basis: growthCase.labor.element.shape.basis.nullable(), amount, status: qualification, reasons,
      allocations: z.array(z.strictObject({ productId: z.string(), personMinutes: amount, amount })) })),
  })).length(3),
});
const disposition = z.enum(['feasible', 'unverified', 'infeasible']);
export const reportGrowthSchema = z.strictObject({
  engineVersion: z.literal(ENGINE_V3), economics,
  process: reportV2Schema.shape.process, stock: reportV2Schema.shape.stock, recipeRequirements: reportV2Schema.shape.recipeRequirements,
  feasibility: z.strictObject({ status: disposition, scope: z.literal('supplied-schedule-not-demand'), cases: z.array(z.strictObject({ kind: growthCase.kind, status: disposition,
    reasons: z.array(z.strictObject({ code: z.enum(['missing-evidence', 'calendar-gap', 'boundary-gap', 'overnight-overlap', 'unattributed-labor', 'process-constraint', 'stock-evidence', 'family-constraint', 'sale-window', 'channel-capacity', 'ready-shortfall', 'allocation-gap']),
      scope: z.enum(['schedule', 'production', 'stock', 'family', 'service', 'payment']), status: z.enum(['unverified', 'infeasible']), identity: z.string(), detail: z.string(), date: date.optional() })),
    sales: z.array(z.strictObject({ saleId: z.string(), date, productId: z.string(), channel: z.string(), dueBy: z.string().nullable(), plannedUnits: amount, readyUnits: amount })),
  })).length(3) }),
}) satisfies z.ZodType<ReturnType<typeof evaluateScenarioGrowth>>;
export const runBodyGrowthSchema = z.strictObject({ input: savedGrowthInputSchema, output: reportGrowthSchema }).refine(({ input: { input }, output }) => {
  const { baseline, growth } = input;
  const { cases, basis, horizon } = output.economics;
  return JSON.stringify(basis) === JSON.stringify({ baseline, currency: growth.currency, taxBasis: growth.taxBasis }) &&
    JSON.stringify(horizon) === JSON.stringify(growth.horizon) && growth.cases.every((row, i) => row.kind === cases[i].kind && row.kind === output.feasibility.cases[i].kind);
}, 'Wynik nie odpowiada zapisanej podstawie rozwoju.');
export const versionedRunBodySchema = z.union([runBodySchema, runBodyV2Schema, runBodyGrowthSchema]);

export function economicInput(saved: SavedInputV2): SavedInput {
  return { publications: saved.publications, input: { ...saved.input, schemaVersion: 1,
    products: saved.input.products.map(product => ({ ...product,
      target: saved.input.batches.filter(batch => batch.productId === product.id).reduce((total, batch) => total + batch.target, 0),
      readyOperationId: saved.input.batches.find(batch => batch.productId === product.id)!.readyOperationId,
    })),
  } };
}
