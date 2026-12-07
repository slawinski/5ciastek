import { expect, it } from 'vitest';
import { buildDemandOutcome, type EcoInput } from './outcomes';
import { parseHourlySource } from './schema';

const scope = { sku: 'A', locationId: 'demo', zone: 'Europe/Warsaw', targetDate: '2026-10-25' } as const;
const readAt = Date.parse('2026-10-26T00:00:00Z');
const row = { sku: 'A', recordId: 'a', hourStart: '2026-10-25T02:00:00+02:00', soldPieces: 31,
  stockoutMinutes: 0, wastePieces: 3, features: {} };
function source(rows = [row], sourceId = 'pos') {
  return parseHourlySource(new TextEncoder().encode(JSON.stringify({ schemaVersion: 'dem-hourly/v1',
    sourceId, sourceVersion: 'later', locationId: 'demo', zone: scope.zone, rows })));
}
const eco: EcoInput = { ...scope, amountPln: '6.50', sourceId: 'eco', sourceVersion: 'v1', basis: 'Wycena po koszcie zmiennym', kind: 'reported' };

it('waits for the local day to close, rejects a different producer, and distinguishes empty from zero', () => {
  expect(buildDemandOutcome(source(), scope, 'pos', Date.parse('2026-10-25T22:59:59Z')).kind).toBe('pending');
  expect(() => buildDemandOutcome(source([row], 'other'), scope, 'pos', readAt)).toThrow(/zakres|źródło/i);
  expect(buildDemandOutcome(source([{ ...row, sku: 'B' }]), scope, 'pos', readAt)).toMatchObject({ kind: 'empty', expectedHours: 25 });
});

it('keeps independently known totals and independently validates the two ECO results', () => {
  const duplicateHour = { ...row, recordId: 'b', hourStart: '2026-10-25T02:00:00+01:00', soldPieces: 0, wastePieces: 0, stockoutMinutes: 30 };
  expect(buildDemandOutcome(source([row, duplicateHour]), scope, 'pos', readAt,
    { waste: eco, contribution: { ...eco, sku: 'B', amountPln: '-2', kind: 'scenario' } })).toMatchObject({
    kind: 'partial', censored: true, totals: {
      soldPieces: { total: 31, observed: 2, expected: 25 }, stockoutMinutes: { total: 30, observed: 2, expected: 25 },
      wastePieces: { total: 3, observed: 2, expected: 25 },
    }, eco: { waste: { status: 'supplied', amountPln: '6.50', basis: eco.basis }, contribution: { status: 'mismatch' } },
  });
  // A known zero on a partial day is not zero daily stockout.
  expect(buildDemandOutcome(source(), scope, 'pos', readAt)).toMatchObject({ kind: 'partial', censored: false,
    totals: { stockoutMinutes: { total: 0, observed: 1, expected: 25 } }, eco: { contribution: { status: 'missing' } } });
});

it('retains unknown stockout and accepts a separately sourced scenario contribution without recomputing it', () => {
  const snapshot = source();
  snapshot.rows[0].stockoutMinutes = null;
  expect(buildDemandOutcome(snapshot, scope, 'pos', readAt, { waste: { ...eco, basis: '' }, contribution: {
    ...eco, amountPln: '-2', sourceVersion: 'contribution-v2', basis: 'Przychód netto minus składniki i odpad', kind: 'scenario',
  } })).toMatchObject({ kind: 'partial', totals: { stockoutMinutes: { total: null, observed: 0, expected: 25 } }, eco: {
    waste: { status: 'invalid' }, contribution: { status: 'supplied', kind: 'scenario', amountPln: '-2', sourceVersion: 'contribution-v2' },
  } });
});
