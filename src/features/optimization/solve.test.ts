import { afterEach, expect, it, vi } from 'vitest';
import { getSchedulerFixture } from './fixtures';
import { compileSchedulerModel } from './model';
import { solveScheduler } from './solve';
import * as checker from './witness';

afterEach(() => vi.restoreAllMocks());

const fixture = (id: string) => {
  const input = getSchedulerFixture(id);
  if (!input) throw new Error(`Unknown fixture: ${id}`);
  return input;
};

it('accepts completion at the hard deadline but proves a fixed one-minute miss infeasible', () => {
  const atDeadline = fixture('impossible-cutoff');
  atDeadline.process.operations.find(row => row.id === 'rolls-bake')!.duration = 5;
  expect(solveScheduler(compileSchedulerModel(atDeadline))).toMatchObject({
    status: 'proven_optimum', incumbent: { score: { tardinessMinutes: 0 } },
  });
  expect(solveScheduler(compileSchedulerModel(fixture('impossible-cutoff')))).toMatchObject({
    status: 'infeasible', search: { stopReason: 'exhausted' },
    conflicts: [{ rule: 'hard_deadline', operationIds: ['rolls-bake/1'], actualMinutes: 1861, limitMinutes: 1860 }],
  });
});

it('explains fixed 06:00 overlap even with later time or a second unqualified worker', () => {
  for (const id of ['fixed-overlap', 'unqualified-overlap']) {
    expect(solveScheduler(compileSchedulerModel(fixture(id)))).toMatchObject({ status: 'infeasible', conflicts: [{
      rule: 'fixed_staffing', operationIds: ['bread-shape', 'rolls-shape'], workerIds: ['baker-a'], skills: ['baker'],
      interval: [1800, 1820], source: { id: expect.stringContaining(id), version: expect.any(Number) },
    }] });
  }
  expect(solveScheduler(compileSchedulerModel(fixture('qualified-overlap')))).toMatchObject({ status: 'proven_optimum', incumbent: {
    operations: expect.arrayContaining([
      expect.objectContaining({ operationId: 'bread-shape', start: 1800, labor: [expect.objectContaining({ workerId: 'baker-a' })] }),
      expect.objectContaining({ operationId: 'rolls-shape', start: 1800, labor: [expect.objectContaining({ workerId: 'baker-b' })] }),
    ]),
  } });
});

function solved(id: string) {
  const compiled = compileSchedulerModel(fixture(id));
  const result = solveScheduler(compiled);
  if (compiled.kind !== 'ready' || !('status' in result) || result.status !== 'proven_optimum') throw new Error(`Expected optimum for ${id}`);
  return { model: compiled.model, incumbent: result.incumbent };
}

it('reserves separate pinned loads and directional setup, with continuous overnight cold and only assigned labor', () => {
  const { model, incumbent } = solved('basic');
  const loads = incumbent.reservations.filter(row => row.resourceId === 'oven').sort((a, b) => a.start - b.start);
  expect(model.oven.capacity).toBe(20);
  expect(loads.map(({ start, end, amount, unit, temperatureC }) => [start, end, amount, unit, temperatureC])).toEqual([
    [1820, 1830, 12, 'piece', 240], [1830, 1840, 12, 'piece', 240], [1855, 1860, 12, 'piece', 180],
  ]);
  expect(incumbent.setups).toMatchObject([{ beforeId: loads[1].operationId, afterId: loads[2].operationId, resourceId: 'oven',
    start: 1840, end: 1855, fromC: 240, toC: 180, labor: [{ start: 1840, end: 1845, workerId: 'baker-a' }] }]);
  const retard = incumbent.reservations.find(row => row.operationId === 'retard')!;
  expect(retard).toMatchObject({ resourceId: 'cold', amount: 1, unit: 'slot', start: 1200, end: 1800 });
  expect(new Date(Date.parse(model.horizon.startInstant) + retard.end * 60_000).toISOString()).toBe('2026-12-08T05:00:00.000Z');
  expect(model.horizon.start.offset).toBe('+01:00');
  expect(incumbent.operations.find(row => row.operationId === 'retard')?.labor).toEqual([]);
  expect(incumbent.operations.find(row => row.operationId === 'fold')?.labor).toMatchObject([{ start: 1230, end: 1235, workerId: 'baker-a' }]);
  expect(incumbent.personMinutes).toBe(50);
  expect(solveScheduler(compileSchedulerModel(fixture('basic')))).toMatchObject({ status: 'proven_optimum', missing: [{ rule: 'wait_window', effect: 'limited_coverage' }] });
});

