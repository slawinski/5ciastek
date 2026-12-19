import { z } from 'zod';

const warsawDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw',
  year: 'numeric', month: '2-digit', day: '2-digit' });
const civilDate = z.iso.date();
const dayMs = 86_400_000;

function midnight(utcMidnight: number) {
  const date = warsawDate.format(utcMidnight);
  // Warsaw is ahead of UTC. Find the first instant of the local date without
  // assuming that the two midnights bounding a day have the same offset.
  let low = utcMidnight - dayMs / 2;
  let high = utcMidnight;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (warsawDate.format(mid) === date) high = mid;
    else low = mid + 1;
  }
  return low;
}

export function boardDay(input: unknown, asOf: string) {
  const today = warsawDate.format(new Date(asOf));
  const date = input === undefined ? today : input;
  if (typeof date !== 'string' || !civilDate.safeParse(date).success || date.startsWith('0000-') || date > today) return null;
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  return { date, today, historical: date < today, start: midnight(utcMidnight), end: midnight(utcMidnight + dayMs) };
}
