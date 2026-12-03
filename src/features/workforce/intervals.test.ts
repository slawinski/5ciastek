import { expect, it } from 'vitest';
import { union, subtract, intersect, overlapping } from './intervals';
it('unions half-open shifts before subtracting every break and intersecting availability', () => {
  const shifts: [number, number][] = [[6, 10], [8, 12]];
  expect(union(shifts)).toEqual([[6, 12]]);
  expect(subtract(shifts, [[9, 9.5]])).toEqual([[6, 9], [9.5, 12]]);
  expect(intersect(subtract(shifts, [[9, 9.5]]), [[5, 8], [7, 11]])).toEqual([[6, 9], [9.5, 11]]);
  expect(overlapping(shifts)).toEqual([[8, 10]]);
  expect(overlapping([[6, 8], [8, 10]])).toEqual([]);
});
