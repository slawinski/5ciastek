import { z } from 'zod';
import { instantSchema, keySchema, quantitySchema } from '../investment-scenarios/values';
import type { PlanBody } from '../production-plans/snapshot';
import { intersect, subtract, type Interval } from '../workforce/intervals';
import { paymentSchema, pointSchema, skillStateSchema } from '../workforce/schema';
import type { ScheduleSnapshot } from '../workforce/snapshot';
import { toInstant } from '../workforce/time';

const id = keySchema;
const positive = z.number().int().positive();
const minutes = z.number().int().nonnegative();
const temperature = z.number().int();
const sourceSchema = z.strictObject({ id, version: positive });
const planPin = z.strictObject({ planKey: id, id: positive, version: positive });
const workforcePin = z.strictObject({ scheduleKey: id, id: positive, version: positive });
const publication = z.strictObject({ id: positive, versionKey: id });
const localRange = z.strictObject({ start: pointSchema, end: pointSchema });
const skill = z.strictObject({ id, state: skillStateSchema });
const zone = z.string().min(1);
const deadline = pointSchema.extend({ zone, instant: instantSchema });
const planItem = z.strictObject({ id, publicationId: positive, versionKey: id, quantity: positive, deadline });
const worker = z.strictObject({ id, skills: z.array(skill), availability: z.strictObject({ known: z.boolean(), intervals: z.array(localRange) }) });
const shift = z.strictObject({ id, workerId: id, startAt: instantSchema, endAt: instantSchema,
  breaks: z.array(z.strictObject({ id, payment: paymentSchema, startAt: instantSchema, endAt: instantSchema })) });
const planRevision = planPin.extend({ body: z.strictObject({ schemaVersion: z.literal(1), items: z.array(planItem) }) });
const workforceRevision = workforcePin.extend({ body: z.strictObject({ schemaVersion: z.literal(1), input: z.strictObject({ zone, workers: z.array(worker) }), shifts: z.array(shift) }) });

// Every entry is one worker slot; a worker cannot fill overlapping slots, even across skills.
const labor = z.strictObject({ skill: id, offset: minutes, duration: positive });
const operation = z.strictObject({ id: id.refine(value => !value.includes('/')), itemId: id,
  kind: z.enum(['active', 'passive', 'auxiliary']), duration: minutes.nullable(),
  start: z.tuple([pointSchema, pointSchema]), predecessors: z.array(id), labor: z.array(labor),
  phase: z.strictObject({ operationId: id, offset: minutes }).optional(),
  waitWindow: z.discriminatedUnion('kind', [z.strictObject({ kind: z.literal('max'), minutes, predecessorId: id.optional() }),
    z.strictObject({ kind: z.literal('missing') }), z.strictObject({ kind: z.literal('not_applicable') })]),
  bake: z.strictObject({ temperatureC: temperature, loads: z.array(positive).min(1) }).optional(),
  cold: z.strictObject({ amount: positive, unit: z.literal('slot') }).optional(),
});
const transition = z.strictObject({ fromC: temperature, toC: temperature, duration: minutes, labor: z.array(labor) });
const availability = z.array(localRange).nullable();
const processSchema = z.strictObject({ source: sourceSchema, publications: z.array(publication), operations: z.array(operation),
  milestones: z.array(z.strictObject({ itemId: id, operationId: id, deadlineKind: z.enum(['hard', 'soft']) })),
  oven: z.strictObject({ id, availability, capacity: quantitySchema.nullable() }),
  cold: z.strictObject({ id, availability, capacity: z.strictObject({ value: positive, unit: z.literal('slot') }).nullable() }),
  transitions: z.array(transition),
});
const fixtureSchema = z.strictObject({ id, version: positive, schemaVersion: z.literal(1),
  horizon: localRange.extend({ zone }), selection: z.strictObject({ plan: planPin, workforce: workforcePin }),
  planHistory: z.array(planRevision), workforceHistory: z.array(workforceRevision), publications: z.array(publication),
  process: processSchema, laborPolicy: z.strictObject({ source: sourceSchema, workforce: workforcePin,
    workers: z.array(z.strictObject({ workerId: id, rest: availability, extra: availability })) }),
});

