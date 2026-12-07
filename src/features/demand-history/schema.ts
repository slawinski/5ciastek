import { z } from 'zod';

export const MAX_HOURLY_BYTES = 1024 * 1024;
export const HOURLY_ZONES = ['Europe/Warsaw', 'UTC'] as const;
export const FEATURE_KEYS = ['weekday', 'season', 'holiday', 'weather', 'promotion', 'localEvent'] as const;
export const MAX_SELECTION_DAYS = 31;
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
const MAX_ROWS = 5_000;

export const zoneSchema = z.enum(HOURLY_ZONES);
export type HourlyZone = z.infer<typeof zoneSchema>;
export const civilDateSchema = z.iso.date().refine(date => date.startsWith('20'));
export const identifierSchema = z.string().min(1).max(128).refine(value => value.trim() === value && !/\p{Cc}/u.test(value));
const dateTimeWithOffset = z.iso.datetime({ offset: true });
const hourStart = dateTimeWithOffset.refine(value => /^20\d\d-\d\d-\d\dT\d\d:00:00[+-]\d\d:\d\d$/.test(value));
const firstKnownAt = z.string().refine(value =>
  /T\d{2}:\d{2}:\d{2}/i.test(value) && dateTimeWithOffset.safeParse(value.toUpperCase()).success,
);
const feature = z.strictObject({
  rawValue: z.union([z.string().max(256), z.number(), z.boolean(), z.null()]),
  sourceRef: z.string().max(256).refine(value => value.trim().length > 0),
  firstKnownAt: firstKnownAt.nullable(),
});
const features = z.strictObject({
  weekday: feature.optional(), season: feature.optional(), holiday: feature.optional(),
  weather: feature.optional(), promotion: feature.optional(), localEvent: feature.optional(),
});
const rowSchema = z.strictObject({
  sku: identifierSchema,
  recordId: identifierSchema,
  hourStart,
  soldPieces: z.int().nonnegative().nullable(),
  stockoutMinutes: z.int().min(0).max(60).nullable(),
  wastePieces: z.int().nonnegative().nullable(),
  features,
});
const sourceSchema = z.strictObject({
  schemaVersion: z.literal('dem-hourly/v1'),
  sourceId: identifierSchema,
  sourceVersion: identifierSchema,
  locationId: identifierSchema,
  zone: zoneSchema,
  rows: z.array(rowSchema).max(MAX_ROWS),
});

export type HourlyObservation = Omit<z.infer<typeof rowSchema>, 'sku' | 'hourStart'>;
type SourceRow = z.infer<typeof rowSchema> & { instantMs: number };
export type HourlySource = Omit<z.infer<typeof sourceSchema>, 'rows'> & {
  rows: SourceRow[];
};

const formatters = new Map(HOURLY_ZONES.map(zone => [zone, new Intl.DateTimeFormat('en-CA', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset',
})]));

export function formatLocalHour(instantMs: number, zone: HourlyZone): string {
  const parts = formatters.get(zone)!.formatToParts(instantMs);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)!.value;
  const offset = get('timeZoneName').slice(3) || '+00:00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}${offset}`;
}

export class HourlySourceError extends Error {
  override name = 'HourlySourceError';
}

function validateIdentitiesAndSums(rows: SourceRow[]) {
  const recordIds = new Set<string>();
  const bySku = new Map<string, SourceRow[]>();
  for (const row of rows) {
    if (recordIds.has(row.recordId)) throw new HourlySourceError('Powtórzony identyfikator wiersza.');
    recordIds.add(row.recordId);
    const group = bySku.get(row.sku);
    if (group) group.push(row);
    else bySku.set(row.sku, [row]);
  }

  const civilDay = (row: SourceRow) => Date.parse(`${row.hourStart.slice(0, 10)}T00:00:00Z`);
  for (const group of bySku.values()) {
    group.sort((a, b) => a.instantMs - b.instantMs);
    let left = 0, sales = 0, waste = 0;
    for (const [index, row] of group.entries()) {
      if (group[index - 1]?.instantMs === row.instantMs) throw new HourlySourceError('Powtórzona godzina dla tego samego SKU.');
      // Nonnegative measures: checking every trailing 31 civil days covers all shorter selections.
      const cutoff = civilDay(row) - MAX_SELECTION_DAYS * DAY_MS;
      while (left < index && civilDay(group[left]) <= cutoff) {
        sales -= group[left].soldPieces ?? 0;
        waste -= group[left].wastePieces ?? 0;
        left++;
      }
      sales += row.soldPieces ?? 0;
      waste += row.wastePieces ?? 0;
      // Stockout cannot overflow: at most 60 minutes per row and at most 5000 rows.
      if (!Number.isSafeInteger(sales) || !Number.isSafeInteger(waste)) {
        throw new HourlySourceError('Suma sztuk dla SKU w dopuszczalnym okresie przekracza bezpieczny zakres.');
      }
    }
  }
}

/** Decode and validate the entire snapshot before exposing any rows. */
export function parseHourlySource(bytes: ArrayBuffer | Uint8Array): HourlySource {
  if (bytes.byteLength > MAX_HOURLY_BYTES) throw new HourlySourceError('Plik przekracza 1 MiB.');
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new HourlySourceError('Plik musi zawierać poprawny JSON w UTF-8.');
  }
  const parsed = sourceSchema.safeParse(input);
  if (!parsed.success) throw new HourlySourceError('Plik nie jest zgodny z formatem dem-hourly/v1.');

  const { rows: rawRows, ...source } = parsed.data;
  const rows = rawRows.map((row, index) => {
    const instantMs = Date.parse(row.hourStart);
    if (!Number.isFinite(instantMs) || formatLocalHour(instantMs, source.zone) !== row.hourStart) {
      throw new HourlySourceError(`Wiersz ${index + 1}: godzina lub offset nie odpowiada strefie źródła.`);
    }
    return { ...row, instantMs };
  });
  validateIdentitiesAndSums(rows);
  return { ...source, rows };
}
