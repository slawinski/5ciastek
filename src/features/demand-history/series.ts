import { z } from 'zod';
import {
  civilDateSchema, DAY_MS, formatLocalHour, HOUR_MS, identifierSchema, MAX_SELECTION_DAYS, zoneSchema,
  type HourlyObservation, type HourlySource, type HourlyZone,
} from './schema';

const selectionSchema = z.strictObject({
  sku: identifierSchema,
  zone: zoneSchema,
  startDate: civilDateSchema,
  endDate: civilDateSchema,
});

export type HourlySelection = { sku: string; zone: string; startDate: string; endDate: string };

export class HourlySelectionError extends Error {
  override name = 'HourlySelectionError';
}

type Bucket = Omit<HourlyObservation, 'recordId'> & {
  instantMs: number;
  hourStart: string;
  recordId: string | null;
  qualification: 'censored' | 'uncensored' | 'unqualified';
};
type Metric = { total: number | null; observed: number; expected: number };
type Scope = { selection: z.infer<typeof selectionSchema>; source: Omit<HourlySource, 'rows'> };
export type HourlySeries = Scope & (
  | { kind: 'empty'; buckets: []; totals: null }
  | { kind: 'result'; buckets: Bucket[]; totals: Record<'soldPieces' | 'stockoutMinutes' | 'wastePieces', Metric> }
);

function localMidnight(civilMidnightUtc: number, zone: HourlyZone): number {
  // In the two v1 zones over the supported years, no offset change occurs between
  // local midnight and UTC midnight of the same civil date.
  const offset = formatLocalHour(civilMidnightUtc, zone).slice(-6);
  return Date.parse(`${new Date(civilMidnightUtc).toISOString().slice(0, 10)}T00:00:00${offset}`);
}

function totalMetric(buckets: Bucket[], metric: 'soldPieces' | 'stockoutMinutes' | 'wastePieces'): Metric {
  let total = 0, observed = 0;
  for (const bucket of buckets) {
    const value = bucket[metric];
    if (value !== null) { total += value; observed++; }
  }
  return { total: observed ? total : null, observed, expected: buckets.length };
}

/** Project one exact SKU and inclusive civil range from a validated source. */
export function buildHourlySeries(snapshot: HourlySource, input: HourlySelection): HourlySeries {
  const parsed = selectionSchema.safeParse(input);
  if (!parsed.success) throw new HourlySelectionError('Wybierz poprawne SKU, daty i strefę.');
  const selection = parsed.data;
  const { rows, ...source } = snapshot;
  if (selection.zone !== source.zone) throw new HourlySelectionError('Wybrana strefa musi być zgodna ze strefą źródła.');

  const startDay = Date.parse(`${selection.startDate}T00:00:00Z`);
  const endDay = Date.parse(`${selection.endDate}T00:00:00Z`);
  if (startDay > endDay || endDay - startDay >= MAX_SELECTION_DAYS * DAY_MS) {
    throw new HourlySelectionError('Wybierz okres od 1 do 31 dni.');
  }
  const start = localMidnight(startDay, source.zone);
  const end = localMidnight(endDay + DAY_MS, source.zone);
  const matches = new Map(rows.filter(row => row.sku === selection.sku && row.instantMs >= start && row.instantMs < end)
    .map(row => [row.instantMs, row]));
  if (matches.size === 0) return { kind: 'empty', selection, source, buckets: [], totals: null };

  const buckets: Bucket[] = [];
  for (let instantMs = start; instantMs < end; instantMs += HOUR_MS) {
    const row = matches.get(instantMs);
    const soldPieces = row?.soldPieces ?? null;
    const stockoutMinutes = row?.stockoutMinutes ?? null;
    const qualification = stockoutMinutes === null ? 'unqualified' : stockoutMinutes > 0 ? 'censored'
      : soldPieces === null ? 'unqualified' : 'uncensored';
    buckets.push({
      instantMs, hourStart: row?.hourStart ?? formatLocalHour(instantMs, source.zone),
      recordId: row?.recordId ?? null, soldPieces, stockoutMinutes, qualification,
      wastePieces: row?.wastePieces ?? null, features: row?.features ?? {},
    });
  }
  return { kind: 'result', selection, source, buckets, totals: {
    soldPieces: totalMetric(buckets, 'soldPieces'),
    stockoutMinutes: totalMetric(buckets, 'stockoutMinutes'),
    wastePieces: totalMetric(buckets, 'wastePieces'),
  } };
}
