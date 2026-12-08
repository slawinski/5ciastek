import { z } from 'zod';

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
const createBatch = z.strictObject({ ...commandFields, kind: z.literal('create_batch'),
  payload: z.strictObject({ publicationId: recorderIdSchema, plannedPieces: position }) });
const startActivity = z.strictObject({ ...commandFields, kind: z.literal('start_activity'),
  payload: z.strictObject({ ...newRun, kind: activityKind }) });
const stopActivity = z.strictObject({ ...commandFields, kind: z.literal('stop_activity'), payload: z.strictObject(target) });
const transitionPhase = z.strictObject({ ...commandFields, kind: z.literal('transition_phase'),
  payload: z.strictObject({ ...target, next: z.strictObject(newRun) }) });
const changeWorkerCount = z.strictObject({ ...commandFields, kind: z.literal('change_worker_count'),
  payload: z.strictObject({ ...target, workerCount }) });
export const recorderCommandSchema = z.discriminatedUnion('kind', [createBatch, startActivity, stopActivity, transitionPhase, changeWorkerCount]);
export type RecorderCommand = z.infer<typeof recorderCommandSchema>;

const frozenPlan = z.strictObject({
  publication: z.strictObject({ id: recorderIdSchema, versionKey: recorderIdSchema, label: storedLabel }),
  plannedPieces: position,
  plannedGrams: z.string().regex(/^(?:0|[1-9]\d*)\.\d{3}$/),
});

const eventFields = {
  schemaVersion: version, eventId: recorderIdSchema, commandId: recorderIdSchema, siteId: recorderIdSchema, batchId: recorderIdSchema,
  sequence: position, occurredAt: instantSchema, recordedAt: instantSchema, actorId: recorderIdSchema,
  source: z.literal('manual'),
};
const batchCreated = z.strictObject({ ...eventFields, type: z.literal('batch_created'), payload: frozenPlan });
const activityStarted = z.strictObject({ ...eventFields, ...target, type: z.literal('activity_started'),
  payload: z.strictObject({ name: storedLabel, classification, workerCount, kind: activityKind }) });
const activityCompleted = z.strictObject({ ...eventFields, ...target, type: z.literal('activity_completed'), payload: z.strictObject({}) });
const workerCountChanged = z.strictObject({ ...eventFields, ...target, type: z.literal('worker_count_changed'),
  payload: z.strictObject({ workerCount }) });
export const storedEventSchema = z.discriminatedUnion('type', [batchCreated, activityStarted, activityCompleted, workerCountChanged]);
export type StoredEvent = z.infer<typeof storedEventSchema>;
export type FrozenPlan = z.infer<typeof frozenPlan>;

const groupEventTypes = {
  create_batch: ['batch_created'], start_activity: ['activity_started'], stop_activity: ['activity_completed'],
  transition_phase: ['activity_completed', 'activity_started'], change_worker_count: ['worker_count_changed'],
} as const satisfies Record<RecorderCommand['kind'], readonly StoredEvent['type'][]>;

export const recorderEventCount = (kind: RecorderCommand['kind']) => groupEventTypes[kind].length;

export const committedGroupSchema = z.strictObject({
  schemaVersion: version, commandId: recorderIdSchema, siteId: recorderIdSchema, batchId: recorderIdSchema,
  kind: z.enum(['create_batch', 'start_activity', 'stop_activity', 'transition_phase', 'change_worker_count']),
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
