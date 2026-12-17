import { scaleRecipe } from '../recipes/scaling';
import { calculatePortionPlan, type PortionPlan } from '../recipes/portion-plan';
import type { Snapshot } from '../recipes/schema';
import type { BakingProfile } from '../recipes/baking-profile';
import { afterRetarder, guidedStagesFor } from './guided-stages';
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
  bakingProfile?: BakingProfile;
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
    case 'create_batch': case 'start_guided_batch': {
      const { publicationId, plannedPieces, portions } = command.payload;
      payload = { publicationId, plannedPieces, ...(portions && {
        portions: portions.map(({ formatId, pieces, division }) => ({ formatId, pieces, division })),
      }) };
      break;
    }
    case 'advance_guided': case 'retard_batch': case 'complete_guided_batch': payload = {}; break;
    case 'resume_guided_batch': payload = { profileRevision: command.payload.profileRevision }; break;
    case 'record_baking_note': payload = { activityRunId: command.payload.activityRunId, note: command.payload.note }; break;
    case 'record_loaf_count': case 'write_off_loaves': payload = { pieces: command.payload.pieces }; break;
    case 'start_activity': payload = normalizedStart(command.payload); break;
    case 'stop_activity': case 'record_dough_fold': payload = { activityRunId: command.payload.activityRunId }; break;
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
      const { usable } = command.payload;
      payload = 'beforeBake' in command.payload
        ? { beforeBake: command.payload.beforeBake, afterBake: command.payload.afterBake, usable }
        : { usable };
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
  const { publication, bakingProfile, firstSequence, commandId, siteId, actorId, recordedAt, eventIds, batch } = context;
  const { batchId, kind, occurredAt, expectedRevision } = command;
  if (batch && (batch.batchId !== batchId || batch.siteId !== siteId)) throw new RecorderSourceError('Niewłaściwa historia partii.');
  if (expectedRevision !== (batch?.revision ?? 0) || (kind === 'create_batch' || kind === 'start_guided_batch' ? batch !== null : batch === null)) {
    return { status: 'conflict', reason: 'Brak wymaganej wersji partii.' };
  }

  const size = recorderEventCount(kind);
  if (eventIds.length !== size || new Set(eventIds).size !== size) throw new RecorderSourceError('Niewłaściwe identyfikatory zdarzeń.');
  const envelope = (index: number): Omit<StoredEvent, 'type' | 'payload'> => ({ schemaVersion: RECORDER_VERSION,
    eventId: eventIds[index], commandId, siteId, batchId, actorId, source: 'manual', sequence: firstSequence + index, occurredAt, recordedAt });
  const started = (index: number, run: StartRun): Extract<StoredEvent, { type: 'activity_started' }> => {
    const { activityRunId, ...payload } = normalizedStart(run);
    return { ...envelope(index), type: 'activity_started', activityRunId, payload };
  };
  const completed = (activityRunId: string): StoredEvent => ({ ...envelope(0), type: 'activity_completed', activityRunId, payload: {} });

  let events: StoredEvent[];
  switch (command.kind) {
    case 'create_batch': case 'start_guided_batch': {
      if (!publication || publication.id !== command.payload.publicationId) throw new RecorderSourceError('Brak dokładnej, uprawnionej publikacji.');
      const { plannedPieces, portions } = command.payload;
      if (publication.snapshot.formats?.length && !portions) {
        return { status: 'invalid', reason: 'Wybierz formaty i ilości dla tej publikacji.' };
      }
      let portionPlan: PortionPlan | undefined;
      if (portions) {
        try { portionPlan = calculatePortionPlan(publication.snapshot, portions); }
        catch { return { status: 'invalid', reason: 'Niepoprawny plan podziału dla tej publikacji.' }; }
      }
      const plannedGrams = portionPlan?.totalGrams ?? scaleRecipe(publication.snapshot, plannedPieces).totalGrams;
      const guidedStages = kind === 'start_guided_batch' ? guidedStagesFor(publication.snapshot) : undefined;
      events = [{ ...envelope(0), type: 'batch_created', payload: {
        publication: { id: publication.id, versionKey: publication.versionKey, label: publication.snapshot.name },
         plannedPieces, plannedGrams, ...(guidedStages ? { guidedStages } : {}), ...(portionPlan ? { portionPlan } : {}),
        ...(guidedStages && publication.snapshot.bakingProfileId !== undefined ? { bakingProfileId: publication.snapshot.bakingProfileId } : {}),
      } }];
      if (guidedStages) events.push(started(1, { ...guidedStages[0], activityRunId: eventIds[1], kind: 'phase', workerCount: 1 }));
      break;
    }
    case 'advance_guided': {
      const current = batch?.activities.at(-1);
      const stages = batch?.plan.guidedStages;
      const index = batch?.activities.length ?? 0;
      const next = stages && (index < stages.length ? stages[index] : index === stages.length + 1 ? afterRetarder[1] : undefined);
      if (!current || !next || current.endedAt !== null) return { status: 'conflict', reason: 'Brak następnego etapu.' };
      events = [completed(current.activityRunId), started(1, { ...next, activityRunId: eventIds[1], kind: 'phase', workerCount: current.segments.at(-1)?.workerCount })];
      break;
    }
    case 'record_loaf_count': events = [{ ...envelope(0), type: 'loaf_count_recorded', payload: command.payload }]; break;
    case 'record_dough_fold': events = [{ ...envelope(0), type: 'dough_fold_recorded', activityRunId: command.payload.activityRunId, payload: {} }]; break;
    case 'retard_batch': events = [{ ...envelope(0), type: 'batch_retarded', payload: {} }]; break;
    case 'resume_guided_batch': {
      if (command.payload.profileRevision !== bakingProfile?.revision || batch?.plan.bakingProfileId !== bakingProfile?.id) {
        return { status: 'conflict', reason: 'Profil wypieku zmienił się. Odśwież kartę.' };
      }
      const event = started(0, { ...afterRetarder[0], activityRunId: eventIds[0], kind: 'phase',
        workerCount: batch?.activities.at(-1)?.segments.at(-1)?.workerCount });
      events = [bakingProfile ? { ...event, payload: { ...event.payload, bakingProfile } } : event];
      break;
    }
    case 'record_baking_note': {
      if (Date.parse(occurredAt) > Date.parse(recordedAt)) return { status: 'invalid', reason: 'Czas notatki nie może wyprzedzać czasu serwera.' };
      events = [{ ...envelope(0), type: 'baking_note_recorded', activityRunId: command.payload.activityRunId,
        payload: { note: command.payload.note } }];
      break;
    }
    case 'complete_guided_batch': events = [{ ...envelope(0), type: 'guided_batch_completed', payload: {} }]; break;
    case 'write_off_loaves': {
      const current = batch?.activities.at(-1);
      if (!current) return { status: 'conflict', reason: 'Brak bieżącego etapu.' };
      events = [{ ...envelope(0), type: 'loaves_written_off', activityRunId: current.activityRunId, payload: command.payload }];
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
