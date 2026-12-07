import { union, type Interval } from '../workforce/intervals';
import type { SchedulerCompilation, SchedulerModel, SchedulerOperation } from './model';
import { checkSchedulerWitness, type CheckedSchedulerWitness, type SchedulerCandidate, type SchedulerConflict, type SchedulerScore } from './witness';

type Cutoff = 'node_limit' | 'time_limit';
type SearchEvidence<Stop extends string> = {
  stopReason: Stop; visitedNodes: number; elapsedMilliseconds: number; limits: { nodes: number; milliseconds: number };
};
type SearchResult =
  | { status: 'proven_optimum'; search: SearchEvidence<'exhausted'>; incumbent: CheckedSchedulerWitness }
  | { status: 'infeasible'; search: SearchEvidence<'exhausted'>; conflicts: SchedulerConflict[] }
  | { status: 'feasible'; search: SearchEvidence<Cutoff>; incumbent: CheckedSchedulerWitness }
  | { status: 'unresolved'; search: SearchEvidence<Cutoff> }
  | { status: 'engine_error'; search: SearchEvidence<'checker_disagreement'>; issue: SchedulerConflict };
export type SchedulerSolveResult = Exclude<SchedulerCompilation, { kind: 'ready' }> |
  (SearchResult & { missing: Extract<SchedulerCompilation, { kind: 'ready' }>['missing'] });

type Placed = { operationId: string; start: number; end: number; workerIds: readonly string[] };
const covers = (ranges: readonly (readonly [number, number])[], start: number, end: number) => ranges.some(([a, b]) => a <= start && end <= b);
const compareId = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const better = (a: SchedulerScore, b: SchedulerScore) => a.tardinessMinutes < b.tardinessMinutes ||
  (a.tardinessMinutes === b.tardinessMinutes && a.extraPersonMinutes < b.extraPersonMinutes);

