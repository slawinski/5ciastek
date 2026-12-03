import { expect, it } from 'vitest';
import { scheduleInputSchema } from './schema';
import { point, workforceFixture } from '@/tests/fixtures/workforce';
it('uses one model for 1,2,5 workers and rejects dangling identities and invalid breaks', () => {
  for (const count of [1, 2, 5]) expect(scheduleInputSchema.parse(workforceFixture(count)).workers).toHaveLength(count);
  const fixture = workforceFixture();
  for (const input of [{ ...fixture, workers: [fixture.workers[0], fixture.workers[0]] }, { ...fixture, shifts: [{ ...fixture.shifts[0], workerId: 'missing' }] }, { ...fixture, shifts: [{ ...fixture.shifts[0], end: point('2026-11-17T05:00:00') }] }, { ...fixture, shifts: [{ ...fixture.shifts[0], breaks: [{ id: 'b', kind: 'posiłek', payment: 'unpaid', start: point('2026-11-17T14:15:00'), end: point('2026-11-17T14:30:00') }] }] }]) expect(scheduleInputSchema.safeParse(input).success).toBe(false);
});