// Compile-time contacts with the production snapshots, without importing their services or private fields.
type PlanItemContact = Pick<PlanBody['items'][number], 'id' | 'publicationId' | 'versionKey' | 'quantity' | 'deadline'>;
type WorkforceWorker = ScheduleSnapshot['input']['workers'][number];
type WorkforceContact = {
  schemaVersion: ScheduleSnapshot['schemaVersion'];
  input: { zone: ScheduleSnapshot['input']['zone']; workers: {
    id: WorkforceWorker['id']; skills: Pick<WorkforceWorker['skills'][number], 'id' | 'state'>[];
    availability: { known: WorkforceWorker['availability']['known']; intervals: Pick<WorkforceWorker['availability']['intervals'][number], 'start' | 'end'>[] };
  }[] };
  shifts: (Pick<ScheduleSnapshot['shifts'][number], 'id' | 'workerId' | 'startAt' | 'endAt'> & {
    breaks: Pick<ScheduleSnapshot['shifts'][number]['breaks'][number], 'id' | 'payment' | 'startAt' | 'endAt'>[];
  })[];
};
export type SchedulerFixture = Omit<z.input<typeof fixtureSchema>, 'planHistory' | 'workforceHistory'> & {
  planHistory: (z.infer<typeof planPin> & { body: { schemaVersion: PlanBody['schemaVersion']; items: PlanItemContact[] } })[];
  workforceHistory: (z.infer<typeof workforcePin> & { body: WorkforceContact })[];
};

type Source = z.infer<typeof sourceSchema>;
type Scope = { operationId?: string; workerId?: string; skill?: string; resourceId?: string; fromC?: number; toC?: number };
export interface MissingEvidence {
  rule: string;
  scope: Scope;
  source: Source;
  effect: 'limited_coverage' | 'blocks_model';
}
type Sources = { plan: z.infer<typeof planPin>; workforce: z.infer<typeof workforcePin>;
  publications: z.infer<typeof publication>[]; process: Source; laborPolicy: Source };

export const schedulerBounds = Object.freeze({ horizonMinutes: 2160, operations: 12, nodes: 100_000, milliseconds: 2_000 });
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type SchedulerOperation = DeepReadonly<{
  id: string; templateId: string; itemId: string; kind: z.infer<typeof operation>['kind']; duration: number;
  /** Inclusive earliest/latest starts. All reservations and worker intervals are half-open. */
  start: Interval; predecessors: string[];
  /** Release at parent start plus offset, and finish no later than parent end. */
  phase?: z.infer<typeof operation>['phase'];
  /** Start minus the latest end among these scoped predecessors. */
  waitWindow?: { maxMinutes: number; predecessorIds: string[] }; labor: z.infer<typeof labor>[]; cold?: z.infer<typeof operation>['cold'];
  oven?: { temperatureC: number; pieces: number; unit: 'piece' }; source: Source;
}>;
export type SchedulerModel = DeepReadonly<{
  modelVersion: 1; objectiveVersion: 1; bounds: typeof schedulerBounds;
  case: { id: string; version: number; schemaVersion: 1 }; sources: Sources;
  horizon: z.infer<typeof fixtureSchema>['horizon'] & { startInstant: string; endInstant: string; minutes: number };
  workers: { id: string; skills: z.infer<typeof skill>[]; regular: Interval[]; extra: Interval[] }[];
  items: (Omit<PlanItemContact, 'deadline'> & { deadline: PlanItemContact['deadline'] & {
    minute: number; kind: 'hard' | 'soft'; operationId: string;
  } })[];
  operations: SchedulerOperation[];
  oven: { id: string; unit: 'piece'; capacity: number; availability: Interval[] };
  cold: { id: string; unit: 'slot'; capacity: number; availability: Interval[] };
  /** Positive transitions occupy the single oven between consecutive loads, with the supplied labor slots. */
  transitions: (z.infer<typeof transition> & { source: Source })[];
  expandedOperationBound: number;
}>;

type ModelContext = Pick<SchedulerModel, 'case' | 'sources' | 'horizon'>;
export type SchedulerCompilation = DeepReadonly<
  | { kind: 'ready'; model: SchedulerModel; missing: MissingEvidence[] }
  | ({ kind: 'not_evaluated'; missing: MissingEvidence[] } & ModelContext)
  | { kind: 'invalid'; issue: { rule: string; detail: string } }
>;

