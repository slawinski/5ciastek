import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { HourlySourceError, parseHourlySource } from './schema';
import { buildHourlySeries, HourlySelectionError } from './series';

const encode = (value: string) => new TextEncoder().encode(value);
const row = (recordId: string, hourStart: string, fields: Record<string, unknown> = {}) => ({
  sku: 'A', recordId, hourStart, soldPieces: null, stockoutMinutes: null, wastePieces: null, features: {}, ...fields,
});
const snapshot = (rows: object[], zone = 'UTC') => ({
  schemaVersion: 'dem-hourly/v1', sourceId: 'demo', sourceVersion: 'r1', locationId: 'shop', zone, rows,
});
const parse = (value: object) => parseHourlySource(encode(JSON.stringify(value)));
const day = (date: string, zone = 'UTC') => ({ sku: 'A', zone, startDate: date, endDate: date });

it('projects the standalone AE1 fixture as sales and stockout facts, not demand', () => {
  const bytes = readFileSync('docs/examples/dem-hourly-v1.json');
  const source = parseHourlySource(bytes);
  const selection = { sku: 'A', zone: 'Europe/Warsaw', startDate: '2026-12-07', endDate: '2026-12-07' };
  const result = buildHourlySeries(source, selection);

  expect(result.kind).toBe('result');
  expect(result.selection).toEqual(selection);
  expect(result.source).toEqual({ schemaVersion: 'dem-hourly/v1', sourceId: 'synthetic-hourly-sales', sourceVersion: 'example-1', locationId: 'fictional-bakery', zone: 'Europe/Warsaw' });
  expect(result.buckets).toHaveLength(24);
  expect(result.totals).toEqual({
    soldPieces: { total: 20, observed: 2, expected: 24 },
    stockoutMinutes: { total: 120, observed: 3, expected: 24 },
    wastePieces: { total: 2, observed: 1, expected: 24 },
  });
  expect(result.buckets[9]).toMatchObject({ hourStart: '2026-12-07T09:00:00+01:00', recordId: 'demo-09', soldPieces: 20, qualification: 'uncensored' });
  expect(result.buckets[9].features.weather).toBeUndefined();
  expect(result.buckets[10]).toMatchObject({ soldPieces: 0, stockoutMinutes: 60, qualification: 'censored', features: { weather: { rawValue: null } } });
  expect(result.buckets[11]).toMatchObject({ soldPieces: null, stockoutMinutes: 60, qualification: 'censored' });
  expect(result).not.toHaveProperty('demand');
  expect(result.buckets[10]).not.toHaveProperty('lostSales');
});

it('rejects duplicate record IDs across SKUs and duplicate SKU instants across IDs', () => {
  const first = row('one', '2026-12-07T00:00:00+00:00');
  const duplicateId = row('one', '2026-12-07T01:00:00+00:00', { sku: 'B' });
  const duplicateSkuInstant = { ...first, recordId: 'two' };
  for (const duplicate of [first, duplicateId, duplicateSkuInstant]) {
    expect(() => parse(snapshot([first, duplicate]))).toThrow(HourlySourceError);
  }
  expect(parse(snapshot([first, { ...duplicateSkuInstant, sku: 'B' }])).rows).toHaveLength(2);
});

it('rejects whole files with unsafe selectable sums, even if the overflowing SKU would not be selected', () => {
  const first = '2026-12-07T00:00:00+00:00', last = '2027-01-06T23:00:00+00:00';
  for (const field of ['soldPieces', 'wastePieces']) {
    const largest = row('max', first, { sku: 'B', [field]: Number.MAX_SAFE_INTEGER });
    expect(() => parse(snapshot([row('a', first), row('one', last, { sku: 'B', [field]: 1 }), largest])))
      .toThrow(HourlySourceError);
    expect(parse(snapshot([largest, row('next', '2027-01-07T00:00:00+00:00', { sku: 'B', [field]: 1 })])).rows)
      .toHaveLength(2);
  }
});

it('qualifies known zero independently of unobserved metrics and absent rows', () => {
  const date = '2026-12-07';
  const result = buildHourlySeries(parse(snapshot([
    row('both', `${date}T00:00:00+00:00`, { soldPieces: 0, stockoutMinutes: 0 }),
    row('stock-only', `${date}T01:00:00+00:00`, { stockoutMinutes: 0 }),
    row('sales-only', `${date}T02:00:00+00:00`, { soldPieces: 0 }),
  ])), day(date));
  expect(result.buckets.slice(0, 4)).toMatchObject([
    { soldPieces: 0, stockoutMinutes: 0, qualification: 'uncensored' },
    { soldPieces: null, stockoutMinutes: 0, qualification: 'unqualified' },
    { soldPieces: 0, stockoutMinutes: null, qualification: 'unqualified' },
    { recordId: null, soldPieces: null, stockoutMinutes: null, wastePieces: null, qualification: 'unqualified', features: {} },
  ]);
  expect(result.totals).toEqual({
    soldPieces: { total: 0, observed: 2, expected: 24 },
    stockoutMinutes: { total: 0, observed: 2, expected: 24 },
    wastePieces: { total: null, observed: 0, expected: 24 },
  });
});

