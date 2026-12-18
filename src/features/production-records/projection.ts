import { grams, percent, ratio, roundGrams } from '../recipes/precision';
import { afterRetarder, isBulkFermentation } from './guided-stages';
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

export function isTerminal(event: StoredEvent | undefined) {
  return event?.type === 'batch_finished' || event?.type === 'batch_discarded' || event?.type === 'guided_batch_completed';
}

function guidedCounts(history: readonly StoredEvent[]) {
  let pieces: number | null = null;
  let losses = 0;
  for (const event of history) {
    if (event.type === 'loaf_count_recorded') pieces = event.payload.pieces;
    if (event.type === 'loaves_written_off') losses += event.payload.pieces;
  }
  return { pieces, losses, remaining: pieces === null ? null : pieces - losses };
}

/** Apply only to a caller-local map; replay never edits the envelopes or a prior card. */
export function applyBatchGroup(runs: Map<string, ActivityRun>, history: readonly StoredEvent[], { kind, events }: CommittedGroup) {
  if (isTerminal(history.at(-1))) throw new ActivityConflict('Partia jest już zamknięta.');
  const previous = history.at(-1);
  const first = history[0] ?? events[0];
  const stages = first.type === 'batch_created' ? first.payload.guidedStages : undefined;
  if (stages) {
    const index = runs.size - 1;
    const paused = previous?.type === 'batch_retarded';
    const current = [...runs.values()].at(-1);
    const postCold = index >= stages.length;
    if (paused && kind !== 'resume_guided_batch' && kind !== 'discard_batch') throw new ActivityConflict('Najpierw wznów partię z retardera.');
    if (kind === 'start_guided_batch' || kind === 'advance_guided') {
      const step = stages[index + 1] ?? (index === stages.length ? afterRetarder[1] : undefined);
      const next = events[1];
      if (!step || next.type !== 'activity_started' || next.payload.kind !== 'phase'
        || next.payload.name !== step.name || next.payload.classification !== step.classification) {
        throw new ActivityConflict('Niewłaściwy etap partii.');
      }
      if (kind === 'advance_guided' && history.some(event => Date.parse(event.occurredAt) > Date.parse(next.occurredAt))) {
        throw new ActivityConflict('Przejście poprzedza zapisane zdarzenie partii.');
      }
    } else if (kind === 'retard_batch') {
      if (index !== stages.length - 1 || current?.endedAt !== null) throw new ActivityConflict('Najpierw zakończ poprzednie etapy.');
    } else if (kind === 'resume_guided_batch') {
      const event = events[0];
      if (!paused || index !== stages.length - 1 || Date.parse(event.occurredAt) < Date.parse(previous.occurredAt)
        || event.type !== 'activity_started' || event.payload.kind !== 'phase' || event.payload.name !== afterRetarder[0].name
        || event.payload.classification !== afterRetarder[0].classification) throw new ActivityConflict('Możesz wznowić tylko partię z retardera.');
      if (first.type !== 'batch_created' || event.payload.bakingProfile?.id !== first.payload.bakingProfileId) {
        throw new ActivityConflict('Niewłaściwy profil wypieku.');
      }
    } else if (kind === 'record_baking_note') {
      const event = events[0];
      if (event.type !== 'baking_note_recorded' || index !== stages.length || !current || current.endedAt !== null
        || event.activityRunId !== current.activityRunId || Date.parse(event.occurredAt) < Date.parse(current.startedAt)) {
        throw new ActivityConflict('Notatkę można zapisać tylko w trakcie bieżącego pieczenia.');
      }
    } else if (kind === 'complete_guided_batch') {
      if (index !== stages.length + 1 || current?.endedAt !== null) throw new ActivityConflict('Najpierw zakończ schładzanie.');
    } else if (kind === 'write_off_loaves') {
      const event = events[0];
      const counts = guidedCounts(history);
      if (event.type !== 'loaves_written_off' || !postCold || !current || current.endedAt !== null
        || event.activityRunId !== current.activityRunId || Date.parse(event.occurredAt) < Date.parse(current.startedAt)) {
        throw new ActivityConflict('Bochenki można spisać podczas pieczenia lub schładzania.');
      }
      if (!Number.isSafeInteger(counts.losses + event.payload.pieces) || (counts.remaining !== null && event.payload.pieces > counts.remaining)) {
        throw new ActivityConflict('Zbyt wiele bochenków do spisania.');
      }
    } else if (kind === 'record_dough_fold') {
      const event = events[0];
      if (event.type !== 'dough_fold_recorded' || !current || current.endedAt !== null || !isBulkFermentation(current.name)
        || event.activityRunId !== current.activityRunId || Date.parse(event.occurredAt) < Date.parse(current.startedAt)) {
        throw new ActivityConflict('Składanie można zapisać tylko w trakcie bieżącej fermentacji w masie.');
      }
    } else if (kind === 'record_loaf_count') {
      if (postCold || !stages.slice(0, index + 1).some(stage => stage.countHere)) throw new ActivityConflict('Liczbę bochenków podaj od dzielenia do schowania partii.');
    } else if (kind !== 'change_worker_count' && kind !== 'record_measurement' && kind !== 'discard_batch') {
      throw new ActivityConflict('Użyj akcji bieżącego etapu.');
    }
  } else if (kind === 'start_guided_batch' || kind === 'advance_guided' || kind === 'record_loaf_count' || kind === 'retard_batch'
    || kind === 'resume_guided_batch' || kind === 'complete_guided_batch' || kind === 'write_off_loaves' || kind === 'record_dough_fold'
    || kind === 'record_baking_note') {
    throw new ActivityConflict('Partia nie ma ustalonych etapów.');
  }
  for (const event of events) {
    if (event.type === 'batch_created' || event.type === 'loaf_count_recorded' || event.type === 'loaves_written_off'
      || event.type === 'dough_fold_recorded' || event.type === 'baking_note_recorded') continue;
    if (event.type === 'batch_finished' || event.type === 'batch_discarded' || event.type === 'guided_batch_completed' || event.type === 'batch_retarded') {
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
      const { name, kind: runKind, classification, workerCount, bakingProfile } = event.payload;
      if (bakingProfile && kind !== 'resume_guided_batch') throw new ActivityConflict('Profil można utrwalić tylko w chwili rozpoczęcia wypieku.');
      if (kind === 'transition_phase' && runKind !== 'phase') throw new ActivityConflict('Przejście wymaga etapu.');
      runs.set(activityRunId, { activityRunId, kind: runKind, name, classification,
        ...(bakingProfile ? { bakingProfile } : {}), startedAt: occurredAt, endedAt: null,
        segments: [{ startedAt: occurredAt, endedAt: null, workerCount }] });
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
    const result = terminal.payload;
    usablePieces = result.usable;
    if ('beforeBake' in result) remainingLossUnknown = result.beforeBake !== result.afterBake || result.afterBake !== result.usable;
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
    const closedLaborMs = batch.plan.guidedStages && run.classification === 'passive' ? 0 : run.segments.reduce((sum, item) => item.endedAt === null ? sum
      : sum + (Date.parse(item.endedAt) - Date.parse(item.startedAt)) * item.workerCount, 0);
    elapsedMinutesByClassification[run.classification] += elapsedMinutes;
    closedPersonMinutes += closedLaborMs / 60000;
    return { ...run, status: run.endedAt === null ? 'active' as const : 'completed' as const,
      elapsedMinutes, closedPersonMinutes: closedLaborMs / 60000 };
  });
  const terminal = batch.history.at(-1);
  const status: 'retarded' | 'finished' | 'discarded' | 'unstarted' | 'active' | 'idle' =
    terminal?.type === 'batch_retarded' ? 'retarded' : terminal?.type === 'batch_finished' || terminal?.type === 'guided_batch_completed' ? 'finished' : terminal?.type === 'batch_discarded' ? 'discarded'
    : activities.length === 0 ? 'unstarted' : activities.some(run => run.status === 'active') ? 'active' : 'idle';
  const stages = batch.plan.guidedStages;
  const counts = stages ? guidedCounts(batch.history) : null;
  const outcome = renderOutcome(batch.history);
  if (terminal?.type === 'guided_batch_completed') outcome.usablePieces = counts?.remaining ?? null;
  const pieceBalance = outcome.usablePieces === null ? null : {
    difference: outcome.usablePieces - batch.plan.plannedPieces,
    yieldPercent: percent(ratio(BigInt(outcome.usablePieces)), ratio(BigInt(batch.plan.plannedPieces))),
  };
  const guided = stages && counts ? { index: activities.length - 1, canCount: activities.length <= stages.length
    && stages.slice(0, activities.length).some(stage => stage.countHere), ...counts } : null;
  return { ...batch, status, outcome, pieceBalance, guided, activities, elapsedMinutesByClassification,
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
      const runs: BatchState['runs'] = new Map();
      try { applyBatchGroup(runs, [], group); }
      catch (error) { throw new RecorderSourceError('Niespójne utworzenie partii.', { cause: error }); }
      batches.set(batchId, { siteId, batchId, revision: batchRevision, plan: first.payload, history: [...group.events], runs });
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
