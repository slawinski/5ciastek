export type Interval = [number, number];
export function union(input: Interval[]): Interval[] {
  const result: Interval[] = [];
  for (const [start, end] of [...input].sort((a, b) => a[0] - b[0])) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) throw new Error('Niepoprawny przedział.');
    const last = result.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else result.push([start, end]);
  }
  return result;
}
export function subtract(input: Interval[], cuts: Interval[]): Interval[] {
  const result: Interval[] = [], removed = union(cuts);
  for (const [start, end] of union(input)) {
    let cursor = start;
    for (const [left, right] of removed) {
      if (right <= cursor || left >= end) continue;
      if (left > cursor) result.push([cursor, Math.min(left, end)]);
      cursor = Math.max(cursor, right);
      if (cursor >= end) break;
    }
    if (cursor < end) result.push([cursor, end]);
  }
  return result;
}
export function intersect(input: Interval[], other: Interval[]): Interval[] {
  const a = union(input), b = union(other), result: Interval[] = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    const start = Math.max(a[i][0], b[j][0]), end = Math.min(a[i][1], b[j][1]);
    if (start < end) result.push([start, end]);
    if (a[i][1] <= b[j][1]) i++; else j++;
  }
  return result;
}
export function overlapping(input: Interval[]): Interval[] {
  union(input);
  const events = new Map<number, number>();
  for (const [start, end] of input) { events.set(start, (events.get(start) ?? 0) + 1); events.set(end, (events.get(end) ?? 0) - 1); }
  const result: Interval[] = []; let count = 0, previous: number | null = null;
  for (const [time, delta] of [...events].sort((a, b) => a[0] - b[0])) {
    if (previous !== null && previous < time && count > 1) result.push([previous, time]);
    count += delta; previous = time;
  }
  return union(result);
}
export const seconds = (intervals: Interval[]) => union(intervals).reduce((sum, [start, end]) => sum + (end - start) / 1000, 0);
