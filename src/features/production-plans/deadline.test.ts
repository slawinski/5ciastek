import { describe, expect, it } from 'vitest';
import { deadlineSchema } from './deadline';

describe('explicit plant deadline', () => {
  it('keeps both autumn occurrences distinct', () => {
    const input = { local: '2026-10-25T02:30:00', zone: 'Europe/Warsaw', offset: '+02:00' };
    expect(deadlineSchema.parse(input).instant).toBe('2026-10-25T00:30:00.000Z');
    expect(deadlineSchema.parse({ ...input, offset: '+01:00' }).instant).toBe('2026-10-25T01:30:00.000Z');
  });
  it.each([
    { local: '2026-03-29T02:30:00', offset: '+01:00', zone: 'Europe/Warsaw' },
    { local: '2026-10-25T02:30:00', zone: 'Europe/Warsaw' },
    { local: '2026-02-30T06:00:00', offset: '+01:00', zone: 'Europe/Warsaw' },
    { local: '2026-11-22T06:00:00', offset: '+02:00', zone: 'Europe/Warsaw' },
    { local: '2026-11-22T06:00:00', offset: '+01:00', zone: 'Missing/Zone' },
  ])('rejects invalid or ambiguous deadline %j', input => expect(deadlineSchema.safeParse(input).success).toBe(false));
});