it.each([['missing-capacity', 'capacity'], ['missing-transition', 'oven_transition']])('reports %s without evaluating search', (id, rule) => {
  const result = solveScheduler(compileSchedulerModel(fixture(id)));
  expect(result).toMatchObject({ kind: 'not_evaluated', missing: [expect.objectContaining({ rule, effect: 'blocks_model' })] });
  expect(result).not.toHaveProperty('search');
  expect(result).not.toHaveProperty('incumbent');
});

it('explains a scoped 45-minute wait against the sourced 30-minute limit, accepting equality', () => {
  const input = fixture('wait-window');
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'infeasible', conflicts: [{
    rule: 'wait_window', operationIds: ['rolls-bake/1', 'rolls-shape'], interval: [1820, 1865], actualMinutes: 45, limitMinutes: 30,
    source: input.process.source,
  }] });
  input.process.operations.find(row => row.id === 'rolls-bake')!.waitWindow = { kind: 'max', minutes: 45, predecessorId: 'rolls-shape' };
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'proven_optimum' });
});

it('moves a flexible earlier-ID operation around a tighter one instead of replaying first-fit', () => {
  const input = fixture('fixed-overlap');
  const tight = input.process.operations.find(row => row.id === 'bread-shape')!;
  const flexible = input.process.operations.find(row => row.id === 'rolls-shape')!;
  flexible.id = 'a-flexible-rolls';
  flexible.start = [tight.start[0], { ...tight.start[0], local: '2026-12-08T06:20:00' }];
  input.process.operations.find(row => row.id === 'rolls-bake')!.predecessors[0] = flexible.id;
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'proven_optimum', incumbent: { operations: expect.arrayContaining([
    expect.objectContaining({ operationId: tight.id, start: 1800, end: 1820 }),
    expect.objectContaining({ operationId: flexible.id, start: 1820, end: 1840 }),
  ]) } });
});

it('backtracks to a later setup start when the first oven gap minute has no free worker', () => {
  const input = fixture('basic');
  const point = (minute: string) => ({ local: `2026-12-08T${minute}:00`, offset: '+01:00' });
  input.process.operations.find(row => row.id === 'rolls-bake')!.start = [point('07:00'), point('07:00')];
  input.process.operations.push({ id: 'oven-side-work', itemId: 'bread', kind: 'active', duration: 5, start: [point('06:40'), point('06:40')],
    predecessors: [], labor: [{ skill: 'baker', offset: 0, duration: 5 }], waitWindow: { kind: 'not_applicable' } });
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'proven_optimum', incumbent: { setups: [{
    start: 1845, end: 1860, labor: [{ start: 1845, end: 1850, workerId: 'baker-a' }],
  }] } });
});

it('assigns concurrent setup slots to distinct qualified workers, reserving the multi-skilled worker for cleaning', () => {
  const input = fixture('revised');
  const workforce = input.workforceHistory[0].body;
  workforce.shifts.find(row => row.workerId === 'baker-b')!.endAt = '2026-12-08T05:45:00.000Z';
  workforce.input.workers[0].skills.push({ id: 'cleaner', state: 'confirmed' });
  workforce.input.workers[1].skills.push({ id: 'cleaner', state: 'absent' });
  input.process.transitions.find(row => row.toC === 180)!.labor.push({ skill: 'cleaner', offset: 0, duration: 5 });
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'proven_optimum', incumbent: { setups: [{
    start: 1840, end: 1855, labor: [
      { workerId: 'baker-b', skill: 'baker', start: 1840, end: 1845 },
      { workerId: 'baker-a', skill: 'cleaner', start: 1840, end: 1845 },
    ],
  }] } });
});

it('independently rejects missing setup and overlapping qualified labor in tampered proposals', () => {
  const { model, incumbent } = solved('qualified-overlap');
  const valid = {
    operations: incumbent.operations.map(row => ({ ...row, workerIds: row.labor.map(slot => slot.workerId) })),
    setups: incumbent.setups.map(row => ({ ...row, workerIds: row.labor.map(slot => slot.workerId) })),
  };
  expect(checker.checkSchedulerWitness(model, valid)).toEqual({ kind: 'checked', witness: incumbent });
  expect(checker.checkSchedulerWitness(model, { ...valid, setups: [] })).toMatchObject({
    kind: 'rejected', issue: { rule: 'setup_missing', resourceId: 'oven' },
  });
  const tampered = valid.operations.map(row => row.operationId === 'rolls-shape' ? { ...row, workerIds: ['baker-a'] } : row);
  expect(checker.checkSchedulerWitness(model, { ...valid, operations: tampered })).toMatchObject({
    kind: 'rejected', issue: { rule: 'worker_overlap', interval: [1800, 1820], workerIds: ['baker-a'] },
  });
});

