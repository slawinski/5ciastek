import { expect, it } from 'vitest';
import { boardDay } from './board-date';

it.each([
  ['2026-03-29', '2026-03-28T23:00:00.000Z', '2026-03-29T22:00:00.000Z', 23],
  ['2026-10-25', '2026-10-24T22:00:00.000Z', '2026-10-25T23:00:00.000Z', 25],
])('uses Warsaw midnights for %s', (date, start, end, hours) => {
  const day = boardDay(date, '2026-12-18T12:00:00Z');
  expect(day).toMatchObject({ date, start: Date.parse(start), end: Date.parse(end), historical: true });
  expect((day!.end - day!.start) / 3_600_000).toBe(hours);
});

it('defaults to today in Warsaw and rejects impossible, repeated, empty and future dates', () => {
  const now = '2026-12-17T23:00:00Z';
  expect(boardDay(undefined, now)).toMatchObject({ date: '2026-12-18', today: '2026-12-18', historical: false });
  expect(boardDay('2026-12-18', now)?.historical).toBe(false);
  for (const date of ['', '2026-12-1', '2026-02-29', '2026-12-19', ['2026-12-18', '2026-12-18']]) {
    expect(boardDay(date, now)).toBeNull();
  }
});
