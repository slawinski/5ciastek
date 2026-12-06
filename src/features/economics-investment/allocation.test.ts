import { expect, it } from 'vitest';
import { allocatePool } from './allocation';
import { decimal, money } from './money';

it('keeps one exact pool and splits quantity/amount without intermediate rounding', () => {
  const result = allocatePool(decimal('30'), decimal('30'), ['0.5', '0.5']);
  expect(result.reconciled).toBe(true);
  expect(result.allocations.map(a => [money(a.quantity!), money(a.amount!)])).toEqual([['15.00', '15.00'], ['15.00', '15.00']]);
  expect(allocatePool(decimal('30'), null, []).reconciled).toBe(false);
  expect(allocatePool(null, null, ['1']).allocations).toEqual([{ quantity: null, amount: null }]);
});