/** Search only a U1 compilation. A caller may lower, but not raise, the node budget. */
export function solveScheduler(compilation: SchedulerCompilation, options: { maxNodes?: number } = {}): SchedulerSolveResult {
  if (compilation.kind !== 'ready') return compilation;
  const { model, missing } = compilation;
  const started = performance.now();
  const limits = { nodes: options.maxNodes ?? model.bounds.nodes, milliseconds: model.bounds.milliseconds };
  if (!Number.isInteger(limits.nodes) || limits.nodes < 1 || limits.nodes > model.bounds.nodes) throw new RangeError('Invalid scheduler node budget');
  let visitedNodes = 0, elapsedMilliseconds = 0;
  let incumbent: CheckedSchedulerWitness | undefined;
  let disagreement: SchedulerConflict | undefined;
  const evidence = <Stop extends string>(stopReason: Stop): SearchEvidence<Stop> => ({ stopReason, visitedNodes, elapsedMilliseconds, limits });
  function checkTime() {
    elapsedMilliseconds = performance.now() - started;
    if (elapsedMilliseconds >= limits.milliseconds) throw 'time_limit' satisfies Cutoff;
  }
  function visit() {
    checkTime();
    // Count entry, including pruned attempts. At the cap do not descend or check a new witness.
    if (++visitedNodes >= limits.nodes) throw 'node_limit' satisfies Cutoff;
  }

  const placed = new Map<string, Placed>();
  const setups: SchedulerCandidate['setups'][number][] = [];
  const bakes: (Placed & { temperatureC: number })[] = [];
  const cold = new Float64Array(model.horizon.minutes);
  const oven = new Uint8Array(model.horizon.minutes);
  const workers: { id: string; busy: Uint8Array; hours: Interval[]; skills: Set<string> }[] = [];
  const remaining = [...model.operations].sort((a, b) => compareId(a.id, b.id));
  const order: SchedulerOperation[] = [];
  const ordered = new Set<string>();
  const hardDue = new Map(model.items.filter(item => item.deadline.kind === 'hard').map(item => [item.deadline.operationId, item.deadline.minute]));

  // Iterative slot DFS (a row can have many labor segments). A slot attempt is a node
  // even when qualification, availability or overlap rejects it immediately.
  function assignLabor(start: number, slots: SchedulerOperation['labor'], advance: (workerIds: readonly string[]) => void) {
    const choices: number[] = [];
    let slot = 0, nextWorker = 0;
    while (true) {
      checkTime();
      if (slot === slots.length) {
        advance(choices.map(index => workers[index].id));
      } else if (nextWorker < workers.length) {
        visit();
        const worker = workers[nextWorker];
        const { offset, duration, skill } = slots[slot], a = start + offset, b = a + duration;
        if (worker.skills.has(skill) && covers(worker.hours, a, b) && !worker.busy.subarray(a, b).includes(1)) {
          worker.busy.fill(1, a, b);
          choices.push(nextWorker);
          slot++;
          nextWorker = 0;
        } else nextWorker++;
        continue;
      }
      if (slot === 0) return;
      slot--;
      const { offset, duration } = slots[slot], a = start + offset;
      const last = choices.pop()!;
      workers[last].busy.fill(0, a, a + duration);
      nextWorker = last + 1;
    }
  }

  function acceptCandidate() {
    checkTime();
    const check = checkSchedulerWitness(model, { operations: [...placed.values()], setups }, checkTime);
    // A check that finishes at/after the cutoff never promotes this candidate.
    checkTime();
    if (check.kind === 'rejected') {
      disagreement = check.issue;
      throw 'checker_disagreement';
    }
    if (!incumbent || better(check.witness.score, incumbent.score)) incumbent = check.witness;
  }

  function placeSetups(loads: typeof bakes, index: number) {
    checkTime();
    if (index >= loads.length) return acceptCandidate();
    const before = loads[index - 1], after = loads[index];
    const transition = model.transitions.find(row => row.fromC === before.temperatureC && row.toC === after.temperatureC);
    // U1 supplies all possible adjacencies, including explicit zero-duration rows.
    // A missing direction rules out this order (e.g. precedence-implied non-adjacency).
    if (!transition) return;
    if (transition.duration === 0) return placeSetups(loads, index + 1);
    for (let start = before.end; start + transition.duration <= after.start; start++) {
      visit();
      if (!covers(model.oven.availability, start, start + transition.duration)) continue;
      assignLabor(start, transition.labor, workerIds => {
        setups.push({ beforeId: before.operationId, afterId: after.operationId, start, workerIds });
        placeSetups(loads, index + 1);
        setups.pop();
      });
    }
  }

  function placeOperations(index: number) {
    checkTime();
    if (index === order.length) {
      // Positive oven loads never overlap; the chosen minute starts determine their
      // unique order. Separate gaps let us enumerate setups without a greedy placement.
      return placeSetups([...bakes].sort((a, b) => a.start - b.start), 1);
    }
    const op = order[index];
    const earliest = Math.max(op.start[0], ...op.predecessors.map(id => placed.get(id)!.end),
      op.phase ? placed.get(op.phase.operationId)!.start + op.phase.offset : 0);
    const latest = Math.min(op.start[1], model.horizon.minutes - op.duration,
      op.phase ? placed.get(op.phase.operationId)!.end - op.duration : Infinity,
      (hardDue.get(op.id) ?? Infinity) - op.duration,
      op.waitWindow ? Math.max(...op.waitWindow.predecessorIds.map(id => placed.get(id)!.end)) + op.waitWindow.maxMinutes : Infinity);
    for (let start = earliest; start <= latest; start++) {
      visit();
      const end = start + op.duration;
      if (op.oven && (op.oven.pieces > model.oven.capacity || !covers(model.oven.availability, start, end) || oven.subarray(start, end).includes(1))) continue;
      if (op.cold) {
        if (!covers(model.cold.availability, start, end)) continue;
        const room = model.cold.capacity - op.cold.amount;
        if (cold.subarray(start, end).some(occupied => occupied > room)) continue;
      }
      const amount = op.cold?.amount ?? 0;
      if (op.cold) for (let minute = start; minute < end; minute++) cold[minute] += amount;
      if (op.oven) oven.fill(1, start, end);
      assignLabor(start, op.labor, workerIds => {
        const row = { operationId: op.id, start, end, workerIds };
        placed.set(op.id, row);
        if (op.oven) bakes.push({ ...row, temperatureC: op.oven.temperatureC });
        placeOperations(index + 1);
        if (op.oven) bakes.pop();
        placed.delete(op.id);
      });
      if (op.oven) oven.fill(0, start, end);
      if (op.cold) for (let minute = start; minute < end; minute++) cold[minute] -= amount;
    }
  }

  try {
    visit(); // Root; timing starts before any search domain preparation.
    for (const worker of [...model.workers].sort((a, b) => compareId(a.id, b.id))) {
      const skills = new Set<string>();
      for (const skill of worker.skills) {
        checkTime();
        if (skill.state === 'confirmed') skills.add(skill.id);
      }
      workers.push({ id: worker.id, skills, busy: new Uint8Array(model.horizon.minutes),
        hours: union([...worker.regular, ...worker.extra].map(([a, b]): Interval => [a, b])) });
    }
    while (remaining.length) {
      checkTime();
      const index = remaining.findIndex(op => op.predecessors.every(id => ordered.has(id)) && (!op.phase || ordered.has(op.phase.operationId)));
      const [next] = remaining.splice(index, 1); // U1 has checked the DAG.
      order.push(next);
      ordered.add(next.id);
    }
    placeOperations(0);
    checkTime();
    const conflicts = incumbent ? [] : fixedConflicts(model, workers, checkTime);
    // Never publish exhaustion on the strength of a sample taken before final work.
    checkTime();
    return incumbent ? { status: 'proven_optimum', incumbent, missing, search: evidence('exhausted') }
      : { status: 'infeasible', conflicts, missing, search: evidence('exhausted') };
  } catch (stop) {
    if (stop === 'checker_disagreement' && disagreement) return { status: 'engine_error', issue: disagreement, missing, search: evidence(stop) };
    if (stop !== 'time_limit' && stop !== 'node_limit') throw stop;
    return incumbent ? { status: 'feasible', incumbent, missing, search: evidence(stop) }
      : { status: 'unresolved', missing, search: evidence(stop) };
  }
}

