import type { Rational } from '../recipes/precision';
import { add, compare, decimal, ratio, times } from './money';

/** Exact pool arithmetic only. Callers own identities, qualifications and display rounding. */
export function allocatePool(quantity: Rational | null, amount: Rational | null, shares: readonly string[]) {
  const parsed = shares.map(decimal);
  return {
    reconciled: compare(parsed.reduce(add, ratio(0n)), ratio(1n)) === 0n,
    allocations: parsed.map(share => ({ quantity: quantity === null ? null : times(quantity, share), amount: amount === null ? null : times(amount, share) })),
  };
}
