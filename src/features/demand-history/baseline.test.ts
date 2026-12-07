import { expect, it } from 'vitest';
import { BaselineSelectionError, buildDemandBaseline, validateBatchProposal, type BaselineSelection } from './baseline';
import { DAY_MS, formatLocalHour, HOUR_MS, parseHourlySource, type HourlySource, type HourlyZone } from './schema';

const mondays = ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const cutoff = Date.parse('2026-12-06T12:00:00Z');

function dayRows(date: string, total: number, zone: HourlyZone = 'UTC') {
  const utc = Date.parse(`${date}T00:00:00Z`);
  return Array.from({ length: 28 }, (_, index) => {
    const hourStart = formatLocalHour(utc + (index - 3) * HOUR_MS, zone);
    return {
      sku: 'A', hourStart, recordId: hourStart, soldPieces: hourStart.includes('T00:00:00') ? total : 0,
      stockoutMinutes: 0, wastePieces: null, features: {},
    } satisfies Omit<HourlySource['rows'][number], 'instantMs'>;
  }).filter(row => row.hourStart.startsWith(date));
}

function source(rows: Omit<HourlySource['rows'][number], 'instantMs'>[], zone: HourlyZone = 'UTC') {
  return parseHourlySource(new TextEncoder().encode(JSON.stringify({
    schemaVersion: 'dem-hourly/v1', sourceId: 'demo', sourceVersion: 'r1', locationId: 'shop', zone, rows,
  })));
}

function selection(dates = mondays.slice(0, 3)): BaselineSelection {
  return {
    locationId: 'shop', sku: 'A', zone: 'UTC', targetDate: '2026-12-07',
    startDate: '2026-11-06', endDate: '2026-12-06',
    comparableDates: dates.map(date => ({ date, verdict: 'comparable', basis: 'Same trading conditions', sourceRef: 'demo/calendar' })),
  };
}

it('explains the median from explicitly selected Mondays, independent of source row and selection order', () => {
  const dates = mondays.slice(0, 3);
  const rows = dates.flatMap((date, index) => dayRows(date, [10, 14, 18][index]));
  const result = buildDemandBaseline(source(rows), selection(dates), cutoff);

  expect(result).toMatchObject({
    kind: 'qualified', exactMedian: 14, quantity: 14,
    spread: { kind: 'empirical', min: 10, max: 18, sampleCount: 3 },
    source: { sourceId: 'demo', sourceVersion: 'r1' }, dataThroughDate: dates[2], cutoffMs: cutoff,
  });
  expect(result.days.filter(day => day.kind === 'included')).toMatchObject(dates.map((date, index) => ({
    date, soldPieces: [10, 14, 18][index], recordIds: dayRows(date, 0).map(row => row.recordId),
  })));
  expect(buildDemandBaseline(source([...rows].reverse()), selection([...dates].reverse()), cutoff)).toEqual(result);
  expect(buildDemandBaseline(source(rows), selection([]), cutoff)).toMatchObject({ kind: 'no-basis', includedCount: 0 });
  expect(result.days).toHaveLength(31);
  expect(Date.parse('2026-12-07') - Date.parse(result.days[0].date)).toBe(31 * DAY_MS);
});

it('qualifies material evidence by value and availability rather than the planner assertion alone', () => {
  const known = { rawValue: false, sourceRef: 'demo/promo', firstKnownAt: '2026-12-06T13:00:00+01:00' };
  const input: BaselineSelection = {
    ...selection(mondays), targetFeatures: { promotion: { material: true, evidence: known } },
  };
  const rows = mondays.flatMap((date, index) => dayRows(date, 0).map((row, hour) => hour !== 0 ? row : ({
    ...row, features: { promotion: index === 0 ? { ...known, firstKnownAt: '2026-12-06T12:00:00.0001Z' }
      : index === 1 ? { ...known, rawValue: true } : known },
  })));
  const result = buildDemandBaseline(source(rows), input, cutoff);
  expect(result).toMatchObject({ kind: 'no-basis', includedCount: 2 });
  const on = (index: number) => result.days.find(day => day.date === mondays[index]);
  expect(on(0)).toMatchObject({ kind: 'excluded', reasons: ['material-unknown'], features: { promotion: { status: 'unavailable' } } });
  expect(on(1)).toMatchObject({ kind: 'excluded', reasons: ['material-mismatch'], features: { promotion: { status: 'mismatch' } } });
  expect(on(2)).toMatchObject({ kind: 'included', features: {
    promotion: { status: 'matched', targetSourceRef: known.sourceRef, historySourceRefs: [known.sourceRef] },
    weather: { status: 'unassessed' },
  } });
  expect(buildDemandBaseline(source(rows), { ...input, targetFeatures: { promotion: { material: true } } }, cutoff))
    .toMatchObject({ kind: 'no-basis', includedCount: 0 });
});

it('keeps entered batches unconfirmed, with no schedule distinct from an observed zero', () => {
  const rows = mondays.slice(0, 3).flatMap((date, index) => dayRows(date, [24, 30, 36][index]));
  const batches = [
    { pieces: 15, timeType: 'ready', localTime: '2026-12-07T06:00:00+00:00' },
    { pieces: 15, timeType: 'ready', localTime: '2026-12-07T09:00:00+00:00' },
  ] as const;
  expect(buildDemandBaseline(source(rows), { ...selection(), batches: [...batches] }, cutoff)).toMatchObject({
    kind: 'qualified', quantity: 30, spread: { min: 24, max: 36 }, batchProposal: { kind: 'unconfirmed', batches },
  });
  expect(buildDemandBaseline(source(rows), selection(), cutoff)).toMatchObject({
    kind: 'qualified', batchProposal: { kind: 'unspecified' },
  });
  expect(() => buildDemandBaseline(source(rows), { ...selection(), batches: [batches[0]] }, cutoff)).toThrow(BaselineSelectionError);
  expect(() => buildDemandBaseline(source(rows), { ...selection([]), batches: [...batches] }, cutoff)).toThrow(BaselineSelectionError);

  const zeros = source(mondays.slice(0, 3).flatMap(date => dayRows(date, 0)));
  expect(buildDemandBaseline(zeros, selection(), cutoff)).toMatchObject({
    kind: 'qualified', exactMedian: 0, quantity: 0, spread: { min: 0, max: 0 }, batchProposal: { kind: 'zero-quantity' },
  });
  expect(() => buildDemandBaseline(zeros, { ...selection(), batches: [batches[0]] }, cutoff)).toThrow(BaselineSelectionError);
});

