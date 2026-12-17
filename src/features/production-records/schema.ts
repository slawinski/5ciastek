import { z } from 'zod';
import { grams } from '../recipes/precision';
import { portionChoicesSchema, portionPlanSchema } from '../recipes/portion-plan';
import { bakingProfileSchema } from '../recipes/baking-profile';

export const RECORDER_VERSION = 1;

export const recorderIdSchema = z.string().min(1).max(200).regex(/^\S+$/);
const position = z.int().positive();
const version = z.literal(RECORDER_VERSION);
export const instantSchema = z.iso.datetime({ offset: true }).refine(value =>
  Number.isFinite(Date.parse(value)) && !/\.\d{4}/.test(value), 'Podaj jednoznaczny czas z dokładnością do milisekundy.');

const commandFields = { batchId: recorderIdSchema, requestKey: recorderIdSchema, expectedRevision: z.int().nonnegative(), occurredAt: instantSchema };
const classification = z.enum(['active', 'passive', 'support']);
const label = z.string().min(1).max(200);
const storedLabel = label.refine(value => value === value.trim(), 'Niespójna nazwa w zapisie.');
const workerCount = z.int().nonnegative();
const activityKind = z.enum(['phase', 'task']);
const target = { activityRunId: recorderIdSchema };
const newRun = { ...target, name: z.string().trim().min(1).max(200), classification, workerCount: workerCount.optional() };
export const batchStartPayloadSchema = z.strictObject({ publicationId: recorderIdSchema, plannedPieces: position,
  portions: portionChoicesSchema.optional() }).refine(({ plannedPieces, portions }) => !portions ||
    portions.reduce((total, row) => total + row.pieces, 0) === plannedPieces,
  'Planowana liczba sztuk musi odpowiadać zamówionym formatom.');
const createBatch = z.strictObject({ ...commandFields, kind: z.literal('create_batch'), payload: batchStartPayloadSchema });
const startGuidedBatch = z.strictObject({ ...commandFields, kind: z.literal('start_guided_batch'), payload: batchStartPayloadSchema });
const advanceGuided = z.strictObject({ ...commandFields, kind: z.literal('advance_guided'), payload: z.strictObject({}) });
const recordDoughFold = z.strictObject({ ...commandFields, kind: z.literal('record_dough_fold'), payload: z.strictObject(target) });
const retardBatch = z.strictObject({ ...commandFields, kind: z.literal('retard_batch'), payload: z.strictObject({}) });
const resumeBatch = z.strictObject({ ...commandFields, kind: z.literal('resume_guided_batch'), payload: z.strictObject({ profileRevision: position.optional() }) });
const bakingNote = z.strictObject({ note: z.string().trim().min(1).max(500) });
const recordBakingNote = z.strictObject({ ...commandFields, kind: z.literal('record_baking_note'), payload: z.strictObject({ ...target, ...bakingNote.shape }) });
const completeGuided = z.strictObject({ ...commandFields, kind: z.literal('complete_guided_batch'), payload: z.strictObject({}) });
const loafLoss = z.strictObject({ pieces: position });
const writeOffLoaves = z.strictObject({ ...commandFields, kind: z.literal('write_off_loaves'), payload: loafLoss });
const startActivity = z.strictObject({ ...commandFields, kind: z.literal('start_activity'),
  payload: z.strictObject({ ...newRun, kind: activityKind }) });
const stopActivity = z.strictObject({ ...commandFields, kind: z.literal('stop_activity'), payload: z.strictObject(target) });
const transitionPhase = z.strictObject({ ...commandFields, kind: z.literal('transition_phase'),
  payload: z.strictObject({ ...target, next: z.strictObject(newRun) }) });
const changeWorkerCount = z.strictObject({ ...commandFields, kind: z.literal('change_worker_count'),
  payload: z.strictObject({ ...target, workerCount }) });