/** Only facts independent of a sampled branch are eligible for a proof diagnostic. */
function fixedConflicts(model: SchedulerModel, workers: readonly { id: string; hours: Interval[]; skills: Set<string> }[], checkpoint: () => void): SchedulerConflict[] {
  const conflicts: SchedulerConflict[] = [];
  for (const op of model.operations) {
    checkpoint();
    for (const item of model.items) {
      if (item.deadline.kind !== 'hard' || item.deadline.operationId !== op.id) continue;
      const earliestEnd = op.start[0] + op.duration, due = item.deadline.minute;
      if (earliestEnd > due) conflicts.push({ rule: 'hard_deadline', operationIds: [op.id], interval: [due, earliestEnd],
        actualMinutes: earliestEnd, limitMinutes: due, source: { id: `${model.sources.plan.planKey}/${model.sources.plan.id}`, version: model.sources.plan.version } });
    }
    if (op.waitWindow) {
      const { maxMinutes, predecessorIds } = op.waitWindow;
      const latestReady = Math.max(...model.operations.filter(row => predecessorIds.includes(row.id)).map(row => row.start[1] + row.duration));
      if (op.start[0] - latestReady > maxMinutes) conflicts.push({ rule: 'wait_window', operationIds: [op.id, ...predecessorIds],
        interval: [latestReady, op.start[0]], actualMinutes: op.start[0] - latestReady, limitMinutes: maxMinutes, source: op.source });
    }
  }
  type FixedSlot = { id: string; skill: string; start: number; end: number };
  const onlyWorker = new Map<string, (FixedSlot | undefined)[]>();
  const source = { id: `${model.sources.workforce.scheduleKey}/${model.sources.workforce.id}`, version: model.sources.workforce.version };
  for (const op of model.operations) {
    if (op.start[0] !== op.start[1] || op.start[0] + op.duration > model.horizon.minutes) continue;
    for (const slot of op.labor) {
      checkpoint();
      const start = op.start[0] + slot.offset, end = start + slot.duration;
      const eligible = workers.filter(worker => worker.skills.has(slot.skill) && covers(worker.hours, start, end));
      if (eligible.length === 0) return [...conflicts, { rule: 'fixed_staffing', operationIds: [op.id], workerIds: [], skills: [slot.skill], interval: [start, end], source }];
      if (eligible.length !== 1) continue;
      const workerId = eligible[0].id;
      const minutes = onlyWorker.get(workerId) ?? new Array<FixedSlot | undefined>(model.horizon.minutes);
      onlyWorker.set(workerId, minutes);
      const fixed = { id: op.id, skill: slot.skill, start, end };
      for (let minute = start; minute < end; minute++) {
        const prior = minutes[minute];
        if (prior) return [...conflicts, { rule: 'fixed_staffing', operationIds: [...new Set([prior.id, op.id])],
          workerIds: [workerId], skills: [...new Set([prior.skill, slot.skill])], interval: [Math.max(prior.start, start), Math.min(prior.end, end)], source }];
        minutes[minute] = fixed;
      }
    }
  }
  return conflicts;
}
