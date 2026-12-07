import { z } from 'zod';

export const QUALITY_REVISION = 'sim:qlt:revision:v1';
export const QUALITY_DEVICE = 'sim:qlt:device:R1';
export const QUALITY_SENSOR = 'sim:qlt:source:S1';
export const QUALITY_MANUAL_SOURCE = 'sim:qlt:source:manual';
export const QUALITY_PROCEDURE = 'sim:qlt:procedure:P';
export const QUALITY_OPERATOR = { id: 'sim:qlt:actor:operator', alias: 'Operator demonstracyjny' } as const;

export const zonedTimeSchema = z.iso.datetime({ offset: true });
const syntheticId = (kind: string) => z.string().max(80).regex(new RegExp(`^sim:qlt:${kind}:[a-zA-Z0-9-]+$`));
const procedureRefSchema = z.strictObject({ id: z.literal(QUALITY_PROCEDURE), version: z.literal(2) });
const procedureSchema = z.strictObject({ ...procedureRefSchema.shape, synthetic: z.literal(true),
  scopeId: z.literal('sim:qlt:scope:R1'), min: z.literal(2), max: z.literal(6),
});

const factTimes = { occurredAt: zonedTimeSchema, recordedAt: zonedTimeSchema };
const fact = { id: syntheticId('fact'), ...factTimes };
const batchPairSchema = z.strictObject({ batchId: syntheticId('batch'), productId: syntheticId('product'), productVersion: z.number().int().positive() });
const batchSchema = z.strictObject({ ...batchPairSchema.shape, batchLabel: z.literal('P1'), productLabel: z.literal('SKU A') });
const observationContext = { procedureRef: procedureRefSchema.nullable(), batchRef: batchPairSchema.nullable() };
const temperature = { value: z.number(), unit: z.literal('°C') };
const sensorSchema = z.strictObject({
  ...fact, ...temperature, ...observationContext, kind: z.literal('sensor'), sourceId: z.literal(QUALITY_SENSOR),
  measurementId: syntheticId('measurement'), quality: z.enum(['valid', 'invalid']),
});
const manualSchema = z.strictObject({ ...fact, ...temperature, ...observationContext, kind: z.literal('manual'),
  sourceId: z.literal(QUALITY_MANUAL_SOURCE),
});
const faultReasonSchema = z.enum(['connection-loss', 'sensor-failure', 'invalid-measurement-calibration']);
const faultStartSchema = z.strictObject({ ...fact, kind: z.literal('fault-start'),
  sourceId: z.literal(QUALITY_SENSOR), reason: faultReasonSchema,
});
const faultRecoverySchema = z.strictObject({ ...fact, kind: z.literal('fault-recovery'), faultId: fact.id });
const correctionSchema = z.strictObject({ ...fact, ...temperature, kind: z.literal('correction'), originalFactId: fact.id,
  sourceId: z.literal('sim:qlt:source:fixture-review'), actorId: z.literal('sim:qlt:actor:fixture-review'), reason: z.literal('fixture-transcription'),
});
const bakeSchema = z.strictObject({ ...fact, ...observationContext, kind: z.literal('bake'),
  sourceId: z.literal('sim:qlt:source:bake-observer'), actorId: z.literal('sim:qlt:actor:bake-observer'), observation: z.literal('example-crust-observation'),
});

const sourceFactSchema = z.discriminatedUnion('kind', [sensorSchema, manualSchema, faultStartSchema, faultRecoverySchema, correctionSchema, bakeSchema]);