const detail = label.refine(value => value.trim().length > 0);
const mass = storedLabel.refine(value => {
  try { grams(value); return true; } catch { return false; }
});
const measurement = z.strictObject({
  kind: z.enum(['input_mass', 'dough_loss', 'retained_dough', 'temperature']), value: storedLabel,
  reason: detail.optional(), location: detail.optional(), activityRunId: recorderIdSchema.optional(),
}).refine(({ kind, value }) => kind === 'temperature' ? /^-?\d+(?:\.\d+)?$/.test(value) : mass.safeParse(value).success);
const pieces = z.int().nonnegative();
const loafCount = z.strictObject({ pieces });
const recordLoafCount = z.strictObject({ ...commandFields, kind: z.literal('record_loaf_count'), payload: loafCount });
const finish = z.union([
  z.strictObject({ usable: pieces }),
  z.strictObject({ beforeBake: pieces, afterBake: pieces, usable: pieces })
    .refine(({ beforeBake, afterBake, usable }) => usable <= afterBake && afterBake <= beforeBake),
]);
const discard = z.strictObject({ reason: detail, quantity: z.discriminatedUnion('unit', [
  z.strictObject({ unit: z.literal('g'), value: mass }),
  z.strictObject({ unit: z.literal('pcs'), value: label.regex(/^\d+$/).refine(value => value.trim() === value && /[1-9]/.test(value)) }),
]).optional() });
const recordMeasurement = z.strictObject({ ...commandFields, kind: z.literal('record_measurement'), payload: measurement });
const finishBatch = z.strictObject({ ...commandFields, kind: z.literal('finish_batch'), payload: finish });
const discardBatch = z.strictObject({ ...commandFields, kind: z.literal('discard_batch'), payload: discard });
export const recorderCommandSchema = z.discriminatedUnion('kind', [createBatch, startActivity, stopActivity, transitionPhase,
  changeWorkerCount, recordMeasurement, finishBatch, discardBatch, startGuidedBatch, advanceGuided, recordLoafCount, retardBatch,
  resumeBatch, completeGuided, writeOffLoaves, recordDoughFold, recordBakingNote]);
export type RecorderCommand = z.infer<typeof recorderCommandSchema>;

const frozenPlan = z.strictObject({
  publication: z.strictObject({ id: recorderIdSchema, versionKey: recorderIdSchema, label: storedLabel }),
  plannedPieces: position,
  plannedGrams: z.string().regex(/^(?:0|[1-9]\d*)\.\d{3}$/),
  guidedStages: z.array(z.strictObject({ name: storedLabel, classification, countHere: z.boolean() })).min(1).optional(),
  portionPlan: portionPlanSchema.optional(),
  bakingProfileId: position.optional(),
}).refine(({ plannedPieces, plannedGrams, portionPlan }) => !portionPlan ||
  (portionPlan.plannedPieces === plannedPieces && portionPlan.totalGrams === plannedGrams), 'Niespójna skala partii.');

const eventFields = {
  schemaVersion: version, eventId: recorderIdSchema, commandId: recorderIdSchema, siteId: recorderIdSchema, batchId: recorderIdSchema,
  sequence: position, occurredAt: instantSchema, recordedAt: instantSchema, actorId: recorderIdSchema,
  source: z.literal('manual'),
};
const batchCreated = z.strictObject({ ...eventFields, type: z.literal('batch_created'), payload: frozenPlan });
const activityStarted = z.strictObject({ ...eventFields, ...target, type: z.literal('activity_started'),
  payload: z.strictObject({ name: storedLabel, classification, workerCount, kind: activityKind, bakingProfile: bakingProfileSchema.optional() }) });
const activityCompleted = z.strictObject({ ...eventFields, ...target, type: z.literal('activity_completed'), payload: z.strictObject({}) });
const workerCountChanged = z.strictObject({ ...eventFields, ...target, type: z.literal('worker_count_changed'),
  payload: z.strictObject({ workerCount }) });
