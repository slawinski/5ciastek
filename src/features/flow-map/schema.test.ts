import { describe, expect, it } from 'vitest';
import { flowMapQuantitySchema } from './schema';

describe('MAP raw quantity contract', () => {
  it('preserves raw kg while exactly normalizing six kg decimals to canonical g', () => {
    expect(flowMapQuantitySchema.parse({ value: '0.000001', unit: 'kg' })).toEqual({ value: '0.001', unit: 'g', raw: { value: '0.000001', unit: 'kg' } });
    expect(flowMapQuantitySchema.parse({ value: '0.001', unit: 'g' })).toMatchObject({ value: '0.001', unit: 'g' });
  });
  it.each([{ value: '0.0000001', unit: 'kg' }, { value: '0.0001', unit: 'g' }, { value: '1.5', unit: 'piece' }, { value: '-1', unit: 'g' }])('rejects precision or dimension violations: %j', quantity => {
    expect(flowMapQuantitySchema.safeParse(quantity).success).toBe(false);
  });
});
