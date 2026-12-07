import { measurementKey, QUALITY_OPERATOR, type BatchRef, type FaultReason, type JournalFact, type QualityFixture,
  type SensorFact, type SourceFact } from './schema';

type Traceability = { status: 'linked'; batch: QualityFixture['batches'][number] }
  | { status: 'unlinked'; message: 'Brak identyfikowalności' };
type ObservationContext = { procedure: QualityFixture['procedure'] | null; traceability: Traceability };
type SensorReading = SensorFact & ObservationContext;
type ManualReading = Extract<SourceFact, { kind: 'manual' }> & ObservationContext;
type BakeObservation = Extract<SourceFact, { kind: 'bake' }> & ObservationContext;
type Correction = Extract<SourceFact, { kind: 'correction' }> & ObservationContext;
type MeasurementConflict = { kind: 'measurement-conflict'; originalFactId: string; delivery: SensorFact };
type UnverifiedReason = 'missing-reading' | 'missing-mapping' | 'invalid-reading' | 'active-fault' | 'awaiting-fresh-sensor' | 'measurement-conflict';
type CurrentSensor =
  | { status: 'unverified'; reason: UnverifiedReason; reading: SensorReading | null }
  | { status: 'qualified'; range: 'within-fixture-range' | 'outside-fixture-range'; reading: SensorReading };

type FaultStart = Extract<SourceFact, { kind: 'fault-start' }>;
type FaultRecovery = Extract<SourceFact, { kind: 'fault-recovery' }>;
type AlarmReason = FaultReason | 'outside-fixture-range';

function alarmFor(fixture: QualityFixture, fact: SensorFact | FaultStart, reason: AlarmReason, traceability: Traceability) {
  return {
    id: `sim:qlt:alarm:${fixture.revision.split(':').at(-1)}-${fact.id.split(':').at(-1)}`,
    factId: fact.id, deviceId: fixture.deviceId, sourceId: fact.sourceId, occurredAt: fact.occurredAt,
    recordedAt: fact.recordedAt, reason, traceability,
  };
}
type AlarmOccurrence = ReturnType<typeof alarmFor>;

function projectHandling(fixture: QualityFixture, index: number, occurrences: readonly AlarmOccurrence[], facts: readonly JournalFact[]) {
  const steps = new Map(fixture.steps.map((step, position) => [step.id, { at: step.at, position }]));
  const targets = new Map(occurrences.map(alarm => [alarm.id, alarm]));
  const acknowledgments = new Map<string, string>();
  const correctiveActions = new Map<string, string[]>();
  const journalEntries = [...facts].sort((a, b) => a.sequence - b.sequence).flatMap(fact => {
    const step = steps.get(fact.stepId);
    if (!step || fact.occurredAt !== step.at) throw new Error('Zapis dziennika nie wskazuje czasu kroku demonstracji.');
    if (step.position > index) return [];

    let traceability: Traceability | null = null;
    if (fact.kind !== 'maintenance') {
      const target = targets.get(fact.alarmId);
      if (!target || Date.parse(target.recordedAt) > Date.parse(step.at)) {
        throw new Error('Alarm nie jest widoczny w kroku zapisu dziennika.');
      }
      if (fact.kind === 'acknowledgment') {
        if (acknowledgments.has(fact.alarmId)) throw new Error('Powtórzone potwierdzenie odbioru alarmu.');
        acknowledgments.set(fact.alarmId, fact.id);
      } else {
        traceability = target.traceability;
        const ids = correctiveActions.get(fact.alarmId) ?? [];
        ids.push(fact.id);
        correctiveActions.set(fact.alarmId, ids);
      }
    }
    return [{ ...fact, actorAlias: QUALITY_OPERATOR.alias, traceability }];
  });
  return { journalEntries, acknowledgments, correctiveActions };
}

function resolveTraceability(fixture: QualityFixture, ref: BatchRef | null): Traceability {
  const batch = ref && fixture.batches.find(batch => batch.batchId === ref.batchId && batch.productId === ref.productId && batch.productVersion === ref.productVersion);
  return batch ? { status: 'linked', batch } : { status: 'unlinked', message: 'Brak identyfikowalności' };
}

function sensorPayload(fact: SensorFact): string {
  return JSON.stringify([fact.occurredAt, fact.value, fact.unit, fact.quality, fact.procedureRef?.id, fact.procedureRef?.version,
    fact.batchRef?.batchId, fact.batchRef?.productId, fact.batchRef?.productVersion]);
}

const outsideRange = (value: number, { min, max }: QualityFixture['procedure']) => value < min || value > max;
const unverified = (reason: UnverifiedReason, reading: SensorReading | null = null): CurrentSensor => ({ status: 'unverified', reason, reading });