export const qualityStepIdSchema = z.string().max(40).regex(/^[a-z][a-z0-9-]*$/);
export const qualityFixtureSchema = z.strictObject({
  schemaVersion: z.literal(1), synthetic: z.literal(true),
  revision: z.literal(QUALITY_REVISION), deviceId: z.literal(QUALITY_DEVICE), timeZone: z.literal('Europe/Warsaw'),
  procedure: procedureSchema,
  batches: z.array(batchSchema),
  steps: z.array(z.strictObject({ id: qualityStepIdSchema, at: zonedTimeSchema, facts: z.array(sourceFactSchema) })).min(1),
}).superRefine((fixture, ctx) => {
  const stepIds = new Set<string>();
  const factIds = new Set<string>();
  const firstDeliveries = new Set<string>();
  const originals = new Map<string, SensorFact>();
  const activeFaults = new Map<string, number>();
  let previousStepAt = -Infinity;
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

  fixture.steps.forEach((step, i) => {
    const stepAt = Date.parse(step.at);
    if (stepIds.has(step.id)) issue(['steps', i, 'id'], 'Powtórzony krok demonstracji.');
    if (stepAt <= previousStepAt) issue(['steps', i, 'at'], 'Kroki muszą mieć rosnący czas.');
    stepIds.add(step.id);
    let lastRecordedAt = previousStepAt;
    step.facts.forEach((fact, j) => {
      const path = ['steps', i, 'facts', j];
      const occurredAt = Date.parse(fact.occurredAt);
      const recordedAt = Date.parse(fact.recordedAt);
      if (factIds.has(fact.id)) issue([...path, 'id'], 'Powtórzona tożsamość zapisu.');
      factIds.add(fact.id);
      if (recordedAt < occurredAt || recordedAt <= previousStepAt || recordedAt < lastRecordedAt || recordedAt > stepAt) {
        issue([...path, 'recordedAt'], 'Czas zapisu nie odpowiada kolejności demonstracji.');
      }
      lastRecordedAt = recordedAt;

      if (fact.kind === 'sensor') {
        const key = measurementKey(fixture, fact);
        if (!firstDeliveries.has(key)) {
          firstDeliveries.add(key);
          originals.set(fact.id, fact);
        }
      } else if (fact.kind === 'correction') {
        const original = originals.get(fact.originalFactId);
        if (!original || occurredAt < Date.parse(original.occurredAt)) {
          issue([...path, 'originalFactId'], 'Korekta wymaga wcześniejszego oryginału pomiaru.');
        }
      } else if (fact.kind === 'fault-start') {
        activeFaults.set(fact.id, occurredAt);
      } else if (fact.kind === 'fault-recovery') {
        const began = activeFaults.get(fact.faultId);
        if (began === undefined || occurredAt < began) issue([...path, 'faultId'], 'Wznowienie wymaga wcześniejszej aktywnej usterki.');
        activeFaults.delete(fact.faultId);
      }
    });
    previousStepAt = stepAt;
  });
  if (new Set(fixture.batches.map(batch => batch.batchId)).size !== fixture.batches.length) {
    issue(['batches'], 'Partia może wskazywać tylko jedną przypiętą wersję produktu.');
  }
});

export type SensorFact = z.infer<typeof sensorSchema>;
export type SourceFact = z.infer<typeof sourceFactSchema>;
export type FaultReason = z.infer<typeof faultReasonSchema>;
export type QualityFixture = z.infer<typeof qualityFixtureSchema>;
export type BatchRef = z.infer<typeof batchPairSchema>;

export function measurementKey(scope: Pick<QualityFixture, 'revision' | 'deviceId'>, fact: SensorFact): string {
  return JSON.stringify([scope.revision, scope.deviceId, fact.sourceId, fact.measurementId]);
}

export const maintenanceKindSchema = z.enum(['inspection', 'cleaning', 'repair', 'breakdown']);
export const correctiveResultSchema = z.enum(['recorded-follow-up', 'needs-follow-up']);
export const qualityEvidenceIdSchema = z.enum([
  'sim:qlt:evidence:inspection', 'sim:qlt:evidence:cleaning', 'sim:qlt:evidence:repair',
  'sim:qlt:evidence:breakdown', 'sim:qlt:evidence:follow-up',
]);
export const qualityAlarmIdSchema = syntheticId('alarm');

const journalEnvelope = {
  schemaVersion: z.literal(1), revision: z.literal(QUALITY_REVISION), deviceId: z.literal(QUALITY_DEVICE),
  id: syntheticId('journal'), sequence: z.number().int().positive(), actorId: z.literal(QUALITY_OPERATOR.id),
  stepId: qualityStepIdSchema, ...factTimes,
};
export const journalFactSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...journalEnvelope, kind: z.literal('acknowledgment'), alarmId: qualityAlarmIdSchema }),
  z.strictObject({ ...journalEnvelope, kind: z.literal('maintenance'), maintenanceKind: maintenanceKindSchema,
    evidenceId: qualityEvidenceIdSchema.nullable() }),
  z.strictObject({ ...journalEnvelope, kind: z.literal('corrective-action'), alarmId: qualityAlarmIdSchema,
    result: correctiveResultSchema, evidenceId: qualityEvidenceIdSchema.nullable() }),
]);
export type JournalFact = z.infer<typeof journalFactSchema>;
