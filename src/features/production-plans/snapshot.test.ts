import { expect, it } from 'vitest';
import { freezePlanItem } from './snapshot';
import { planItem, planPublication } from '@/tests/fixtures/production-plans';

it('pins publication and item identity, with REC decimal masses and genuine SKU absence', () => {
  const frozen = freezePlanItem(planItem(), { id: 1, versionKey: 'r:1', snapshot: planPublication });
  expect(frozen.id).toBe('item-1'); expect(frozen.scaled.totalGrams).toBe('1700.000');
  expect(frozen.deadline.instant).toBe('2026-11-22T05:00:00.000Z'); expect(frozen.sku).toBeUndefined();
  expect(frozen.snapshot).toEqual(planPublication);
});
it('scales from the publication base without cumulative rounding and preserves qualifications', () => {
  const publication = { id: 1, versionKey: 'r:1', snapshot: { ...planPublication, ingredients: [...planPublication.ingredients, { ingredientId: 3, name: 'Zakwas', kind: 'starter' as const, mass: '100' }], totalGrams: '950' } };
  const scale = (quantity: number) => freezePlanItem({ ...planItem(), quantity }, publication).scaled;
  expect(scale(10)).toEqual(scale(10)); expect(scale(30).totalGrams).toBe('2850.000');
  expect(scale(10).totalGrams).toBe('950.000'); expect(scale(10).hydration).toBeNull(); expect(scale(10).missing).not.toEqual([]);
});
