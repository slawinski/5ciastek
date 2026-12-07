import { z } from 'zod';
import {
  civilDateSchema, DAY_MS, FEATURE_KEYS, formatLocalHour, HOUR_MS, identifierSchema, MAX_SELECTION_DAYS, zoneSchema,
  type HourlyObservation, type HourlySource, type HourlyZone,
} from './schema';
import { buildHourlySeries } from './series';

const referenceText = z.string().trim().min(1).max(256);
const dateBasisSchema = z.strictObject({
  date: civilDateSchema,
  verdict: z.enum(['comparable', 'material-mismatch', 'material-unknown']),
  basis: referenceText,
  sourceRef: referenceText,
});
const offsetDateTime = z.iso.datetime({ offset: true });
const targetFeature = z.strictObject({
  material: z.boolean(),
  evidence: z.strictObject({
    rawValue: z.union([z.string().max(256), z.number(), z.boolean(), z.null()]),
    sourceRef: referenceText,
    firstKnownAt: z.string().refine(value =>
      /T\d{2}:\d{2}:\d{2}/i.test(value) && offsetDateTime.safeParse(value.toUpperCase()).success,
    ).nullable(),
  }).optional(),
}).optional();
const targetFeaturesSchema = z.strictObject({
  weekday: targetFeature, season: targetFeature, holiday: targetFeature,
  weather: targetFeature, promotion: targetFeature, localEvent: targetFeature,
});
export const batchSchema = z.strictObject({
  pieces: z.int().positive(),
  timeType: z.enum(['bake', 'ready']),
  localTime: offsetDateTime.refine(value => /^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(value)),
});
const batchesSchema = z.array(batchSchema).optional();
export type BatchInput = z.input<typeof batchSchema>;
export type BatchProposal = { kind: 'unspecified' } | { kind: 'zero-quantity' }
  | { kind: 'unconfirmed'; batches: BatchInput[] };

export const baselineSelectionSchema = z.strictObject({
  sku: identifierSchema, zone: zoneSchema, locationId: identifierSchema,
  targetDate: civilDateSchema, startDate: civilDateSchema, endDate: civilDateSchema,
  comparableDates: z.array(dateBasisSchema).max(MAX_SELECTION_DAYS),
  targetFeatures: targetFeaturesSchema.optional(),
  batches: batchesSchema,
});

export type BaselineSelection = z.input<typeof baselineSelectionSchema>;
type DateBasis = z.output<typeof dateBasisSchema>;
type DayReason = 'different-weekday' | 'different-day-length' | 'day-not-closed' | 'incomplete-hours'
  | 'stockout' | 'not-selected' | 'material-mismatch' | 'material-unknown';
type FeatureKey = typeof FEATURE_KEYS[number];
type FeatureEvidence = NonNullable<HourlyObservation['features'][FeatureKey]>;
type FeatureAssessment = { status: 'unassessed' } | {
  status: 'matched' | 'mismatch' | 'unavailable'; material: boolean;
  targetSourceRef: string | null; historySourceRefs: string[];
};
type DayCoverage = {
  date: string; expectedHours: number; uncensoredHours: number;
  features: Record<FeatureKey, FeatureAssessment>;
};
const LIMITATIONS = [
  'sales-not-demand', 'source-receipt-not-producer-availability', 'planner-declared-comparability',
  'full-civil-day-coverage-required', 'empirical-spread-not-forecast-interval',
] as const;
export type BaselineDay = DayCoverage & (
  | { kind: 'included'; basis: DateBasis; soldPieces: number; recordIds: string[] }
  | { kind: 'excluded'; basis: DateBasis | null; reasons: DayReason[] }
);

type BaselineContext = {
  method: 'comparable-day-median/v1';
  scope: Omit<BaselineSelection, 'comparableDates' | 'targetFeatures' | 'batches'>;
  source: Omit<HourlySource, 'rows'>;
  cutoffMs: number;
  dataThroughDate: string | null;
  days: BaselineDay[];
  limitations: typeof LIMITATIONS;
};

export type DemandBaseline = BaselineContext & (
  | { kind: 'no-basis'; includedCount: number; minimumDates: 3 }
  | { kind: 'qualified'; exactMedian: number; quantity: number; rounding: 'ceiling';
      spread: { kind: 'empirical'; min: number; max: number; sampleCount: number }; batchProposal: BatchProposal }
);

export class BaselineSelectionError extends Error {
  override name = 'BaselineSelectionError';
}

const civilMidnight = (date: string) => Date.parse(`${date}T00:00:00Z`);