// Freeze only the parsed projection (not the caller's fixture or its source objects).
function freeze<T extends object>(value: T): DeepReadonly<T> {
  for (const child of Object.values(value)) if (child && typeof child === 'object' && !Object.isFrozen(child)) freeze(child);
  return Object.freeze(value) as DeepReadonly<T>;
}
class InvalidModel extends Error {
  constructor(readonly rule: string, detail: string) { super(detail); }
}
function requireModel(condition: boolean, rule: string, detail: string): asserts condition {
  if (!condition) throw new InvalidModel(rule, detail);
}
function unique<T>(values: T[], key: (value: T) => string | number, scope: string) {
  requireModel(new Set(values.map(key)).size === values.length, 'duplicate_key', scope);
}
function localInstant(point: z.infer<typeof pointSchema>, zoneName: string) {
  try { return toInstant(point, zoneName); }
  catch { throw new InvalidModel('local_time', `${point.local} ${point.offset} (${zoneName})`); }
}
function timestamp(instant: string) {
  const millis = Date.parse(instant);
  requireModel(/T\d{2}:\d{2}:00(?:\.0+)?(?:Z|[+-]\d{2}:\d{2})$/.test(instant) && Number.isSafeInteger(millis) && millis % 60_000 === 0,
    'minute_precision', instant);
  return millis / 60_000;
}
const direction = (fromC: number, toC: number) => `${fromC}/${toC}`;

