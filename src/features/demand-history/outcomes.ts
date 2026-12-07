import { z } from 'zod';
import { getDemandDayBounds, type BaselineSelection } from './baseline';
import { civilDateSchema, HOUR_MS, identifierSchema, zoneSchema, type HourlySource } from './schema';
import { buildHourlySeries, HourlySelectionError, type HourlySeries } from './series';

export type OutcomeScope = Pick<BaselineSelection, 'sku' | 'locationId' | 'zone' | 'targetDate'>;
const ecoSchema = z.strictObject({
  sku: identifierSchema, locationId: identifierSchema, zone: zoneSchema, targetDate: civilDateSchema,
  amountPln: z.string().trim().regex(/^-?\d{1,12}(?:[.,]\d{1,2})?$/),
  sourceId: identifierSchema, sourceVersion: identifierSchema, basis: z.string().trim().min(1).max(500),
  kind: z.enum(['reported', 'scenario']),
});
export type EcoInput = Record<keyof z.input<typeof ecoSchema>, string>;
type EcoMetric = { status: 'missing' | 'invalid' | 'mismatch' } | ({ status: 'supplied' } & z.output<typeof ecoSchema>);
export type OutcomeEconomics = Partial<Record<'waste' | 'contribution', EcoInput>>;

function qualifyEco(input: EcoInput | undefined, scope: OutcomeScope, waste: boolean): EcoMetric {
  if (!input) return { status: 'missing' };
  const parsed = ecoSchema.safeParse(input);
  if (!parsed.success || (waste && Number(parsed.data.amountPln.replace(',', '.')) < 0)) return { status: 'invalid' };
  const data = parsed.data;
  if (data.sku !== scope.sku || data.locationId !== scope.locationId || data.zone !== scope.zone || data.targetDate !== scope.targetDate) {
    return { status: 'mismatch' };
  }
  return { status: 'supplied', ...data };
}

type Totals = Extract<HourlySeries, { kind: 'result' }>['totals'];
type Report = {
  source: Omit<HourlySource, 'rows'>; readAt: number; expectedHours: number; totals: Totals;
  eco: Record<'waste' | 'contribution', EcoMetric>;
};
export type DemandOutcome = { kind: 'pending' }
  | (Report & { kind: 'empty' })
  | (Report & { kind: 'partial' | 'observed'; censored: boolean });

/** A single local snapshot, not estimated demand or the result of either proposed quantity. */
export function buildDemandOutcome(snapshot: HourlySource, scope: OutcomeScope, producer: string, readAt: number,
  economics: OutcomeEconomics = {},
): DemandOutcome {
  const { targetDate, sku, zone, locationId } = scope;
  const { startMs, endMs } = getDemandDayBounds(targetDate, zone);
  if (readAt < endMs) return { kind: 'pending' };
  if (snapshot.sourceId !== producer || snapshot.zone !== zone || snapshot.locationId !== locationId) {
    throw new HourlySelectionError('Źródło obserwacji musi odpowiadać producentowi, lokalizacji i strefie zapisanej rekomendacji.');
  }
  const series = buildHourlySeries(snapshot, { sku, zone, startDate: targetDate, endDate: targetDate });
  const expectedHours = (endMs - startMs) / HOUR_MS;
  const eco = { waste: qualifyEco(economics.waste, scope, true), contribution: qualifyEco(economics.contribution, scope, false) };
  const unknown = { total: null, observed: 0, expected: expectedHours };
  const report = { source: series.source, readAt, expectedHours, eco,
    totals: series.totals ?? { soldPieces: unknown, stockoutMinutes: unknown, wastePieces: unknown } };
  if (series.kind === 'empty') return { ...report, kind: 'empty' };
  const kind = Object.values(series.totals).every(metric => metric.observed === metric.expected) ? 'observed' : 'partial';
  return { ...report, kind, censored: (series.totals.stockoutMinutes.total ?? 0) > 0 };
}
