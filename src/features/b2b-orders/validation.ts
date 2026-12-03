import { z } from 'zod';
import type { SaleableMass } from './schema';
export const issueSchema = z.strictObject({ path: z.array(z.union([z.string(), z.number().int()])), code: z.string(), message: z.string() });
export type FieldIssue = z.infer<typeof issueSchema>;
export interface Rational { numerator: bigint; denominator: bigint }
export function rational(numerator: bigint, denominator = 1n): Rational {
  const gcd = (a: bigint, b: bigint): bigint => b === 0n ? a : gcd(b, a % b);
  const divisor = gcd(numerator < 0n ? -numerator : numerator, denominator);
  return { numerator: numerator / divisor, denominator: denominator / divisor };
}
export const multiply = (a: Rational, b: Rational): Rational => rational(a.numerator * b.numerator, a.denominator * b.denominator);
export const divide = (a: Rational, b: Rational): Rational => rational(a.numerator * b.denominator, a.denominator * b.numerator);
export const compare = (a: Rational, b: Rational): bigint => a.numerator * b.denominator - b.numerator * a.denominator;
function decimal(value: string, precision: number, allowZero: boolean): Rational | null {
  if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(value) || value.replace('.', '').length > 24) return null;
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > precision) return null;
  const result = rational(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
  return allowZero || result.numerator > 0n ? result : null;
}
export const parsePrice = (value: string): bigint | null => {
  const parsed = decimal(value, 2, true);
  return parsed ? parsed.numerator * 100n / parsed.denominator : null;
};
export const parseQuantity = (value: string, unit: string, allowZero = false): Rational | null => {
  if (!['piece', 'g', 'kg'].includes(unit)) return null;
  return decimal(value, unit === 'piece' ? 0 : unit === 'g' ? 3 : 6, allowZero);
};
/** Exact target units per one source unit; no recipe portion-mass inference. */
export function conversion(from: string, to: string, mass: SaleableMass | null): Rational | null {
  if (!['piece', 'g', 'kg'].includes(from) || !['piece', 'g', 'kg'].includes(to)) return null;
  if (from === to) return rational(1n);
  const grams = mass && mass.sourceReference && mass.sourceVersion ? parseQuantity(mass.grams, 'g') : null;
  if ((from === 'piece' || to === 'piece') && !grams) return null;
  const scale = (unit: string): Rational => unit === 'kg' ? rational(1000n) : unit === 'g' ? rational(1n) : grams!;
  return divide(scale(from), scale(to));
}
/** Only terminating exact decimal quantities are persisted; never rounded. */
export function quantityString(value: Rational, unit: string): string | null {
  const precision = unit === 'piece' ? 0 : unit === 'g' ? 3 : 6;
  const scale = 10n ** BigInt(precision), scaled = value.numerator * scale;
  if (scaled % value.denominator !== 0n) return null;
  const integer = scaled / value.denominator;
  if (!precision) return String(integer);
  const fraction = String(integer % scale).padStart(precision, '0').replace(/0+$/, '');
  return `${integer / scale}${fraction ? `.${fraction}` : ''}`;
}