it('filters exact SKUs and local civil bounds, retaining scope on a valid empty result', () => {
  const zone = 'Europe/Warsaw';
  const selection = day('2026-12-07', zone);
  const otherRows = [
    row('suffix', '2026-12-07T00:00:00+01:00', { sku: 'A1', soldPieces: 100 }),
    row('lowercase', '2026-12-07T00:00:00+01:00', { sku: 'a', soldPieces: 100 }),
    row('before', '2026-12-06T23:00:00+01:00', { soldPieces: 100 }),
    row('exclusive', '2026-12-08T00:00:00+01:00', { soldPieces: 100 }),
  ];
  const source = parse(snapshot([...otherRows, row('inclusive', '2026-12-07T00:00:00+01:00', { soldPieces: 1 })], zone));
  const result = buildHourlySeries(source, selection);
  expect(result.buckets[0]).toMatchObject({ recordId: 'inclusive', instantMs: Date.UTC(2026, 11, 6, 23) });
  expect(result.totals?.soldPieces).toEqual({ total: 1, observed: 1, expected: 24 });
  for (const rows of [[], otherRows]) {
    expect(buildHourlySeries(parse(snapshot(rows, zone)), selection)).toEqual({
      kind: 'empty', selection, source: { schemaVersion: 'dem-hourly/v1', sourceId: 'demo', sourceVersion: 'r1', locationId: 'shop', zone }, buckets: [], totals: null,
    });
  }
  expect(() => buildHourlySeries(source, { ...selection, zone: 'UTC' })).toThrow(HourlySelectionError);
});

it('steps in elapsed hours across both Warsaw clock changes and keeps repeated observations distinct', () => {
  const zone = 'Europe/Warsaw';
  const march = '2026-03-29', october = '2026-10-25';
  const spring = buildHourlySeries(parse(snapshot([row('spring', `${march}T03:00:00+02:00`)], zone)), day(march, zone));
  expect(spring.buckets).toHaveLength(23);
  expect(spring.buckets.slice(0, 4).map(bucket => bucket.hourStart)).toEqual([
    `${march}T00:00:00+01:00`, `${march}T01:00:00+01:00`, `${march}T03:00:00+02:00`, `${march}T04:00:00+02:00`,
  ]);
  expect(spring.buckets.some(bucket => bucket.hourStart.startsWith(`${march}T02`))).toBe(false);
  const fall = buildHourlySeries(parse(snapshot([
    row('later', `${october}T02:00:00+01:00`, { soldPieces: 2 }),
    row('earlier', `${october}T02:00:00+02:00`, { soldPieces: 1 }),
  ], zone)), day(october, zone));
  expect(fall.buckets).toHaveLength(25);
  expect(fall.buckets.slice(2, 4)).toMatchObject([
    { hourStart: `${october}T02:00:00+02:00`, instantMs: Date.UTC(2026, 9, 25), recordId: 'earlier', soldPieces: 1 },
    { hourStart: `${october}T02:00:00+01:00`, instantMs: Date.UTC(2026, 9, 25, 1), recordId: 'later', soldPieces: 2 },
  ]);
  for (const hour of [`${march}T02:00:00+01:00`, `${march}T02:00:00+02:00`, `${october}T02:00:00+03:00`]) {
    expect(() => parse(snapshot([row('bad', hour)], zone))).toThrow(HourlySourceError);
  }
});

it('preserves raw feature evidence, including next-day knowledge in a different offset', () => {
  const date = '2026-12-07';
  const features = {
    weather: { rawValue: 'deszcz', sourceRef: 'demo/report-2', firstKnownAt: '2026-12-08T07:15:12.123-04:00' },
    promotion: { rawValue: false, sourceRef: 'demo/schedule-1', firstKnownAt: '2026-12-06T16:00:00Z' },
    localEvent: { rawValue: 0, sourceRef: 'demo/event-count-1', firstKnownAt: null },
  };
  const result = buildHourlySeries(parse(snapshot([row('hour', `${date}T10:00:00+00:00`, { features })])), day(date));
  expect(result.buckets[10].features).toEqual(features);
  expect(Date.parse(result.buckets[10].features.weather!.firstKnownAt!)).toBeGreaterThan(result.buckets[10].instantMs);
});

