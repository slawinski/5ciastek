import { expect, it } from 'vitest';
import { freezeSchedule } from './snapshot';
import { point, workforceFixture } from '@/tests/fixtures/workforce';
it('freezes distinct gross/net/paid/verified seconds without overlapping inflation', () => {
  const fixture = workforceFixture(2);
  expect(freezeSchedule(fixture).totals.netSeconds).toBe(16 * 3600);
  const shift = { ...fixture.shifts[0], end: point('2026-11-17T10:00:00'), breaks: [{ id: 'break', kind: 'posiłek', payment: 'unpaid' as const, start: point('2026-11-17T09:00:00'), end: point('2026-11-17T09:30:00') }] };
  const body = freezeSchedule({ ...fixture, workers: [fixture.workers[0]], shifts: [shift, { ...fixture.shifts[0], id: 'second', start: point('2026-11-17T08:00:00'), end: point('2026-11-17T12:00:00') }] });
  expect(body.totals).toEqual({ grossSeconds: 6 * 3600, netSeconds: 5.5 * 3600, paidSeconds: 5.5 * 3600, verifiedSeconds: 5.5 * 3600 });
  expect(body.overlaps).toHaveLength(1);
});
it('qualifies unknown availability and unknown or contradictory break payment', () => {
  const fixture = workforceFixture();
  const pause = { id: 'b', kind: 'odpoczynek', payment: 'unknown' as const, start: point('2026-11-17T09:00:00'), end: point('2026-11-17T09:30:00') };
  const input = { ...fixture, workers: [{ ...fixture.workers[0], availability: { known: false, intervals: [] } }], shifts: [{ ...fixture.shifts[0], breaks: [pause] }] };
  expect(freezeSchedule(input).totals).toEqual({ grossSeconds: 8 * 3600, netSeconds: 7.5 * 3600, paidSeconds: null, verifiedSeconds: null });
  const knownEmpty = { ...input, workers: [{ ...fixture.workers[0], availability: { known: true, intervals: [] } }] };
  expect(freezeSchedule(knownEmpty).totals.verifiedSeconds).toBe(0);
  expect(freezeSchedule({ ...input, shifts: [{ ...fixture.shifts[0], breaks: [{ ...pause, payment: 'paid' }] }] }).totals.paidSeconds).toBe(8 * 3600);
  expect(freezeSchedule({ ...input, shifts: [{ ...fixture.shifts[0], breaks: [{ ...pause, payment: 'paid' }, { ...pause, id: 'contradiction', payment: 'unpaid' }] }] }).totals.paidSeconds).toBeNull();
});
