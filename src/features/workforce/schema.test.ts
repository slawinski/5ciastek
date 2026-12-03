import { expect, it } from 'vitest';
import { scheduleInputSchema } from './schema';
import { point, workforceFixture } from '@/tests/fixtures/workforce';
it('uses one model for 1,2,5 workers and rejects dangling identities and invalid breaks', () => {
  for (const count of [1, 2, 5]) expect(scheduleInputSchema.parse(workforceFixture(count)).workers).toHaveLength(count);
  const fixture = workforceFixture();
  for (const input of [{ ...fixture, workers: [fixture.workers[0], fixture.workers[0]] }, { ...fixture, shifts: [{ ...fixture.shifts[0], workerId: 'missing' }] }, { ...fixture, shifts: [{ ...fixture.shifts[0], end: point('2026-11-17T05:00:00') }] }, { ...fixture, shifts: [{ ...fixture.shifts[0], breaks: [{ id: 'b', kind: 'posiłek', payment: 'unpaid', start: point('2026-11-17T14:15:00'), end: point('2026-11-17T14:30:00') }] }] }]) expect(scheduleInputSchema.safeParse(input).success).toBe(false);
});
it('names duplicate shift and break identities rather than accepting ambiguous history', () => {
  const fixture = workforceFixture(), pause = { id: 'b', kind: 'odpoczynek', payment: 'unknown', start: point('2026-11-17T09:00:00'), end: point('2026-11-17T09:30:00') };
  for (const [input, path] of [[{ ...fixture, shifts: [fixture.shifts[0], fixture.shifts[0]] }, 'shifts.1.id'], [{ ...fixture, shifts: [{ ...fixture.shifts[0], breaks: [pause, pause] }] }, 'shifts.0.breaks.1.id']] as const) {
    const result = scheduleInputSchema.safeParse(input); expect(result.success).toBe(false); if (!result.success) expect(result.error.issues.some(issue => issue.path.join('.') === path)).toBe(true);
  }
});