const tinyPoint = (minute: number) => ({ local: `2026-12-08T06:0${minute}:00`, offset: '+01:00' });
const tinyInstant = (minute: number) => `2026-12-08T05:0${minute}:00.000Z`;
function tinyCase(hardDue: number, softDue: number, eligibleExtra: boolean) {
  const input = fixture('extra-block');
  input.process.operations = input.process.operations.filter(row => ['bread-bake', 'rolls-bake', 'pack-rolls'].includes(row.id));
  const [bread, rolls, pack] = input.process.operations;
  for (const row of [bread, rolls, pack]) {
    row.duration = 1;
    row.start = row === pack ? [tinyPoint(1), tinyPoint(5)] : [tinyPoint(0), tinyPoint(2)];
    row.predecessors = row === pack ? ['rolls-bake'] : [];
    row.waitWindow = { kind: 'not_applicable' };
  }
  bread.bake!.loads = [24];
  input.process.oven.capacity = { value: '24', unit: 'piece' };
  pack.labor[0].duration = 1;
  input.process.transitions = [[240, 180], [180, 240]].map(([fromC, toC]) => ({ fromC, toC, duration: 1, labor: [{ skill: 'baker', offset: 0, duration: 1 }] }));
  input.process.milestones[0].operationId = 'bread-bake';
  input.planHistory[1].body.items.forEach((item, index) => {
    const minute = index === 0 ? hardDue : softDue;
    item.deadline = { ...tinyPoint(minute), zone: input.horizon.zone, instant: tinyInstant(minute) };
  });
  input.workforceHistory[1].body.shifts = [{ id: 'tiny-shift', workerId: 'baker-a', startAt: tinyInstant(3), endAt: tinyInstant(6), breaks: [] }];
  input.laborPolicy.workers[0].extra = eligibleExtra ? [{ start: tinyPoint(0), end: tinyPoint(3) }] : [];
  return input;
}

// Cartesian product over the tiny fixture's complete assignments, with one possible
// worker for each slot. No calls to the solver, checker, compiler, or their predicates.
function tinyOracle(hardDue: number, softDue: number, eligibleExtra: boolean) {
  const scores: [number, number][] = [];
  for (const bread of [0, 1, 2]) for (const rolls of [0, 1, 2]) {
    for (const pack of [1, 2, 3, 4, 5]) for (const setup of [0, 1, 2]) {
      const oven = [bread, rolls, setup]; // One occupied minute per job; setup must be strictly between loads.
      if (new Set(oven).size !== 3 || Math.min(bread, rolls) >= setup || setup >= Math.max(bread, rolls)) continue;
      if (bread + 1 > hardDue || pack < rolls + 1 || pack === setup) continue;
      const extra = Number(pack < 3) + Number(setup < 3);
      if (!eligibleExtra && extra) continue;
      scores.push([Math.max(0, pack + 1 - softDue), extra]);
    }
  }
  return scores.sort(([a, b], [c, d]) => a - c || b - d)[0];
}

it.each([
  { hard: 3, soft: 3, extra: true, expected: [0, 2] }, // Prefer on-time packing even though it costs more extra time.
  { hard: 3, soft: 4, extra: true, expected: [0, 1] }, // At equal tardiness, move packing to regular time.
  { hard: 2, soft: 3, extra: true, expected: [1, 1] }, // Bread must go first; reverse order would miss its hard deadline.
  { hard: 0, soft: 4, extra: true, expected: undefined },
  { hard: 3, soft: 4, extra: false, expected: undefined }, // Setup cannot be staffed in the gap with regular time alone.
])('matches the exhaustive oracle (hard=$hard, soft=$soft, extra=$extra)', ({ hard, soft, extra, expected }) => {
  const oracle = tinyOracle(hard, soft, extra);
  expect(oracle).toEqual(expected);
  const result = solveScheduler(compileSchedulerModel(tinyCase(hard, soft, extra)));
  if (!oracle) expect(result).toMatchObject({ status: 'infeasible', search: { stopReason: 'exhausted' } });
  else expect(result).toMatchObject({ status: 'proven_optimum', search: { stopReason: 'exhausted' }, incumbent: { score: {
    tardinessMinutes: oracle[0], extraPersonMinutes: oracle[1],
  } } });
});

