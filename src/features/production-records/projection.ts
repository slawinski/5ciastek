import { grams, percent, ratio, roundGrams } from '../recipes/precision';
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

function isTerminal(event: StoredEvent | undefined): event is Extract<StoredEvent, { type: 'batch_finished' | 'batch_discarded' }> {
  return event?.type === 'batch_finished' || event?.type === 'batch_discarded';
}

/** Apply only to a caller-local map; replay never edits the envelopes or a prior card. */
export function applyBatchGroup(runs: Map<string, ActivityRun>, history: readonly StoredEvent[], { kind, events }: CommittedGroup) {
  if (isTerminal(history.at(-1))) throw new ActivityConflict('Partia jest już zamknięta.');
  for (const event of events) {
    if (event.type === 'batch_created') continue;
    if (isTerminal(event)) {
      const end = Date.parse(event.occurredAt);
      if (history.some(fact => Date.parse(fact.occurredAt) > end)) {
        throw new ActivityConflict('Zamknięcie poprzedza zapisane zdarzenie partii.');
      }
      for (const [id, run] of runs) {
        if (run.endedAt !== null) continue;
        const segments = [...run.segments.slice(0, -1), { ...run.segments[run.segments.length - 1], endedAt: event.occurredAt }];
        runs.set(id, { ...run, segments, endedAt: event.occurredAt });
      }
      continue;
    }
    if (event.type === 'measurement_recorded') {
      const { activityRunId } = event.payload;
      if (activityRunId !== undefined && !runs.has(activityRunId)) throw new ActivityConflict('Nieznana aktywność pomiaru.');
      continue;
    }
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

function renderOutcome(history: readonly StoredEvent[]) {
  const terminal = history.at(-1);
  let measuredLoss = 0n;
  const inputs: bigint[] = [];
  for (const event of history) {
    if (event.type !== 'measurement_recorded') continue;
    if (event.payload.kind === 'input_mass') inputs.push(grams(event.payload.value));
    if (event.payload.kind === 'dough_loss') measuredLoss += grams(event.payload.value);
  }
  let remainingLossUnknown = true;
  let usablePieces: number | null = null;
  if (terminal?.type === 'batch_finished') {
    const { beforeBake, afterBake, usable } = terminal.payload;
    usablePieces = usable;
    remainingLossUnknown = beforeBake !== afterBake || afterBake !== usable;
  } else if (terminal?.type === 'batch_discarded' && terminal.payload.quantity?.unit === 'g') {
    measuredLoss += grams(terminal.payload.quantity.value);
    remainingLossUnknown = false;
  }
  const lossIncomplete = remainingLossUnknown || measuredLoss === 0n;
  // Neither the recipe plan nor multiple unqualified readings establish one measured input mass.
  const lossPercent = !lossIncomplete && inputs.length === 1 && measuredLoss <= inputs[0]
    ? percent(ratio(measuredLoss), ratio(inputs[0])) : null;
  return { usablePieces, measuredLossGrams: measuredLoss === 0n ? null : roundGrams(ratio(measuredLoss)), lossPercent, lossIncomplete };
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
  const terminal = batch.history.at(-1);
  const status = terminal?.type === 'batch_finished' ? 'finished' : terminal?.type === 'batch_discarded' ? 'discarded'
    : activities.length === 0 ? 'unstarted' : activities.some(run => run.status === 'active') ? 'active' : 'idle';
  return { ...batch, status, outcome: renderOutcome(batch.history), activities, elapsedMinutesByClassification,
    labor: { basis: 'declared' as const, allocation: 'unreconciled' as const, closedPersonMinutes },
    observation: { actualYield: null, equipment: null, transfers: null, conditions: null } };
}

export type BatchCard = ReturnType<typeof renderBatch>;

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
      try { applyBatchGroup(batch.runs, batch.history, group); }
      catch (error) {
        if (!(error instanceof ActivityConflict)) throw error;
        throw new RecorderSourceError('Niespójna historia partii.', { cause: error });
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