/** Projects the verified server fixture and already-committed, validated journal facts. */
export function projectQualityJournal(fixture: QualityFixture, stepId: string, facts: readonly JournalFact[] = []) {
  const index = fixture.steps.findIndex(step => step.id === stepId);
  if (index < 0) throw new RangeError('Nieznany krok demonstracji.');

  const readings: SensorReading[] = [];
  const manualReadings: ManualReading[] = [];
  const bakeObservations: BakeObservation[] = [];
  const corrections: Correction[] = [];
  const conflicts: MeasurementConflict[] = [];
  const originalsByKey = new Map<string, SensorReading>();
  const originalsById = new Map<string, SensorReading>();
  const occurrences: AlarmOccurrence[] = [];
  const active = new Map<string, FaultStart>();
  const recoveries = new Map<string, FaultRecovery>();
  const sensorGaps: { from: string; until: string | null }[] = [];
  let openGap: { from: string; until: string | null } | undefined;
  let freshAfter = -Infinity;
  let latestSampleAt = -Infinity;
  let current: CurrentSensor = unverified('missing-reading');

  function startGap(at: string) {
    if (!openGap) {
      openGap = { from: at, until: null };
      sensorGaps.push(openGap);
    }
    freshAfter = Math.max(freshAfter, Date.parse(at));
  }

  function observationContext(fact: Pick<SensorFact, 'procedureRef' | 'batchRef'>): ObservationContext {
    return { procedure: fact.procedureRef ? fixture.procedure : null, traceability: resolveTraceability(fixture, fact.batchRef) };
  }

  for (const fact of fixture.steps.slice(0, index + 1).flatMap(step => step.facts)) {
    if (fact.kind === 'manual') {
      manualReadings.push({ ...fact, ...observationContext(fact) });
      continue;
    }
    if (fact.kind === 'bake') {
      bakeObservations.push({ ...fact, ...observationContext(fact) });
      continue;
    }
    if (fact.kind === 'correction') {
      const original = originalsById.get(fact.originalFactId);
      if (!original) throw new Error('Brak oryginału korekty w zestawie demonstracyjnym.');
      corrections.push({ ...fact, procedure: original.procedure, traceability: original.traceability });
      continue;
    }
    if (fact.kind === 'fault-start') {
      active.set(fact.id, fact);
      occurrences.push(alarmFor(fixture, fact, fact.reason, resolveTraceability(fixture, null)));
      startGap(fact.occurredAt);
      current = unverified('active-fault');
      continue;
    }
    if (fact.kind === 'fault-recovery') {
      active.delete(fact.faultId);
      recoveries.set(fact.faultId, fact);
      freshAfter = Math.max(freshAfter, Date.parse(fact.occurredAt));
      current = unverified(active.size ? 'active-fault' : 'awaiting-fresh-sensor');
      continue;
    }

    const key = measurementKey(fixture, fact);
    const original = originalsByKey.get(key);
    if (original) {
      if (sensorPayload(fact) !== sensorPayload(original)) {
        conflicts.push({ kind: 'measurement-conflict', originalFactId: original.id, delivery: fact });
        if (current.reading?.id === original.id) current = unverified('measurement-conflict');
      }
      continue;
    }
    const reading = { ...fact, ...observationContext(fact) };
    originalsByKey.set(key, reading);
    originalsById.set(reading.id, reading);
    readings.push(reading);
    const sampledAt = Date.parse(fact.occurredAt);
    if (sampledAt < latestSampleAt || (sampledAt <= freshAfter && !active.size)) continue;
    latestSampleAt = sampledAt;
    if (fact.quality === 'invalid') {
      if (![...active.values()].some(fault => fault.reason === 'invalid-measurement-calibration')) {
        occurrences.push(alarmFor(fixture, fact, 'invalid-measurement-calibration', reading.traceability));
      }
      startGap(fact.occurredAt);
      current = unverified('invalid-reading', reading);
    } else if (active.size) {
      current = unverified('active-fault');
    } else if (!reading.procedure) {
      current = unverified('missing-mapping', reading);
    } else {
      const outside = outsideRange(fact.value, reading.procedure);
      if (outside) occurrences.push(alarmFor(fixture, fact, 'outside-fixture-range', reading.traceability));
      if (openGap) {
        openGap.until = fact.occurredAt;
        openGap = undefined;
      }
      current = { status: 'qualified', range: outside ? 'outside-fixture-range' : 'within-fixture-range', reading };
    }
  }

  const { journalEntries, acknowledgments, correctiveActions } = projectHandling(fixture, index, occurrences, facts);
  const alarms = occurrences.map(alarm => {
    const acknowledgmentId = acknowledgments.get(alarm.id) ?? null;
    return { ...alarm, recovery: recoveries.get(alarm.factId) ?? null, acknowledgmentId,
      handling: acknowledgmentId ? 'acknowledged' as const : 'unacknowledged' as const,
      correctiveActionIds: correctiveActions.get(alarm.id) ?? [],
    };
  });
  const { synthetic, revision, deviceId, timeZone } = fixture;
  const { id, at } = fixture.steps[index];
  return { synthetic, revision, deviceId, timeZone, step: { id, at }, current, readings, manualReadings, bakeObservations,
    corrections, conflicts, sensorGaps, alarms, activeFaults: alarms.filter(alarm => active.has(alarm.factId)), journalEntries,
  };
}

export type QualityJournalView = ReturnType<typeof projectQualityJournal>;
