import { z } from 'zod';

const identifier = z.string().min(1, 'Brak identyfikatora.').max(128, 'Maksymalnie 128 znaków.').refine(value => value.trim().length > 0, 'Pusty identyfikator.');
const decimal = z.string().regex(/^(0|[1-9]\d{0,13})(\.\d{1,2})?$/, 'Wymagana nieujemna liczba z maksymalnie 2 miejscami po kropce.');
export function hundredths(value: string): bigint {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}
export const discountedSaleCents = (sale: { quantity: number; unitPricePLN: string; discountPercent: string }): bigint =>
  (BigInt(sale.quantity) * hundredths(sale.unitPricePLN) * (10000n - hundredths(sale.discountPercent)) + 5000n) / 10000n;
export const saleSchema = z.object({
  source: identifier, lineId: identifier, sourceSku: identifier, location: identifier,
  occurredAt: z.string().max(25),
  quantity: z.string().regex(/^[1-9]\d*$/, 'Wymagana dodatnia całkowita liczba sztuk.').refine(value => value.length <= 16 && Number.isSafeInteger(Number(value)), 'Liczba sztuk przekracza obsługiwany zakres.').transform(Number),
  unit: z.literal('piece', 'Obsługiwana jednostka: piece (sztuki).'),
  unitPricePLN: decimal, discountPercent: decimal.refine(value => decimal.safeParse(value).success && hundredths(value) <= 10000n, 'Rabat musi wynosić 0–100%.'),
  channel: z.enum(['retail', 'b2b'], 'Kanał musi być retail albo b2b.'),
  basis: z.literal('gross', 'Źródło netto nie jest obsługiwane; brak rozdziału wydań brutto i zwrotów.'),
}).strict();

export function validSaleInstant(value: string, zone: string): boolean {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})([+-]\d{2}:\d{2})$/.exec(value);
  if (!match || !zone || zone.length > 100 || !Number.isFinite(Date.parse(value))) return false;
  const [year, month, day] = match[1].split('-').map(Number);
  const calendar = new Date(`${match[1]}T00:00:00Z`);
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() + 1 !== month || calendar.getUTCDate() !== day) return false;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value));
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value;
    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}` === `${match[1]}T${match[2]}`;
  } catch { return false; }
}
