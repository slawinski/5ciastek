import { expect, it } from 'vitest';
import { planFailure } from './validation';
import { savePlanSchema } from './schema';
import { planItem } from '@/tests/fixtures/production-plans';

it('returns Polish field errors with an item path, without internal exception text', () => {
  const parsed = savePlanSchema.safeParse({ planKey: 'p', expectedVersion: 0, requestKey: crypto.randomUUID(), items: [{ ...planItem(), quantity: 0 }] });
  if (parsed.success) throw new Error('Expected invalid quantity');
  expect(planFailure(parsed.error)).toMatchObject({ ok: false, category: 'validation', fields: [{ path: 'items.0.quantity', message: expect.any(String) }] });
  expect(JSON.stringify(planFailure(new Error('private-recipe/password')))).not.toContain('private-recipe/password');
});