export function compileSchedulerModel(raw: SchedulerFixture): SchedulerCompilation {
  // Only the pinned revision bodies are inputs. Validate the full parent and version after selecting their IDs.
  const parsed = fixtureSchema.safeParse({ ...raw,
    planHistory: raw.planHistory.filter(row => row.id === raw.selection.plan.id),
    workforceHistory: raw.workforceHistory.filter(row => row.id === raw.selection.workforce.id),
  });
  if (!parsed.success) return freeze({ kind: 'invalid', issue: { rule: 'shape', detail: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ') } });
  try { return compile(parsed.data); }
  catch (error) {
    if (!(error instanceof InvalidModel)) throw error;
    return freeze({ kind: 'invalid', issue: { rule: error.rule, detail: error.message } });
  }
}

function compile(fixture: z.infer<typeof fixtureSchema>): SchedulerCompilation {
  const { process, selection, laborPolicy } = fixture;
  const planMatches = (row: z.infer<typeof planPin>) => row.planKey === selection.plan.planKey && row.id === selection.plan.id && row.version === selection.plan.version;
  const workforceMatches = (row: z.infer<typeof workforcePin>) => row.scheduleKey === selection.workforce.scheduleKey && row.id === selection.workforce.id && row.version === selection.workforce.version;
  unique(fixture.planHistory, row => row.id, 'PLN history');
  unique(fixture.workforceHistory, row => row.id, 'WRK history');
  const plan = fixture.planHistory.find(planMatches), workforce = fixture.workforceHistory.find(workforceMatches);
  requireModel(!!plan && !!workforce && workforceMatches(laborPolicy.workforce), 'revision_pin', 'Selected PLN/WRK revision or labor-policy contact does not match the pinned parent, ID and version.');
  const items = plan.body.items;
  requireModel(items.length > 0 && items.length <= 2 && workforce.body.input.workers.length > 0 && workforce.body.input.workers.length <= 2, 'case_bound', 'Expected one or two products and one or two workers.');
  unique(items, row => row.id, 'PLN items');
  unique(fixture.publications, row => row.id, 'recipe publications');
  unique(process.publications, row => row.id, 'PRC recipe references');
  const selectedPublications = [...new Map(items.map(item => {
    const ref = { id: item.publicationId, versionKey: item.versionKey };
    const matches = (entry: typeof ref) => entry.id === ref.id && entry.versionKey === ref.versionKey;
    requireModel(fixture.publications.some(matches) && process.publications.some(matches), 'publication_pin', item.id);
    return [ref.id, ref];
  })).values()];
  requireModel(process.publications.length === selectedPublications.length, 'publication_pin', 'PRC publication set differs from selected PLN items.');
  const { zone: zoneName } = fixture.horizon;
  const startInstant = localInstant(fixture.horizon.start, zoneName), endInstant = localInstant(fixture.horizon.end, zoneName);
  const origin = timestamp(startInstant), horizonMinutes = timestamp(endInstant) - origin;
  requireModel(horizonMinutes === schedulerBounds.horizonMinutes, 'horizon', 'Expected one 36-hour elapsed horizon.');
  const context: ModelContext = { case: { id: fixture.id, version: fixture.version, schemaVersion: fixture.schemaVersion },
    sources: { ...selection, publications: selectedPublications, process: process.source, laborPolicy: laborPolicy.source },
    horizon: { ...fixture.horizon, startInstant, endInstant, minutes: horizonMinutes } };
  const minute = (instant: string) => timestamp(instant) - origin;
  const localMinute = (point: z.infer<typeof pointSchema>, zone = zoneName) => minute(localInstant(point, zone));
  const range = (start: number, end: number): Interval => {
    requireModel(start < end, 'interval', `${start}–${end}`);
    return [start, end];
  };
  const localIntervals = (rows: z.infer<typeof localRange>[], zone = zoneName) => intersect(
    rows.map(row => range(localMinute(row.start, zone), localMinute(row.end, zone))), [[0, horizonMinutes]],
  );
  const missing: MissingEvidence[] = [];
  const qualify = (rule: string, scope: Scope, source = process.source, effect: MissingEvidence['effect'] = 'blocks_model') => {
    missing.push({ rule, scope, source, effect });
  };

  unique(process.operations, row => row.id, 'operation templates');
  unique(process.milestones, row => row.itemId, 'completion milestones');
  unique(process.transitions, row => direction(row.fromC, row.toC), 'oven transitions');
  requireModel(process.oven.id !== process.cold.id, 'resource_key', 'Resource IDs must be distinct.');
  const templates = new Map(process.operations.map(row => [row.id, row]));
  const expandedIds = new Map<string, string[]>();
  const dependencies = new Map<string, Set<string>>();
  function ancestors(id: string, path: string[] = []): Set<string> {
    requireModel(!path.includes(id), 'cycle', [...path, id].join(' → '));
    const cached = dependencies.get(id);
    if (cached) return cached;
    const row = templates.get(id);
    requireModel(!!row, 'operation_ref', id);
    const result = new Set<string>();
    for (const predecessor of [...row.predecessors, ...(row.phase ? [row.phase.operationId] : [])]) {
      result.add(predecessor);
      for (const ancestor of ancestors(predecessor, [...path, id])) result.add(ancestor);
    }
    dependencies.set(id, result);
    return result;
  }
  const expandedCount = process.operations.reduce((sum, row) => sum + (row.bake?.loads.length ?? 1), 0);
  requireModel(expandedCount <= schedulerBounds.operations, 'operation_bound', `Expanded operations: ${expandedCount}`);
  const validateLabor = (slots: z.infer<typeof labor>[], duration: number | null, label: string) => {
    if (duration !== null) requireModel(slots.every(slot => slot.offset + slot.duration <= duration), 'labor_segment', label);
  };
  const starts = new Map<string, Interval>();
  for (const row of process.operations) {
    requireModel(items.some(item => item.id === row.itemId), 'item_ref', row.id);
    unique(row.predecessors, key => key, row.id);
    ancestors(row.id);
    if (row.phase) {
      const parent = templates.get(row.phase.operationId);
      requireModel(parent?.kind === 'passive' && !parent.bake && parent.itemId === row.itemId, 'passive_phase', row.id);
    }
    const start: Interval = [localMinute(row.start[0]), localMinute(row.start[1])];
    requireModel(start[0] >= 0 && start[0] <= start[1] && start[1] <= horizonMinutes, 'start_domain', row.id);
    starts.set(row.id, start);
    validateLabor(row.labor, row.duration, row.id);
    if (row.bake || row.cold) requireModel(row.duration !== 0, 'resource_duration', row.id);
    if (row.duration === null) qualify('duration', { operationId: row.id });
    if (row.waitWindow.kind !== 'not_applicable') requireModel(row.predecessors.length > 0, 'wait_reference', row.id);
    if (row.waitWindow.kind === 'max' && row.waitWindow.predecessorId) requireModel(row.predecessors.includes(row.waitWindow.predecessorId), 'wait_reference', row.id);
    if (row.waitWindow.kind === 'missing') qualify('wait_window', { operationId: row.id }, process.source, 'limited_coverage');
    expandedIds.set(row.id, row.bake ? row.bake.loads.map((_, index) => `${row.id}/${index + 1}`) : [row.id]);
  }
  const bakes = process.operations.flatMap(row => (row.bake?.loads ?? []).map(() => ({ id: row.id, temperature: row.bake!.temperatureC })));
  const requiredDirections = new Map<string, { fromC: number; toC: number }>();
  for (const [i, from] of bakes.entries()) for (const [j, to] of bakes.entries()) {
    if (i === j || ancestors(from.id).has(to.id)) continue;
    // A mandatory intervening load rules out adjacency (not merely a branch that happened to fail).
    if (bakes.some(between => ancestors(to.id).has(between.id) && ancestors(between.id).has(from.id))) continue;
    requiredDirections.set(direction(from.temperature, to.temperature), { fromC: from.temperature, toC: to.temperature });
  }
  for (const row of process.transitions) validateLabor(row.labor, row.duration, direction(row.fromC, row.toC));
  const transitions = process.transitions.filter(row => requiredDirections.has(direction(row.fromC, row.toC)));
  for (const [key, pair] of requiredDirections) {
    if (!transitions.some(row => direction(row.fromC, row.toC) === key)) qualify('oven_transition', { resourceId: process.oven.id, ...pair });
  }
  // Reserve at most one possible setup slot per consecutive oven pair, never one per matrix row.
  const setupSlots = transitions.some(row => row.duration > 0) || transitions.length < requiredDirections.size ? bakes.length - 1 : 0;
  const expandedOperationBound = expandedCount + setupSlots;
  requireModel(expandedOperationBound <= schedulerBounds.operations, 'operation_bound', `Expanded operations and setup slots: ${expandedOperationBound}`);

  const milestones = items.map(item => {
    const rows = process.operations.filter(row => row.itemId === item.id && row.bake);
    const total = rows.flatMap(row => row.bake!.loads).reduce((sum, pieces) => sum + BigInt(pieces), 0n);
    requireModel(total === BigInt(item.quantity), 'partition', item.id);
    const declaration = process.milestones.find(row => row.itemId === item.id);
    requireModel(!!declaration, 'milestone', item.id);
    const terminal = templates.get(declaration.operationId), ids = expandedIds.get(declaration.operationId);
    requireModel(terminal?.itemId === item.id && ids?.length === 1 && rows.every(row => row.id === terminal.id || ancestors(terminal.id).has(row.id)), 'milestone', item.id);
    const due = minute(item.deadline.instant);
    requireModel(localMinute(item.deadline, item.deadline.zone) === due, 'deadline_contact', item.id);
    return { ...item, deadline: { ...item.deadline, minute: due, kind: declaration.deadlineKind, operationId: ids[0] } };
  });
  requireModel(process.milestones.length === items.length, 'milestone', 'Foreign milestone item.');

  const laborSkills = [...new Set([...process.operations, ...transitions].flatMap(row => row.labor.map(slot => slot.skill)))];
  const workers = compileWorkers(fixture, workforce, laborSkills, { minute, localIntervals, range, horizonMinutes }, qualify);
  const oven = process.oven, cold = process.cold;
  const ovenCapacity = oven.capacity === null ? null : Number(oven.capacity.value);
  if (ovenCapacity !== null) requireModel(oven.capacity?.unit === 'piece' && Number.isSafeInteger(ovenCapacity) && ovenCapacity > 0, 'capacity_unit', oven.id);
  if (ovenCapacity === null) qualify('capacity', { resourceId: oven.id });
  if (cold.capacity === null) qualify('capacity', { resourceId: cold.id });
  if (oven.availability === null) qualify('resource_availability', { resourceId: oven.id });
  if (cold.availability === null) qualify('resource_availability', { resourceId: cold.id });
  const ovenIntervals = oven.availability && localIntervals(oven.availability), coldIntervals = cold.availability && localIntervals(cold.availability);
  if (missing.some(entry => entry.effect === 'blocks_model') || ovenCapacity === null || cold.capacity === null || !ovenIntervals || !coldIntervals) {
    return freeze({ kind: 'not_evaluated', ...context, missing });
  }

  const operations = process.operations.flatMap<SchedulerOperation>(row => expandedIds.get(row.id)!.map((id, index) => ({
    id, templateId: row.id, itemId: row.itemId, kind: row.kind, duration: row.duration!, start: starts.get(row.id)!,
    predecessors: row.predecessors.flatMap(predecessor => expandedIds.get(predecessor)!), phase: row.phase,
    waitWindow: row.waitWindow.kind === 'max' ? {
      maxMinutes: row.waitWindow.minutes,
      predecessorIds: row.waitWindow.predecessorId ? expandedIds.get(row.waitWindow.predecessorId)! : row.predecessors.flatMap(predecessor => expandedIds.get(predecessor)!),
    } : undefined,
    labor: row.labor, cold: row.cold,
    oven: row.bake ? { temperatureC: row.bake.temperatureC, pieces: row.bake.loads[index], unit: 'piece' } : undefined,
    source: process.source,
  })));
  return freeze({ kind: 'ready', missing, model: { ...context, modelVersion: 1, objectiveVersion: 1, bounds: schedulerBounds,
    workers, items: milestones, operations, expandedOperationBound, transitions: transitions.map(row => ({ ...row, source: process.source })),
    oven: { id: oven.id, unit: 'piece', availability: ovenIntervals, capacity: ovenCapacity },
    cold: { id: cold.id, unit: 'slot', availability: coldIntervals, capacity: cold.capacity.value },
  } });
}

function compileWorkers(fixture: z.infer<typeof fixtureSchema>, workforce: z.infer<typeof workforceRevision>, skills: string[],
  time: { minute: (instant: string) => number; localIntervals: (rows: z.infer<typeof localRange>[], zone?: string) => Interval[];
    range: (start: number, end: number) => Interval; horizonMinutes: number },
  qualify: (rule: string, scope: Scope, source: Source) => void) {
  const { workers, zone } = workforce.body.input;
  const { shifts } = workforce.body;
  const { laborPolicy } = fixture;
  const workforceSource = { id: `${workforce.scheduleKey}/${workforce.id}`, version: workforce.version };
  unique(workers, worker => worker.id, 'WRK workers');
  unique(shifts, shift => shift.id, 'WRK shifts');
  unique(shifts.flatMap(shift => shift.breaks), pause => pause.id, 'WRK breaks');
  unique(laborPolicy.workers, policy => policy.workerId, 'labor policy');
  requireModel([...shifts, ...laborPolicy.workers].every(row => workers.some(worker => worker.id === row.workerId)), 'worker_ref', 'Foreign worker in shift or policy.');
  return workers.map(worker => {
    const workerId = worker.id, policy = laborPolicy.workers.find(row => row.workerId === workerId);
    unique(worker.skills, skill => skill.id, workerId);
    requireModel(worker.availability.known || worker.availability.intervals.length === 0, 'worker_availability', workerId);
    const availability = time.localIntervals(worker.availability.intervals, zone);
    const gross: Interval[] = [], breaks: Interval[] = [];
    for (const shift of shifts.filter(shift => shift.workerId === workerId)) {
      const [start, end] = time.range(time.minute(shift.startAt), time.minute(shift.endAt));
      gross.push([start, end]);
      for (const pause of shift.breaks) {
        const [from, to] = time.range(time.minute(pause.startAt), time.minute(pause.endAt));
        requireModel(start <= from && to <= end, 'break_interval', pause.id);
        breaks.push([from, to]);
      }
    }
    const rest = policy?.rest ? time.localIntervals(policy.rest) : null;
    const extra = policy?.extra ? time.localIntervals(policy.extra) : null;
    if (skills.length) {
      if (!worker.availability.known) qualify('worker_availability', { workerId }, workforceSource);
      if (rest === null) qualify('rest', { workerId }, laborPolicy.source);
      if (extra === null) qualify('extra_eligibility', { workerId }, laborPolicy.source);
      for (const skill of skills) {
        const state = worker.skills.find(row => row.id === skill)?.state;
        if (!state || state === 'unknown') qualify('skill', { workerId, skill }, workforceSource);
      }
    }
    const excluded = [...breaks, ...(rest ?? [])];
    return { id: workerId, skills: worker.skills, regular: subtract(intersect(gross, availability), excluded),
      extra: subtract(intersect(extra ?? [], availability), [...excluded, ...gross]),
    };
  });
}
