import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

const run = (...args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'scripts/constraint-scheduler-demo.ts', ...args], { encoding: 'utf8' });
function readReport(id: string) {
  const result = run(id);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  return JSON.parse(result.stdout);
}

it('prints a versioned, qualified proposal with pinned sources and local overnight reservations', () => {
  expect(readReport('basic')).toMatchObject({
    schemaVersion: 1, case: { id: 'basic', version: 1, schemaVersion: 1 },
    sources: { plan: { id: 101, version: 1 }, workforce: { id: 201, version: 1 },
      publications: [{ id: 301, versionKey: 'bread:1' }, { id: 302, versionKey: 'rolls:1' }],
      process: { id: 'synthetic-process', version: 1 }, laborPolicy: { id: 'synthetic-rest-and-extra', version: 1 } },
    status: 'proven_optimum', label: expect.stringContaining('tylko'), proof: 'optimality',
    coverage: { kind: 'known_subset', missing: [{ rule: 'wait_window', effect: 'limited_coverage' }] },
    horizon: { zone: 'Europe/Warsaw', minutes: 2160 },
    search: { stopReason: 'exhausted', limits: { nodes: 100_000, milliseconds: 2_000 } },
    proposal: { personMinutes: 50, score: { tardinessMinutes: 0, extraPersonMinutes: 0 },
      reservations: expect.arrayContaining([expect.objectContaining({ operationId: 'retard', resourceId: 'cold',
        startAt: { instant: '2026-12-07T19:00:00.000Z', local: expect.stringMatching(/07\.12\.2026.*20:00.*\+01:00/) },
        endAt: { instant: '2026-12-08T05:00:00.000Z', local: expect.stringMatching(/08\.12\.2026.*06:00.*\+01:00/) } })]),
      setups: [{ resourceId: 'oven', fromC: 240, toC: 180, start: 1840, end: 1855, labor: [{ workerId: 'baker-a', skill: 'baker' }] }] },
  });
});

it('prints exhausted infeasibility and its sourced conflict, not a proposal', () => {
  const report = readReport('impossible-cutoff');
  expect(report).toMatchObject({ status: 'infeasible', proof: 'infeasibility', coverage: { kind: 'complete', missing: [] },
    sources: { plan: { id: 101, version: 1 }, workforce: { id: 201, version: 1 } }, search: { stopReason: 'exhausted' },
    conflicts: [{ rule: 'hard_deadline', operationIds: ['rolls-bake/1'], interval: [1860, 1861], source: { id: 'synthetic-plan/101', version: 1 } }],
  });
  expect(report).not.toHaveProperty('proposal');
});

it('does not present missing oven capacity as a success or a solver result', () => {
  const report = readReport('missing-capacity');
  expect(report).toMatchObject({ status: 'not_evaluated', label: expect.stringContaining('Nie oceniono'), proof: 'none',
    coverage: { kind: 'not_checked', missing: [{ rule: 'capacity', scope: { resourceId: 'oven' }, effect: 'blocks_model' }] },
  });
  expect(report).not.toHaveProperty('search');
  expect(report).not.toHaveProperty('proposal');
});

it.each([[], ['unknown-case'], ['./package.json'], ['https://example.test/basic'], ['basic', './package.json']])(
  'rejects invocations outside the single bundled case selector: %j', (...args) => {
    const result = run(...args);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Wybierz jeden');
  },
);

it('preserves the pinned input and objective on replay, and selects new pins without replacing the old result', () => {
  const first = readReport('basic');
  const revised = readReport('revised');
  const replay = readReport('basic');
  expect(first.inputId).toMatch(/^[a-f0-9]{64}$/);
  expect(first.resultId).toMatch(/^[a-f0-9]{64}$/);
  expect(replay.inputId).toBe(first.inputId);
  expect(replay.objective).toEqual(first.objective);
  expect(replay.proposal).toEqual(first.proposal);
  expect(revised.inputId).not.toBe(first.inputId);
  expect(revised.resultId).not.toBe(first.resultId);
  expect(revised).toMatchObject({ sources: { plan: { id: 102, version: 2 }, workforce: { id: 202, version: 2 } },
    coverage: { kind: 'complete', missing: [] }, objective: first.objective });
});