it('validates actual offsets for spring gaps and both occurrences of an autumn local time', () => {
  const batch = { pieces: 15, timeType: 'bake' } as const;
  const spring = { targetDate: '2026-03-29', zone: 'Europe/Warsaw' } as const;
  for (const offset of ['+01:00', '+02:00']) {
    expect(() => validateBatchProposal(spring, 15, [{ ...batch, localTime: `2026-03-29T02:30:00${offset}` }]))
      .toThrow(BaselineSelectionError);
  }
  const fall = { ...spring, targetDate: '2026-10-25' };
  const batches = ['+02:00', '+01:00'].map(offset => ({ ...batch, localTime: `2026-10-25T02:30:00${offset}` }));
  expect(validateBatchProposal(fall, 30, batches)).toEqual({ kind: 'unconfirmed', batches });
  expect(() => validateBatchProposal(fall, 15, [{ ...batch, localTime: '2026-10-25T02:30:00+03:00' }]))
    .toThrow(BaselineSelectionError);
});

it('explains coverage, calendar, and declared-condition exclusions without substituting partial totals', () => {
  const zone = 'Europe/Warsaw';
  const dates = ['2026-10-25', '2026-11-01', '2026-11-07', '2026-11-08', '2026-11-15', '2026-11-22'];
  const snapshot = source(dates.flatMap((date, index) => {
    const rows = dayRows(date, 9, zone);
    if (index === 1) return rows.slice(1);
    if (index === 5) return [{ ...rows[0], stockoutMinutes: 1, soldPieces: null }, ...rows.slice(1)];
    return rows;
  }), zone);
  const input: BaselineSelection = {
    ...selection(dates), zone, targetDate: '2026-11-22', startDate: '2026-10-23', endDate: '2026-11-21',
    comparableDates: selection(dates.slice(0, -1)).comparableDates.map(basis => basis.date === dates[4]
      ? { ...basis, verdict: 'material-unknown' } : basis),
  };
  const result = buildDemandBaseline(snapshot, input, Date.parse('2026-11-21T22:00:00Z'));
  expect(result).toMatchObject({ kind: 'no-basis', includedCount: 1, dataThroughDate: dates[3] });
  expect(result.days.filter(day => dates.includes(day.date))).toMatchObject([
    { date: dates[0], kind: 'excluded', expectedHours: 25, uncensoredHours: 25, reasons: ['different-day-length'] },
    { date: dates[1], kind: 'excluded', expectedHours: 24, uncensoredHours: 23, reasons: ['incomplete-hours'] },
    { date: dates[2], kind: 'excluded', reasons: ['different-weekday'] },
    { date: dates[3], kind: 'included', soldPieces: 9 },
    { date: dates[4], kind: 'excluded', reasons: ['material-unknown'] },
  ]);
  const after = buildDemandBaseline(snapshot, {
    ...selection([dates[5]]), zone, targetDate: '2026-11-29', startDate: dates[5], endDate: dates[5],
  }, Date.parse('2026-11-28T22:00:00Z'));
  expect(after.days[0]).toMatchObject({ kind: 'excluded', uncensoredHours: 23, reasons: ['incomplete-hours', 'stockout'] });
});

it('returns the exact even median separately from the whole-piece proposal', () => {
  const rows = mondays.flatMap((date, index) => dayRows(date, [9, 10, 11, 20][index]));
  expect(buildDemandBaseline(source(rows), selection(mondays), cutoff)).toMatchObject({
    kind: 'qualified', exactMedian: 10.5, quantity: 11, rounding: 'ceiling',
    spread: { kind: 'empirical', min: 9, max: 20, sampleCount: 4 },
  });
});

it('distinguishes invalid input from valid empty scope and uses local rather than UTC target start', () => {
  const zone = 'Europe/Warsaw';
  const snapshot = source(dayRows(mondays[0], 10, zone).map(row => ({ ...row, sku: 'A1' })), zone);
  const input: BaselineSelection = { ...selection(), zone };
  const targetStartMs = Date.parse('2026-12-06T23:00:00Z');
  expect(buildDemandBaseline(snapshot, input, targetStartMs - 1)).toMatchObject({
    kind: 'no-basis', includedCount: 0, dataThroughDate: null,
  });
  expect(() => buildDemandBaseline(snapshot, input, targetStartMs)).toThrow(BaselineSelectionError);
  for (const invalid of [
    { ...input, locationId: 'Shop' }, { ...input, zone: 'UTC' as const }, { ...input, endDate: input.targetDate },
    { ...input, startDate: '2026-11-05' }, { ...input, comparableDates: [input.comparableDates[0], input.comparableDates[0]] },
    { ...input, comparableDates: [{ ...input.comparableDates[0], sourceRef: ' ' }] },
  ]) expect(() => buildDemandBaseline(snapshot, invalid, cutoff)).toThrow(BaselineSelectionError);
});
