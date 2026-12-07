import { afterEach, expect, it, vi } from 'vitest';
import { getSchedulerFixture } from './fixtures';
import { reportConnectedScheduler, reportSchedulerFixture } from './report';
import * as checker from './witness';
import * as solver from './solve';

afterEach(() => vi.restoreAllMocks());

it('does not invoke the solver or return a receipt after either source or authentication fails', () => {
  const solve = vi.spyOn(solver, 'solveScheduler');
  for (const code of ['authentication', 'plan_source', 'workforce_source'] as const) {
    expect(reportConnectedScheduler({ ok: false, code })).toEqual({ ok: false, code });
  }
  expect(solve).not.toHaveBeenCalled();
});

it('keeps input and objective identity across changed outcomes and excludes timing from result identity', () => {
  const fixture = getSchedulerFixture('extra-block')!;
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const complete = reportSchedulerFixture(fixture);
  expect(complete).toMatchObject({ status: 'proven_optimum', proof: 'optimality', objective: { version: 1,
    tiers: ['tardinessMinutes', 'extraPersonMinutes'] }, proposal: { score: { extraPersonMinutes: 30, tardinessMinutes: 60 } } });
  clock.mockReset().mockReturnValue(2_000).mockReturnValueOnce(0);
  const unresolved = reportSchedulerFixture(fixture);
  expect(unresolved).toMatchObject({ status: 'unresolved', proof: 'none', inputId: complete.inputId,
    objective: complete.objective, search: { stopReason: 'time_limit', visitedNodes: 0, elapsedMilliseconds: 2_000 } });
  expect(unresolved).not.toHaveProperty('proposal');
  expect(unresolved).not.toHaveProperty('conflicts');
  expect(unresolved.resultId).not.toBe(complete.resultId);
  clock.mockReset().mockReturnValue(2_001).mockReturnValueOnce(0);
  expect(reportSchedulerFixture(fixture).resultId).toBe(unresolved.resultId);
});

it('presents a checked incumbent at a time limit without an optimality claim', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const realCheck = checker.checkSchedulerWitness;
  vi.spyOn(checker, 'checkSchedulerWitness').mockImplementationOnce(realCheck).mockImplementationOnce((...args) => {
    const result = realCheck(...args);
    clock.mockReturnValue(2_000);
    return result;
  });
  expect(reportSchedulerFixture(getSchedulerFixture('extra-block')!)).toMatchObject({ status: 'feasible', proof: 'none',
    search: { stopReason: 'time_limit' }, proposal: { score: { extraPersonMinutes: 30, tardinessMinutes: 60 } } });
});

it('does not expose failed candidate validation as a proposal or a feasibility conflict', () => {
  const check = checker.checkSchedulerWitness;
  vi.spyOn(checker, 'checkSchedulerWitness').mockImplementationOnce((model, candidate) => check(model, { ...candidate, setups: [] }));
  const report = reportSchedulerFixture(getSchedulerFixture('revised')!);
  expect(report).toMatchObject({ status: 'engine_error', proof: 'none', coverage: { kind: 'not_checked' },
    search: { stopReason: 'checker_disagreement' }, diagnostic: { rule: 'setup_missing' } });
  expect(report).not.toHaveProperty('proposal');
  expect(report).not.toHaveProperty('conflicts');
});

it('reports malformed bundled input separately from missing evidence or a solver result', () => {
  const fixture = getSchedulerFixture('basic')!;
  fixture.horizon.start.local = '2026-12-07T00:00:01';
  const report = reportSchedulerFixture(fixture);
  expect(report).toMatchObject({ status: 'invalid', proof: 'none', coverage: { kind: 'not_checked', missing: [] },
    diagnostic: { rule: 'minute_precision' } });
  expect(report).not.toHaveProperty('search');
  expect(report).not.toHaveProperty('proposal');
});
