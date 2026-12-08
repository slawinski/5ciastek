import { scaleRecipe } from '../recipes/scaling';
import type { Snapshot } from '../recipes/schema';
import { ActivityConflict, RecorderSourceError, applyBatchGroup, type BatchCard } from './projection';
import { RECORDER_VERSION, committedGroupSchema, recorderCommandSchema, recorderEventCount,
  type CommittedGroup, type RecorderCommand, type StoredEvent } from './schema';

export type RecorderCommandContext = {
  siteId: string;
  actorId: string;
  commandId: string;
  firstSequence: number;
  recordedAt: string;
  eventIds: readonly string[];
  batch: BatchCard | null;
  publication?: { id: string; versionKey: string; snapshot: Snapshot };
};

type PreparedCommand = { status: 'prepared'; group: CommittedGroup }
  | { status: 'invalid'; reason: string }
  | { status: 'conflict'; reason: string };

type StartRun = Extract<RecorderCommand, { kind: 'start_activity' }>['payload'];
function normalizedStart({ activityRunId, kind, name, classification, workerCount }: StartRun) {
  return { activityRunId, kind, name, classification, workerCount: workerCount ?? (classification === 'active' ? 1 : 0) };
}

/** Use only on validated commands. Versioned comparison input, independent of server metadata and receipt scope. */
export function canonicalRecorderIntent(command: RecorderCommand): string {
  const { kind, batchId, occurredAt, expectedRevision } = command;
  let payload;
  switch (command.kind) {
    case 'create_batch': payload = { publicationId: command.payload.publicationId, plannedPieces: command.payload.plannedPieces }; break;
    case 'start_activity': payload = normalizedStart(command.payload); break;
    case 'stop_activity': payload = { activityRunId: command.payload.activityRunId }; break;
    case 'transition_phase': {
      const { activityRunId, next } = command.payload;
      payload = { activityRunId, next: normalizedStart({ ...next, kind: 'phase' }) };
      break;
    }
    case 'change_worker_count': payload = { activityRunId: command.payload.activityRunId, workerCount: command.payload.workerCount }; break;
    case 'record_measurement': {
      const { kind, value, reason, location, activityRunId } = command.payload;
      payload = { kind, value, reason, location, activityRunId };
      break;
    }
    case 'finish_batch': {
      const { beforeBake, afterBake, usable } = command.payload;
      payload = { beforeBake, afterBake, usable };
      break;
    }
    case 'discard_batch': {
      const { reason, quantity } = command.payload;
      payload = { reason, quantity: quantity && { unit: quantity.unit, value: quantity.value } };
      break;
    }
  }
  return JSON.stringify({ schemaVersion: RECORDER_VERSION, kind, batchId, occurredAt, expectedRevision, payload });
}

/** A candidate only: the caller owns authorization, retry lookup, transaction and commit. */
export function prepareRecorderCommand(input: unknown, context: RecorderCommandContext): PreparedCommand {
  const parsed = recorderCommandSchema.safeParse(input);
  if (!parsed.success) return { status: 'invalid', reason: 'Niepoprawne polecenie.' };
  const command = parsed.data;
  const { publication, firstSequence, commandId, siteId, actorId, recordedAt, eventIds, batch } = context;
  const { batchId, kind, occurredAt, expectedRevision } = command;
  if (batch && (batch.batchId !== batchId || batch.siteId !== siteId)) throw new RecorderSourceError('Niewłaściwa historia partii.');
  if (expectedRevision !== (batch?.revision ?? 0) || (kind === 'create_batch' ? batch !== null : batch === null)) {
    return { status: 'conflict', reason: 'Brak wymaganej wersji partii.' };
  }

  const size = recorderEventCount(kind);
  if (eventIds.length !== size || new Set(eventIds).size !== size) throw new RecorderSourceError('Niewłaściwe identyfikatory zdarzeń.');
  const envelope = (index: number): Omit<StoredEvent, 'type' | 'payload'> => ({ schemaVersion: RECORDER_VERSION,
    eventId: eventIds[index], commandId, siteId, batchId, actorId, source: 'manual', sequence: firstSequence + index, occurredAt, recordedAt });
  const started = (index: number, run: StartRun): StoredEvent => {
    const { activityRunId, ...payload } = normalizedStart(run);
    return { ...envelope(index), type: 'activity_started', activityRunId, payload };
  };
  const completed = (activityRunId: string): StoredEvent => ({ ...envelope(0), type: 'activity_completed', activityRunId, payload: {} });

  let events: StoredEvent[];
  switch (command.kind) {
    case 'create_batch': {
      if (!publication || publication.id !== command.payload.publicationId) throw new RecorderSourceError('Brak dokładnej, uprawnionej publikacji.');
      const { plannedPieces } = command.payload;
      const scaled = scaleRecipe(publication.snapshot, plannedPieces);
      events = [{ ...envelope(0), type: 'batch_created', payload: {
        publication: { id: publication.id, versionKey: publication.versionKey, label: publication.snapshot.name },
        plannedPieces, plannedGrams: scaled.totalGrams,
      } }];
      break;
    }
    case 'start_activity': events = [started(0, command.payload)]; break;
    case 'stop_activity': events = [completed(command.payload.activityRunId)]; break;
    case 'transition_phase': events = [completed(command.payload.activityRunId), started(1, { ...command.payload.next, kind: 'phase' })]; break;
    case 'change_worker_count': events = [{ ...envelope(0), type: 'worker_count_changed',
      activityRunId: command.payload.activityRunId, payload: { workerCount: command.payload.workerCount } }]; break;
    case 'record_measurement': events = [{ ...envelope(0), type: 'measurement_recorded', payload: command.payload }]; break;
    case 'finish_batch': events = [{ ...envelope(0), type: 'batch_finished', payload: command.payload }]; break;
    case 'discard_batch': events = [{ ...envelope(0), type: 'batch_discarded', payload: command.payload }]; break;
  }
  const parsedGroup = committedGroupSchema.safeParse({ schemaVersion: RECORDER_VERSION, kind, siteId, batchId, commandId,
    batchRevision: expectedRevision + 1, firstSequence, lastSequence: firstSequence + size - 1, events });
  if (!parsedGroup.success) throw new RecorderSourceError('Niepoprawne metadane zapisu.', { cause: parsedGroup.error });
  try { applyBatchGroup(new Map(batch?.activities.map(run => [run.activityRunId, run])), batch?.history ?? [], parsedGroup.data); }
  catch (error) {
    if (!(error instanceof ActivityConflict)) throw error;
    return { status: 'conflict', reason: error.message };
  }
  return { status: 'prepared', group: parsedGroup.data };
}