it('rejects impossible, reversed, unsupported, or overlong date selections', () => {
  const source = parse(snapshot([row('start', '2099-12-01T00:00:00+00:00')]));
  for (const [startDate, endDate] of [
    ['2026-02-29', '2026-03-01'], ['2026-12-08', '2026-12-07'], ['1999-12-31', '2000-01-01'],
    ['2100-01-01', '2100-01-01'], ['2099-11-30', '2099-12-31'],
  ]) expect(() => buildHourlySeries(source, { sku: 'A', zone: 'UTC', startDate, endDate })).toThrow(HourlySelectionError);
  const result = buildHourlySeries(source, { ...day('2099-12-01'), endDate: '2099-12-31' });
  expect(result.buckets).toHaveLength(31 * 24);
  expect(result.buckets.at(-1)?.hourStart).toBe('2099-12-31T23:00:00+00:00');
});

it('enforces byte and row caps before returning a snapshot', () => {
  const text = JSON.stringify(snapshot([]));
  const bytes = 1024 * 1024;
  expect(parseHourlySource(encode(text.padEnd(bytes)).buffer).rows).toEqual([]);
  expect(() => parseHourlySource(encode(text.padEnd(bytes + 1)))).toThrow(/1 MiB/);
  const rows = Array.from({ length: 5_001 }, (_, index) => row(`r${index}`, '2026-12-07T00:00:00+00:00', { sku: `sku${index}` }));
  expect(parse(snapshot(rows.slice(0, 5_000))).rows).toHaveLength(5_000);
  expect(() => parse(snapshot(rows))).toThrow(HourlySourceError);
});

it('rejects malformed UTF-8 even where replacement would leave valid JSON, and rejects malformed JSON', () => {
  const text = JSON.stringify(snapshot([]));
  const bytes = encode(text);
  bytes[text.indexOf('demo')] = 0xff;
  expect(() => parseHourlySource(bytes)).toThrow(/UTF-8/);
  expect(() => parseHourlySource(encode('{"rows":[]} trailing'))).toThrow(HourlySourceError);
  expect(parseHourlySource(encode(`\uFEFF${text}`)).sourceId).toBe('demo');
});

it('rejects malformed envelopes, rows and nested feature objects instead of stripping or coercing data', () => {
  const first = row('valid', '2026-12-07T00:00:00+00:00');
  const next = row('invalid', '2026-12-07T01:00:00+00:00');
  const evidence = { rawValue: false, sourceRef: 'demo/record-1', firstKnownAt: null };
  const document = snapshot([first]);
  for (const invalid of [
    { ...document, schemaVersion: 'dem-hourly/v2' }, { ...document, locationId: undefined },
    { ...document, zone: 'Europe/Paris' }, { ...document, extra: true },
    ...[
      { extra: true }, { features: undefined }, { sku: ' A' }, { recordId: 'r\u0085' }, { sku: 'x'.repeat(129) },
      { hourStart: '2026-12-07T01:00:00Z' }, { hourStart: '2026-02-30T01:00:00+00:00' },
      { hourStart: '2026-12-07T01:00:00+00:99' }, { hourStart: '2026-12-07T01:00:00-00:00' },
      { soldPieces: '0' }, { soldPieces: Number.MAX_SAFE_INTEGER + 1 }, { stockoutMinutes: 61 }, { wastePieces: -1 }, { wastePieces: 1.5 },
      { features: { other: evidence } },
      ...[
        { rawValue: {} }, { rawValue: 'x'.repeat(257) }, { units: 'mm' }, { sourceRef: ' ' }, { sourceRef: 'x'.repeat(257) },
        { firstKnownAt: undefined }, { firstKnownAt: '2026-02-29T01:00:00Z' }, { firstKnownAt: '2026-12-07T01:00:00' },
        { firstKnownAt: '2026-12-07T01:00:00+24:00' }, { firstKnownAt: '2026-12-07T01:00Z' },
      ].map(fields => ({ features: { weather: { ...evidence, ...fields } } })),
    ].map(fields => snapshot([first, { ...next, ...fields }])),
  ]) expect(() => parse(invalid), JSON.stringify(invalid)).toThrow(HourlySourceError);
  expect(() => parseHourlySource(encode(JSON.stringify(document).replace('"features":{}', '"features":{"__proto__":{}}'))))
    .toThrow(HourlySourceError);
});