const measurementRecorded = z.strictObject({ ...eventFields, type: z.literal('measurement_recorded'), payload: measurement });
const batchFinished = z.strictObject({ ...eventFields, type: z.literal('batch_finished'), payload: finish });
const batchDiscarded = z.strictObject({ ...eventFields, type: z.literal('batch_discarded'), payload: discard });
const loafCountRecorded = z.strictObject({ ...eventFields, type: z.literal('loaf_count_recorded'), payload: loafCount });
const batchRetarded = z.strictObject({ ...eventFields, type: z.literal('batch_retarded'), payload: z.strictObject({}) });
const guidedCompleted = z.strictObject({ ...eventFields, type: z.literal('guided_batch_completed'), payload: z.strictObject({}) });
const loavesWrittenOff = z.strictObject({ ...eventFields, ...target, type: z.literal('loaves_written_off'), payload: loafLoss });
const doughFoldRecorded = z.strictObject({ ...eventFields, ...target, type: z.literal('dough_fold_recorded'), payload: z.strictObject({}) });
const bakingNoteRecorded = z.strictObject({ ...eventFields, ...target, type: z.literal('baking_note_recorded'), payload: bakingNote });
export const storedEventSchema = z.discriminatedUnion('type', [batchCreated, activityStarted, activityCompleted, workerCountChanged,
  measurementRecorded, batchFinished, batchDiscarded, loafCountRecorded, batchRetarded, guidedCompleted, loavesWrittenOff, doughFoldRecorded, bakingNoteRecorded]);
export type StoredEvent = z.infer<typeof storedEventSchema>;
export type FrozenPlan = z.infer<typeof frozenPlan>;

const groupEventTypes = {
  create_batch: ['batch_created'], start_activity: ['activity_started'], stop_activity: ['activity_completed'],
  transition_phase: ['activity_completed', 'activity_started'], change_worker_count: ['worker_count_changed'],
  record_measurement: ['measurement_recorded'], finish_batch: ['batch_finished'], discard_batch: ['batch_discarded'],
  start_guided_batch: ['batch_created', 'activity_started'], advance_guided: ['activity_completed', 'activity_started'],
  record_loaf_count: ['loaf_count_recorded'], retard_batch: ['batch_retarded'],
  resume_guided_batch: ['activity_started'], complete_guided_batch: ['guided_batch_completed'], write_off_loaves: ['loaves_written_off'],
  record_dough_fold: ['dough_fold_recorded'],
  record_baking_note: ['baking_note_recorded'],
} as const satisfies Record<RecorderCommand['kind'], readonly StoredEvent['type'][]>;

export const recorderEventCount = (kind: RecorderCommand['kind']) => groupEventTypes[kind].length;

export const committedGroupSchema = z.strictObject({
  schemaVersion: version, commandId: recorderIdSchema, siteId: recorderIdSchema, batchId: recorderIdSchema,
  kind: z.enum(['create_batch', 'start_activity', 'stop_activity', 'transition_phase', 'change_worker_count',
    'record_measurement', 'finish_batch', 'discard_batch', 'start_guided_batch', 'advance_guided', 'record_loaf_count', 'retard_batch',
    'resume_guided_batch', 'complete_guided_batch', 'write_off_loaves', 'record_dough_fold', 'record_baking_note']),
  batchRevision: position, firstSequence: position, lastSequence: position,
  events: z.array(storedEventSchema).min(1).max(2),
}).refine(group => {
  const { events, firstSequence, lastSequence, siteId, batchId, commandId } = group;
  const types = groupEventTypes[group.kind];
  return events.length === types.length && lastSequence - firstSequence === types.length - 1
    && events.every((event, index) => event.type === types[index] && event.sequence === firstSequence + index
      && event.siteId === siteId && event.batchId === batchId && event.commandId === commandId
      && event.actorId === events[0].actorId && event.occurredAt === events[0].occurredAt && event.recordedAt === events[0].recordedAt);
}, 'Niespójna grupa polecenia.');
export type CommittedGroup = z.infer<typeof committedGroupSchema>;
