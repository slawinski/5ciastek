import { union, type Interval } from '../workforce/intervals';
import type { SchedulerModel, SchedulerOperation } from './model';

type Source = SchedulerOperation['source'];
type Range = readonly [number, number];
type Placement = { readonly start: number; readonly workerIds: readonly string[] };
export type SchedulerCandidate = {
  readonly operations: readonly (Placement & { operationId: string })[];
  readonly setups: readonly (Placement & { beforeId: string; afterId: string })[];
};
export type SchedulerScore = { tardinessMinutes: number; extraPersonMinutes: number };
type Timed = { start: number; end: number };
type CheckedLabor = Timed & { workerId: string; skill: string; slot: number };
export type CheckedSchedulerWitness = {
  score: SchedulerScore;
  personMinutes: number;
  operations: (Timed & { operationId: string; itemId: string; kind: SchedulerOperation['kind']; source: Source; labor: CheckedLabor[] })[];
  setups: (Timed & { beforeId: string; afterId: string; fromC: number; toC: number; resourceId: string; source: Source; labor: CheckedLabor[] })[];
  reservations: (Timed & { operationId: string; resourceId: string; amount: number; unit: 'piece' | 'slot'; temperatureC?: number; source: Source })[];
};
export type SchedulerConflict = {
  rule: string;
  operationIds: string[];
  source: Source;
  interval?: Range;
  resourceId?: string;
  workerIds?: string[];
  skills?: string[];
  actualMinutes?: number;
  limitMinutes?: number;
};
export type WitnessCheck = { kind: 'checked'; witness: CheckedSchedulerWitness } | { kind: 'rejected'; issue: SchedulerConflict };

const covers = (intervals: readonly Range[], start: number, end: number) => intervals.some(([a, b]) => a <= start && end <= b);
const workerHours = (worker: SchedulerModel['workers'][number]) => union([...worker.regular, ...worker.extra].map(([a, b]): Interval => [a, b]));

