import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { APIError, type PayloadRequest } from 'payload';
import { z } from 'zod';
import { journalRequestKey, matchingJournalFact } from '@/collections/quality-journal';
import { withJournalRequest } from './access';
import { readQualityFixture } from './fixtures';
import { projectQualityJournal, type QualityJournalView } from './projection';
import { correctiveResultSchema, journalFactSchema, maintenanceKindSchema, QUALITY_DEVICE, QUALITY_OPERATOR, QUALITY_REVISION,
  qualityAlarmIdSchema, qualityEvidenceIdSchema, qualityStepIdSchema, type JournalFact, type QualityFixture } from './schema';

const envelope = { stepId: qualityStepIdSchema, requestKey: z.string().regex(journalRequestKey), expectedHead: z.int().nonnegative() };
const commandSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...envelope, kind: z.literal('acknowledgment'), alarmId: qualityAlarmIdSchema }),
  z.strictObject({ ...envelope, kind: z.literal('maintenance'), maintenanceKind: maintenanceKindSchema,
    evidenceId: qualityEvidenceIdSchema.nullable() }),
  z.strictObject({ ...envelope, kind: z.literal('corrective-action'), alarmId: qualityAlarmIdSchema,
    result: correctiveResultSchema, evidenceId: qualityEvidenceIdSchema.nullable() }),
]);
export type QualityJournalCommand = z.infer<typeof commandSchema>;

// Only fixture evidence introduced by the selected step can be attached. Null is an explicit evidence gap.
const evidence = {
  inspection: { stepId: 'initial', id: 'sim:qlt:evidence:inspection' },
  cleaning: { stepId: 'cleaning', id: 'sim:qlt:evidence:cleaning' },
  repair: { stepId: 'repair', id: 'sim:qlt:evidence:repair' },
  breakdown: { stepId: 'connection', id: 'sim:qlt:evidence:breakdown' },
  'corrective-action': { stepId: 'corrective-action', id: 'sim:qlt:evidence:follow-up' },
} as const satisfies Record<z.infer<typeof maintenanceKindSchema> | 'corrective-action',
  { stepId: string; id: z.infer<typeof qualityEvidenceIdSchema> }>;

function evidenceOptions(fixture: QualityFixture, stepIndex: number, kind: keyof typeof evidence) {
  const { stepId, id } = evidence[kind];
  const introduced = fixture.steps.findIndex(step => step.id === stepId);
  return introduced >= 0 && introduced <= stepIndex ? [id] : [];
}

const invalid = () => new APIError('Niepoprawne dane dziennika urządzenia.', 400);
const conflict = () => new APIError('Zapis koliduje z historią dziennika.', 409);
const stale = () => new APIError('Dziennik ma nowszy zapis.', 412);
const scope = { fixtureRevision: { equals: QUALITY_REVISION }, deviceId: { equals: QUALITY_DEVICE } };

async function history(req: PayloadRequest) {
  const { docs } = await req.payload.find({ collection: 'quality-journal', where: scope, req, overrideAccess: false,
    depth: 0, pagination: false, sort: 'sequence' });
  return docs.map((row, index) => {
    const fact = journalFactSchema.parse(row.body);
    if (fact.sequence !== index + 1 || !matchingJournalFact(row, fact)) throw new Error('Niespójna historia dziennika urządzenia.');
    return { row, fact };
  });
}

function selectedStep(fixture: QualityFixture, input: unknown) {
  const parsed = qualityStepIdSchema.safeParse(input);
  const index = parsed.success ? fixture.steps.findIndex(step => step.id === parsed.data) : -1;
  if (index < 0) throw invalid();
  return { index, step: fixture.steps[index] };
}

function commandOptions(fixture: QualityFixture, index: number, view: QualityJournalView, acknowledged: Set<string>) {
  return {
    acknowledgmentAlarmIds: view.alarms.filter(alarm => !acknowledged.has(alarm.id)).map(alarm => alarm.id),
    maintenance: maintenanceKindSchema.options.map(kind => ({ kind, evidenceIds: evidenceOptions(fixture, index, kind) })),
    correctiveAction: { alarmIds: view.alarms.map(alarm => alarm.id), results: correctiveResultSchema.options,
      evidenceIds: evidenceOptions(fixture, index, 'corrective-action') },
  };
}