function usableEvidence(evidence: FeatureEvidence | undefined, cutoffMs: number): evidence is FeatureEvidence {
  if (!evidence || evidence.rawValue === null || evidence.firstKnownAt === null) return false;
  const knownMs = Date.parse(evidence.firstKnownAt);
  // Date.parse truncates sub-millisecond digits; evidence just past the cutoff must stay unavailable.
  return knownMs < cutoffMs || (knownMs === cutoffMs && !/\.\d{3}\d*[1-9]/.test(evidence.firstKnownAt));
}

function assessFeature(
  key: FeatureKey, declaration: z.output<typeof targetFeature>,
  buckets: Pick<HourlyObservation, 'features'>[], cutoffMs: number,
): FeatureAssessment {
  if (!declaration) return { status: 'unassessed' };
  const target = usableEvidence(declaration.evidence, cutoffMs) ? declaration.evidence : null;
  const history = buckets.map(bucket => bucket.features[key]).filter(evidence => usableEvidence(evidence, cutoffMs));
  // A sparse daily label needs at least one usable value. Never treat a known conflicting label as a match.
  const status = !target || history.length === 0 ? 'unavailable'
    : history.some(evidence => evidence.rawValue !== target.rawValue) ? 'mismatch' : 'matched';
  return {
    status, material: declaration.material, targetSourceRef: target?.sourceRef ?? null,
    historySourceRefs: [...new Set(history.map(evidence => evidence.sourceRef))].sort(),
  };
}

/** Local civil bounds (end exclusive) for a supported v1 date and zone. */
export function getDemandDayBounds(date: string, zone: HourlyZone): { startMs: number; endMs: number } {
  if (!civilDateSchema.safeParse(date).success || !zoneSchema.safeParse(zone).success) {
    throw new BaselineSelectionError('Wybierz poprawną datę i strefę.');
  }
  const midnight = (utcMs: number) => {
    const datePart = new Date(utcMs).toISOString().slice(0, 10);
    // Neither v1 zone changes offset between local and UTC midnight in the supported years.
    return Date.parse(`${datePart}T00:00:00${formatLocalHour(utcMs, zone).slice(-6)}`);
  };
  const utcMs = civilMidnight(date);
  return { startMs: midnight(utcMs), endMs: midnight(utcMs + DAY_MS) };
}

/** Use the new quantity and replacement split when validating a correction. */
export function validateBatchProposal(
  target: Pick<BaselineSelection, 'targetDate' | 'zone'>, quantity: number, batches?: BatchInput[],
): BatchProposal {
  getDemandDayBounds(target.targetDate, target.zone);
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new BaselineSelectionError('Podaj nieujemną całkowitą liczbę sztuk.');
  }
  const parsed = batchesSchema.safeParse(batches);
  if (!parsed.success) throw new BaselineSelectionError('Podaj dodatnie całkowite partie oraz datę, godzinę i offset.');
  if (!parsed.data?.length) return { kind: quantity === 0 ? 'zero-quantity' : 'unspecified' };

  let remaining = quantity;
  for (const { pieces, localTime } of parsed.data) {
    const instant = Date.parse(localTime);
    if (!localTime.startsWith(`${target.targetDate}T`) || !Number.isFinite(instant)
      || formatLocalHour(instant, target.zone) !== localTime) {
      throw new BaselineSelectionError('Godzina partii i offset muszą odpowiadać dacie i strefie docelowej.');
    }
    remaining -= pieces;
    if (remaining < 0) break;
  }
  if (remaining !== 0) throw new BaselineSelectionError('Suma partii musi odpowiadać proponowanej liczbie sztuk.');
  return { kind: 'unconfirmed', batches: parsed.data };
}

