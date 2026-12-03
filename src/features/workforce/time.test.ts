import { expect, it } from 'vitest';
import { toInstant, localDate, calendarRange } from './time';
import { point } from '@/tests/fixtures/workforce';
it('preserves Warsaw DST night elapsed instants and both autumn occurrences', () => {
  for (const [start, startOffset, end, endOffset, hours] of [
    ['2026-03-28T22:00:00', '+01:00', '2026-03-29T06:00:00', '+02:00', 7],
    ['2026-10-24T22:00:00', '+02:00', '2026-10-25T06:00:00', '+01:00', 9],
    ['2026-11-17T22:00:00', '+01:00', '2026-11-18T06:00:00', '+01:00', 8],
  ] as const) expect((Date.parse(toInstant(point(end, endOffset), 'Europe/Warsaw')) - Date.parse(toInstant(point(start, startOffset), 'Europe/Warsaw'))) / 3600000).toBe(hours);
  expect(toInstant(point('2026-10-25T02:30:00', '+02:00'), 'Europe/Warsaw')).not.toBe(toInstant(point('2026-10-25T02:30:00', '+01:00'), 'Europe/Warsaw'));
});
it('rejects gaps, invalid calendar/offset/zone and preserves date presentation independently', () => {
  for (const [value, zone] of [[point('2026-03-29T02:30:00'), 'Europe/Warsaw'], [point('2026-02-30T06:00:00'), 'Europe/Warsaw'], [point('2026-10-25T02:30:00', ''), 'Europe/Warsaw'], [point('2026-11-17T06:00:00', '+02:00'), 'Europe/Warsaw'], [point('2026-11-17T06:00:00'), 'invalid'] ] as const) expect(() => toInstant(value, zone)).toThrow();
  expect(localDate('2026-11-17T23:30:00.000Z', 'Europe/Warsaw')).toBe('2026-11-18');
  expect(localDate('2026-11-17T23:30:00.000Z', 'UTC')).toBe('2026-11-17');
  expect(calendarRange('2026-11-18', 'week')).toEqual({ start: '2026-11-16', end: '2026-11-22' });
  expect(calendarRange('2026-02-12', 'month')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
});