export async function readQualityJournal(headers: Headers, stepId: string = 'initial') {
  return withJournalRequest(headers, false, async (req, _actor, grant) => {
    const fixture = readQualityFixture();
    const { step, index } = selectedStep(fixture, stepId);
    const entries = await history(req);
    const view = projectQualityJournal(fixture, step.id, entries.map(entry => entry.fact));
    const canWrite = grant === 'operator';
    return { head: entries.length, view, steps: fixture.steps.map(({ id, at }) => ({ id, at })), canWrite,
      options: canWrite ? commandOptions(fixture, index, view, new Set(entries.flatMap(({ fact }) =>
        fact.kind === 'acknowledgment' ? [fact.alarmId] : []))) : null };
  });
}
export type QualityJournalWorkspace = Awaited<ReturnType<typeof readQualityJournal>>;

function commandFingerprint(command: QualityJournalCommand) {
  const body = command.kind === 'acknowledgment' ? [command.alarmId] : command.kind === 'maintenance'
    ? [command.maintenanceKind, command.evidenceId] : [command.alarmId, command.result, command.evidenceId];
  return createHash('sha256').update(JSON.stringify([1, QUALITY_REVISION, QUALITY_DEVICE,
    command.kind, command.stepId, command.expectedHead, ...body])).digest('hex');
}

export type QualityJournalReceipt = { requestKey: string; entryId: string; head: number; recordedAt: string };
function receipt(requestKey: string, fact: JournalFact): QualityJournalReceipt {
  return { requestKey, entryId: fact.id, head: fact.sequence, recordedAt: fact.recordedAt };
}

export async function saveQualityJournal(headers: Headers, input: QualityJournalCommand): Promise<QualityJournalReceipt> {
  return withJournalRequest(headers, true, async (req, actor) => {
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success) throw invalid();
    const { requestKey, expectedHead, stepId, ...body } = parsed.data;
    const fingerprint = commandFingerprint(parsed.data);
    const entries = await history(req);
    const previous = entries.find(({ row }) => row.actor === actor.id && row.requestKey === requestKey);
    if (previous) {
      if (previous.row.fingerprint !== fingerprint) throw conflict();
      return receipt(requestKey, previous.fact);
    }
    const fixture = readQualityFixture();
    const { step, index } = selectedStep(fixture, stepId);
    if (expectedHead !== entries.length) throw stale();
    if (body.kind !== 'maintenance') {
      const { alarms } = projectQualityJournal(fixture, step.id);
      if (!alarms.some(alarm => alarm.id === body.alarmId)) throw invalid();
      if (body.kind === 'acknowledgment' && entries.some(({ fact }) =>
        fact.kind === 'acknowledgment' && fact.alarmId === body.alarmId)) throw conflict();
    }
    if (body.kind !== 'acknowledgment' && body.evidenceId !== null) {
      const ids: readonly string[] = evidenceOptions(fixture, index, body.kind === 'maintenance' ? body.maintenanceKind : body.kind);
      if (!ids.includes(body.evidenceId)) throw invalid();
    }

    const fact: JournalFact = { ...body, schemaVersion: 1, revision: fixture.revision, deviceId: fixture.deviceId,
      id: `sim:qlt:journal:${randomUUID()}`, sequence: expectedHead + 1, actorId: QUALITY_OPERATOR.id,
      stepId: step.id, occurredAt: step.at, recordedAt: new Date().toISOString() };
    await req.payload.create({ collection: 'quality-journal', req, overrideAccess: false, depth: 0, data: {
      fixtureRevision: fact.revision, deviceId: fact.deviceId, sequence: fact.sequence, actor: actor.id, requestKey, fingerprint,
      acknowledgmentFor: fact.kind === 'acknowledgment' ? fact.alarmId : null, body: fact,
    } });
    return receipt(requestKey, fact);
  });
}
