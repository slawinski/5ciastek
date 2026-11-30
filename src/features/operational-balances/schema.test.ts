import { expect, it } from 'vitest';
import { saleSchema, validSaleInstant } from './schema';

export const sale = { source: 'P', lineId: '7', sourceSku: 'CH', location: 'A', occurredAt: '2026-11-30T10:00:00+01:00', quantity: '3', unit: 'piece', unitPricePLN: '20.00', discountPercent: '10', channel: 'retail', basis: 'gross' };
it('accepts a precise gross sale and rejects invalid quantities, decimals and units', () => {
  expect(saleSchema.parse(sale).quantity).toBe(3);
  for (const patch of [{ quantity: '0' }, { quantity: '-1' }, { quantity: '1.5' }, { quantity: '9007199254740992' }, { unit: 'kg' }, { unit: '' }, { unitPricePLN: '1e2' }, { unitPricePLN: '1.001' }, { unitPricePLN: '-1' }, { discountPercent: '' }, { discountPercent: '1e2' }, { discountPercent: '100.01' }, { basis: 'net' }, { channel: 'web' }, { source: ' ' }]) expect(saleSchema.safeParse({ ...sale, ...patch }).success).toBe(false);
});
it('validates calendar and explicit offset against the plant zone across DST', () => {
  for (const instant of ['2026-03-29T02:30:00+01:00', '2026-10-25T02:30:00', '2026-02-30T10:00:00+01:00', '2026-11-30T10:00:00+02:00']) expect(validSaleInstant(instant, 'Europe/Warsaw')).toBe(false);
  expect(validSaleInstant('2026-10-25T02:30:00+02:00', 'Europe/Warsaw')).toBe(true);
  expect(validSaleInstant('2026-10-25T02:30:00+01:00', 'Europe/Warsaw')).toBe(true);
  expect(validSaleInstant(sale.occurredAt, 'no/such-zone')).toBe(false);
});