/** Reconstruct only from model + proposed minute starts and slot assignments. No search state or claimed values. */
export function checkSchedulerWitness(model: SchedulerModel, candidate: SchedulerCandidate, checkpoint: () => void = () => {}): WitnessCheck {
  checkpoint();
  const { operations: placed, setups: proposedSetups } = candidate;
  const reject = (rule: string, operationIds: string[], fields: Partial<Omit<SchedulerConflict, 'rule' | 'operationIds'>> = {}): WitnessCheck =>
    ({ kind: 'rejected', issue: { rule, operationIds, source: model.sources.process, ...fields } });
  if (placed.length !== model.operations.length || proposedSetups.length > model.expandedOperationBound - placed.length) return reject('assignment_count', []);
  const byId = new Map(placed.map(row => [row.operationId, row]));
  const ends = new Map<string, number>();
  const witness: CheckedSchedulerWitness = { score: { tardinessMinutes: 0, extraPersonMinutes: 0 }, personMinutes: 0,
    operations: [], setups: [], reservations: [] };
  const assigned: (CheckedLabor & { operationIds: string[] })[] = [];

  function readLabor(slots: SchedulerOperation['labor'], placement: Placement, operationIds: string[], hours: Map<string, Interval[]>) {
    if (slots.length !== placement.workerIds.length) return null;
    const labor: CheckedLabor[] = [];
    for (const [slot, demand] of slots.entries()) {
      checkpoint();
      const start = placement.start + demand.offset, end = start + demand.duration;
      const workerId = placement.workerIds[slot];
      const worker = model.workers.find(row => row.id === workerId);
      if (!worker || !worker.skills.some(row => {
        checkpoint();
        return row.id === demand.skill && row.state === 'confirmed';
      }) || !covers(hours.get(workerId)!, start, end)) return null;
      const segment = { workerId, skill: demand.skill, slot, start, end };
      labor.push(segment);
      assigned.push({ ...segment, operationIds });
      witness.personMinutes += demand.duration;
      for (const [a, b] of worker.extra) {
        checkpoint();
        witness.score.extraPersonMinutes += Math.max(0, Math.min(end, b) - Math.max(start, a));
      }
    }
    return labor;
  }

  const hours = new Map(model.workers.map(worker => [worker.id, workerHours(worker)]));
  const loads: { id: string; start: number; end: number; temperatureC: number }[] = [];
  const cold: { id: string; start: number; end: number; amount: number }[] = [];
  const totals = new Map<string, number>();
  for (const operation of model.operations) {
    checkpoint();
    const input = byId.get(operation.id);
    if (!input) return reject('operation_identity', [operation.id]);
    const { start } = input, end = start + operation.duration;
    const ids = [operation.id], interval = [start, end] as const;
    if (!Number.isInteger(start) || start < operation.start[0] || start > operation.start[1] || start < 0 || end > model.horizon.minutes) {
      return reject('start_domain', ids, { interval });
    }
    ends.set(operation.id, end);
    const labor = readLabor(operation.labor, input, ids, hours);
    if (!labor) return reject('labor_slot', ids, { interval });
    witness.operations.push({ operationId: operation.id, itemId: operation.itemId, kind: operation.kind, source: operation.source, start, end, labor });
    if (operation.oven) {
      const { temperatureC, pieces, unit } = operation.oven;
      if (unit !== model.oven.unit || pieces > model.oven.capacity || !covers(model.oven.availability, start, end)) {
        return reject('oven_load', ids, { interval, resourceId: model.oven.id });
      }
      totals.set(operation.itemId, (totals.get(operation.itemId) ?? 0) + pieces);
      loads.push({ id: operation.id, start, end, temperatureC });
      witness.reservations.push({ operationId: operation.id, start, end, amount: pieces, unit, temperatureC, resourceId: model.oven.id, source: operation.source });
    }
    if (operation.cold) {
      const { amount, unit } = operation.cold;
      if (unit !== model.cold.unit || !covers(model.cold.availability, start, end)) return reject('cold_reservation', ids, { interval, resourceId: model.cold.id });
      cold.push({ id: operation.id, start, end, amount });
      witness.reservations.push({ operationId: operation.id, start, end, amount, unit, resourceId: model.cold.id, source: operation.source });
    }
  }
  for (const operation of model.operations) {
    checkpoint();
    const { start } = byId.get(operation.id)!;
    if (operation.predecessors.some(id => ends.get(id)! > start)) return reject('precedence', [operation.id, ...operation.predecessors]);
    if (operation.phase && (start < byId.get(operation.phase.operationId)!.start + operation.phase.offset || ends.get(operation.id)! > ends.get(operation.phase.operationId)!)) {
      return reject('passive_phase', [operation.id, operation.phase.operationId]);
    }
    if (operation.waitWindow) {
      const { maxMinutes, predecessorIds } = operation.waitWindow;
      const ready = Math.max(...predecessorIds.map(id => ends.get(id)!));
      if (start - ready > maxMinutes) return reject('wait_window', [operation.id, ...predecessorIds], {
        interval: [ready, start], actualMinutes: start - ready, limitMinutes: maxMinutes,
      });
    }
  }
  for (const item of model.items) {
    const { operationId, minute, kind } = item.deadline;
    if ((totals.get(item.id) ?? 0) !== item.quantity) return reject('partition', [operationId]);
    const end = ends.get(operationId)!;
    if (kind === 'hard' && end > minute) return reject('hard_deadline', [operationId], {
      source: { id: `${model.sources.plan.planKey}/${model.sources.plan.id}`, version: model.sources.plan.version },
      interval: [minute, end], actualMinutes: end, limitMinutes: minute,
    });
    if (kind === 'soft') witness.score.tardinessMinutes += Math.max(0, end - minute);
  }
  for (const row of cold) {
    const simultaneous = cold.filter(other => other.start <= row.start && row.start < other.end);
    if (simultaneous.reduce((total, other) => total + other.amount, 0) > model.cold.capacity) {
      return reject('cold_capacity', simultaneous.map(other => other.id), {
        resourceId: model.cold.id, interval: [row.start, Math.min(...simultaneous.map(other => other.end))],
      });
    }
  }
  loads.sort((a, b) => a.start - b.start);
  for (const [index, after] of loads.entries()) {
    checkpoint();
    if (index === 0) continue;
    const before = loads[index - 1], ids = [before.id, after.id], resourceId = model.oven.id;
    if (after.start < before.end) return reject('oven_overlap', ids, { resourceId, interval: [after.start, Math.min(before.end, after.end)] });
    const transition = model.transitions.find(row => row.fromC === before.temperatureC && row.toC === after.temperatureC);
    if (!transition) return reject('oven_transition', ids, { resourceId });
    if (transition.duration === 0) continue;
    const setup = proposedSetups.find(row => row.beforeId === before.id && row.afterId === after.id);
    if (!setup) return reject('setup_missing', ids, { resourceId });
    const { start } = setup, end = start + transition.duration, interval = [start, end] as const;
    if (!Number.isInteger(start) || start < before.end || end > after.start || !covers(model.oven.availability, start, end)) {
      return reject('setup_interval', ids, { resourceId, interval });
    }
    const labor = readLabor(transition.labor, setup, ids, hours);
    if (!labor) return reject('setup_labor', ids, { resourceId, interval });
    witness.setups.push({ beforeId: before.id, afterId: after.id, fromC: transition.fromC, toC: transition.toC, resourceId, source: transition.source, start, end, labor });
  }
  if (witness.setups.length !== proposedSetups.length) return reject('setup_identity', [], { resourceId: model.oven.id });

  assigned.sort((a, b) => a.start - b.start);
  const previous = new Map<string, typeof assigned[number]>();
  for (const row of assigned) {
    checkpoint();
    const prior = previous.get(row.workerId);
    if (prior && prior.end > row.start) return reject('worker_overlap', [...prior.operationIds, ...row.operationIds], {
      source: { id: `${model.sources.workforce.scheduleKey}/${model.sources.workforce.id}`, version: model.sources.workforce.version },
      interval: [row.start, Math.min(prior.end, row.end)], workerIds: [row.workerId], skills: [...new Set([prior.skill, row.skill])],
    });
    previous.set(row.workerId, row);
  }
  checkpoint();
  return { kind: 'checked', witness };
}
