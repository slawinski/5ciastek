import { RECORDER_VERSION, committedGroupSchema, instantSchema, type CommittedGroup, type FrozenPlan, type StoredEvent } from './schema';

export class RecorderSourceError extends Error {}
export class ActivityConflict extends Error {}

export type RecorderScope = { siteId: string; batchId?: string };
type LaborSegment = { startedAt: string; endedAt: string | null; workerCount: number };
type ActivityRun = Omit<Extract<StoredEvent, { type: 'activity_started' }>['payload'], 'workerCount'> & {
  activityRunId: string; startedAt: string; endedAt: string | null; segments: LaborSegment[];
};
type BatchState = {
  siteId: string; batchId: string; revision: number; plan: FrozenPlan; history: StoredEvent[]; runs: Map<string, ActivityRun>;
};

/** Apply only to a caller-local map; replay never edits the envelopes or a prior card. */
export function applyActivityGroup(runs: Map<string, ActivityRun>, { kind, events }: CommittedGroup) {
  for (const event of events) {
    if (event.type === 'batch_created') continue;
    const { activityRunId, occurredAt } = event;
    const run = runs.get(activityRunId);
    if (event.type === 'activity_started') {
      if (run) throw new ActivityConflict('Aktywność już została rozpoczęta.');
      const { name, kind: runKind, classification, workerCount } = event.payload;
      if (kind === 'transition_phase' && runKind !== 'phase') throw new ActivityConflict('Przejście wymaga etapu.');
      runs.set(activityRunId, { activityRunId, kind: runKind, name, classification,
        startedAt: occurredAt, endedAt: null, segments: [{ startedAt: occurredAt, endedAt: null, workerCount }] });
      continue;
    }
    if (!run || run.endedAt !== null) throw new ActivityConflict('Aktywność nie trwa.');
    if (kind === 'transition_phase' && run.kind !== 'phase') throw new ActivityConflict('Przejście wymaga etapu.');
    const current = run.segments[run.segments.length - 1];
    if (Date.parse(occurredAt) < Date.parse(current.startedAt)) throw new ActivityConflict('Czas poprzedza ostatnią granicę aktywności.');
    const segments = [...run.segments.slice(0, -1), { ...current, endedAt: occurredAt }];
    if (event.type === 'worker_count_changed') {
      segments.push({ startedAt: occurredAt, endedAt: null, workerCount: event.payload.workerCount });
    }
    runs.set(activityRunId, { ...run, segments, endedAt: event.type === 'activity_completed' ? occurredAt : null });
  }
}

function renderBatch({ runs, ...batch }: BatchState, asOfMs: number) {
  const elapsedMinutesByClassification = { active: 0, passive: 0, support: 0 };
  let closedPersonMinutes = 0;
  const activities = [...runs.values()].map(run => {
    const segment = run.segments[run.segments.length - 1];
    const end = run.endedAt === null ? Math.max(asOfMs, Date.parse(segment.startedAt)) : Date.parse(run.endedAt);
    const elapsedMinutes = (end - Date.parse(run.startedAt)) / 60000;
    const closedLaborMs = run.segments.reduce((sum, item) => item.endedAt === null ? sum
      : sum + (Date.parse(item.endedAt) - Date.parse(item.startedAt)) * item.workerCount, 0);
    elapsedMinutesByClassification[run.classification] += elapsedMinutes;
    closedPersonMinutes += closedLaborMs / 60000;
    return { ...run, status: run.endedAt === null ? 'active' as const : 'completed' as const,
      elapsedMinutes, closedPersonMinutes: closedLaborMs / 60000 };
  });
  const status = activities.length === 0 ? 'unstarted' : activities.some(run => run.status === 'active') ? 'active' : 'idle';
  return { ...batch, status, activities, elapsedMinutesByClassification,
    labor: { basis: 'declared' as const, allocation: 'unreconciled' as const, closedPersonMinutes },
    observation: { actualYield: null, equipment: null, transfers: null, conditions: null } };
}

export type BatchCard = ReturnType<typeof renderBatch>;
export type RecorderProjection = ReturnType<typeof projectRecorder>;

/** Complete groups, in ascending site sequence. Batch scope permits gaps from other batches. */
export function projectRecorder(scope: RecorderScope, rawGroups: readonly unknown[], asOf: string) {
  const batches = new Map<string, BatchState>();
  const commands = new Set<string>();
  const eventIds = new Set<string>();
  let lastSequence = 0;
  if (!instantSchema.safeParse(asOf).success) throw new RecorderSourceError('Niepoprawny czas odczytu.');

  for (const raw of rawGroups) {
    const parsed = committedGroupSchema.safeParse(raw);
    if (!parsed.success) throw new RecorderSourceError('Niepoprawny schemat zapisu.', { cause: parsed.error });
    const group = parsed.data;
    const { batchId, siteId, commandId, firstSequence, batchRevision } = group;
    if (siteId !== scope.siteId || (scope.batchId !== undefined && scope.batchId !== batchId)
      || firstSequence <= lastSequence || (scope.batchId === undefined && firstSequence !== lastSequence + 1)
      || commands.has(commandId)) {
      throw new RecorderSourceError('Niespójna grupa polecenia.');
    }
    for (const event of group.events) {
      if (eventIds.has(event.eventId)) throw new RecorderSourceError('Powtórzone zdarzenie.');
      eventIds.add(event.eventId);
    }
    const batch = batches.get(batchId);
    const [first] = group.events;
    if (first.type === 'batch_created') {
      if (batch || batchRevision !== 1) throw new RecorderSourceError('Niespójne utworzenie partii.');
      batches.set(batchId, { siteId, batchId, revision: batchRevision, plan: first.payload, history: [first], runs: new Map() });
    } else {
      if (!batch || batchRevision !== batch.revision + 1) throw new RecorderSourceError('Niespójna wersja partii.');
      try { applyActivityGroup(batch.runs, group); }
      catch (error) {
        if (!(error instanceof ActivityConflict)) throw error;
        throw new RecorderSourceError('Niespójna historia aktywności.', { cause: error });
      }
      batch.revision = batchRevision;
      batch.history.push(...group.events);
    }
    commands.add(commandId);
    lastSequence = group.lastSequence;
  }
  const asOfMs = Date.parse(asOf);
  return { schemaVersion: RECORDER_VERSION, lastSequence, batches: [...batches.values()].map(batch => renderBatch(batch, asOfMs)) };
}