/** Pure calculation from parseHourlySource output and an explicit, caller-owned cutoff. */
export function buildDemandBaseline(snapshot: HourlySource, input: BaselineSelection, cutoffMs: number): DemandBaseline {
  const parsed = baselineSelectionSchema.safeParse(input);
  if (!parsed.success) throw new BaselineSelectionError('Wybierz poprawny zakres i podaj podstawę porównania dat.');
  const { comparableDates, targetFeatures, batches, ...scope } = parsed.data;
  const { zone, locationId, sku, targetDate, startDate, endDate } = scope;
  if (zone !== snapshot.zone || locationId !== snapshot.locationId) {
    throw new BaselineSelectionError('Lokalizacja i strefa muszą odpowiadać źródłu.');
  }
  const start = civilMidnight(startDate), end = civilMidnight(endDate);
  if (end < start || end - start >= MAX_SELECTION_DAYS * DAY_MS || endDate >= targetDate) {
    throw new BaselineSelectionError('Wybierz okres od 1 do 31 dni przed datą docelową.');
  }
  const target = getDemandDayBounds(targetDate, zone);
  if (!Number.isSafeInteger(cutoffMs) || cutoffMs >= target.startMs) {
    throw new BaselineSelectionError('Moment ustalenia rekomendacji musi poprzedzać początek dnia docelowego.');
  }
  const selected = new Map<string, DateBasis>();
  for (const basis of comparableDates) {
    if (selected.has(basis.date) || basis.date < startDate || basis.date > endDate) {
      throw new BaselineSelectionError('Daty porównawcze muszą być unikalne i należeć do wybranego okresu.');
    }
    selected.set(basis.date, basis);
  }

  const series = buildHourlySeries(snapshot, { sku, zone, startDate, endDate });
  const days: BaselineDay[] = [];
  const totals: number[] = [];
  let dataThroughDate: string | null = null;
  const targetWeekday = new Date(civilMidnight(targetDate)).getUTCDay();
  const targetDuration = target.endMs - target.startMs;
  for (let cursor = start; cursor <= end; cursor += DAY_MS) {
    const civilDay = new Date(cursor);
    const date = civilDay.toISOString().slice(0, 10);
    const bounds = getDemandDayBounds(date, zone);
    const duration = bounds.endMs - bounds.startMs;
    const expectedHours = duration / HOUR_MS;
    const buckets = series.buckets.filter(bucket => bucket.hourStart.startsWith(date));
    const uncensoredHours = buckets.filter(bucket => bucket.qualification === 'uncensored').length;
    const features = Object.fromEntries(FEATURE_KEYS.map(key =>
      [key, assessFeature(key, targetFeatures?.[key], buckets, cutoffMs)],
    )) as Record<FeatureKey, FeatureAssessment>;
    const coverage = { date, expectedHours, uncensoredHours, features };
    const basis = selected.get(date);
    const reasons: DayReason[] = [];
    if (civilDay.getUTCDay() !== targetWeekday) reasons.push('different-weekday');
    if (duration !== targetDuration) reasons.push('different-day-length');
    if (bounds.endMs > cutoffMs) reasons.push('day-not-closed');
    if (buckets.length !== expectedHours || buckets.some(bucket => bucket.soldPieces === null || bucket.stockoutMinutes === null)) {
      reasons.push('incomplete-hours');
    }
    if (buckets.some(bucket => bucket.qualification === 'censored')) reasons.push('stockout');
    if (!basis) reasons.push('not-selected');
    else if (basis.verdict !== 'comparable') reasons.push(basis.verdict);
    for (const feature of Object.values(features)) {
      if (feature.status === 'unassessed' || !feature.material) continue;
      const reason = feature.status === 'mismatch' ? 'material-mismatch'
        : feature.status === 'unavailable' ? 'material-unknown' : null;
      if (reason && !reasons.includes(reason)) reasons.push(reason);
    }
    if (!basis || reasons.length > 0) {
      days.push({ ...coverage, kind: 'excluded', basis: basis ?? null, reasons });
    } else {
      // All expected hours are uncensored here. The parser bounds sums over the entire selection.
      const soldPieces = buckets.reduce((sum, bucket) => sum + bucket.soldPieces!, 0);
      days.push({ ...coverage, kind: 'included', basis, soldPieces, recordIds: buckets.map(bucket => bucket.recordId!) });
      totals.push(soldPieces);
      dataThroughDate = date;
    }
  }

  const context: BaselineContext = {
    method: 'comparable-day-median/v1', scope, source: series.source, cutoffMs, days, dataThroughDate,
    limitations: LIMITATIONS,
  };
  if (totals.length < 3) {
    if (batches?.length) throw new BaselineSelectionError('Brak podstaw do określenia partii.');
    return { ...context, kind: 'no-basis', includedCount: totals.length, minimumDates: 3 };
  }

  totals.sort((a, b) => a - b);
  const middle = Math.floor(totals.length / 2);
  const exactMedian = totals.length % 2 ? totals[middle] : (totals[middle - 1] + totals[middle]) / 2;
  const quantity = Math.ceil(exactMedian);
  return {
    ...context, kind: 'qualified', exactMedian, quantity, rounding: 'ceiling',
    spread: { kind: 'empirical', min: totals[0], max: totals[totals.length - 1], sampleCount: totals.length },
    batchProposal: validateBatchProposal(scope, quantity, batches),
  };
}
