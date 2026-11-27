import { expect, it } from 'vitest';
import { savePlanSchema } from './schema';
import { planItem } from '@/tests/fixtures/production-plans';

it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])('rejects quantity %s at its item path', quantity => {
  const result = savePlanSchema.safeParse({ planKey: 'p', expectedVersion: 0, requestKey: crypto.randomUUID(), items: [{ ...planItem(), quantity }] });
  expect(result.success).toBe(false);
  if (!result.success) expect(result.error.issues[0].path).toEqual(['items', 0, 'quantity']);
});
it('rejects a missing publication and duplicate item identities', () => {
  const command = { planKey: 'p', expectedVersion: 0, requestKey: crypto.randomUUID(), items: [planItem()] };
  expect(savePlanSchema.safeParse({ ...command, items: [{ ...planItem(), publicationId: undefined }] }).success).toBe(false);
  expect(savePlanSchema.safeParse({ ...command, items: [planItem(), planItem()] }).success).toBe(false);
});