it('distinguishes node-first cutoff before and after the first checked 30-extra-minute incumbent', () => {
  vi.spyOn(performance, 'now').mockReturnValue(0);
  const check = vi.spyOn(checker, 'checkSchedulerWitness');
  const compiled = compileSchedulerModel(fixture('extra-block'));
  // In this fixture, the cap of 26 is reached on entry to the last slot of the first viable assignment.
  const before = solveScheduler(compiled, { maxNodes: 26 });
  expect(before).toMatchObject({ status: 'unresolved', search: { stopReason: 'node_limit', visitedNodes: 26, elapsedMilliseconds: 0 } });
  expect(before).not.toHaveProperty('incumbent');
  expect(check).not.toHaveBeenCalled();
  expect(solveScheduler(compiled, { maxNodes: 27 })).toMatchObject({ status: 'feasible', search: { stopReason: 'node_limit', visitedNodes: 27 },
    incumbent: { score: { extraPersonMinutes: 30, tardinessMinutes: 60 } } });
  expect(check).toHaveBeenCalledTimes(1);
});

it('rejects fixed packing outside regular availability if the eligible extra block is removed', () => {
  const input = fixture('extra-block');
  input.laborPolicy.workers[0].extra = [];
  expect(solveScheduler(compileSchedulerModel(input))).toMatchObject({ status: 'infeasible', conflicts: [{
    rule: 'fixed_staffing', operationIds: ['pack-rolls'], workerIds: [], interval: [1890, 1920],
  }] });
});

it('reports a time-first cutoff before root domain iteration', () => {
  const compiled = compileSchedulerModel(fixture('extra-block'));
  vi.spyOn(performance, 'now').mockReturnValue(2_000).mockReturnValueOnce(0);
  const result = solveScheduler(compiled);
  expect(result).toMatchObject({ status: 'unresolved', search: { stopReason: 'time_limit', visitedNodes: 0, elapsedMilliseconds: 2_000 } });
  expect(result).not.toHaveProperty('incumbent');
});

it.each([1, 2])('keeps only already validated evidence when the clock expires inside check #%i', (cutoffCheck) => {
  const compiled = compileSchedulerModel(fixture('extra-block'));
  let now = 0, calls = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const realCheck = checker.checkSchedulerWitness;
  let firstWitness: checker.CheckedSchedulerWitness | undefined;
  vi.spyOn(checker, 'checkSchedulerWitness').mockImplementation((model, candidate, checkpoint) => {
    const expire = ++calls === cutoffCheck;
    let midCheck = 0;
    const checked = realCheck(model, candidate, () => {
      if (expire && ++midCheck === 5) now = 2_000;
      checkpoint?.();
    });
    if (calls === 1 && checked.kind === 'checked') firstWitness = checked.witness;
    return checked;
  });
  const result = solveScheduler(compiled);
  expect(calls).toBe(cutoffCheck);
  expect(result).toMatchObject({ status: cutoffCheck === 1 ? 'unresolved' : 'feasible', search: { stopReason: 'time_limit', elapsedMilliseconds: 2_000 } });
  if (cutoffCheck === 1) expect(result).not.toHaveProperty('incumbent');
  else {
    expect(firstWitness?.score).toEqual({ extraPersonMinutes: 30, tardinessMinutes: 60 });
    expect('incumbent' in result && result.incumbent).toEqual(firstWitness);
  }
});

it('does not promote a candidate when validation returns at the time limit', () => {
  const compiled = compileSchedulerModel(fixture('extra-block'));
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const realCheck = checker.checkSchedulerWitness;
  vi.spyOn(checker, 'checkSchedulerWitness').mockImplementationOnce((...args) => {
    const result = realCheck(...args);
    expect(result.kind).toBe('checked');
    clock.mockReturnValue(2_000);
    return result;
  });
  const result = solveScheduler(compiled);
  expect(result).toMatchObject({ status: 'unresolved', search: { stopReason: 'time_limit', elapsedMilliseconds: 2_000 } });
  expect(result).not.toHaveProperty('incumbent');
});

it('discards even a prior incumbent when the independent checker rejects a later search candidate', () => {
  const compiled = compileSchedulerModel(fixture('extra-block'));
  const realCheck = checker.checkSchedulerWitness;
  vi.spyOn(checker, 'checkSchedulerWitness').mockImplementationOnce(realCheck).mockImplementationOnce((model, candidate) =>
    realCheck(model, { ...candidate, setups: [] }));
  const result = solveScheduler(compiled);
  expect(result).toMatchObject({ status: 'engine_error', search: { stopReason: 'checker_disagreement' }, issue: { rule: 'setup_missing' } });
  expect(result).not.toHaveProperty('incumbent');
  expect(result).not.toHaveProperty('conflicts');
});
