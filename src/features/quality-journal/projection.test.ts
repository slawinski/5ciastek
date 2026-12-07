import { describe, expect, it, vi } from 'vitest';
import { readQualityFixture } from './fixtures';
import { projectQualityJournal } from './projection';
import { journalFactSchema, qualityFixtureSchema, type JournalFact } from './schema';

vi.mock('server-only', () => ({}));

const view = (step: string) => projectQualityJournal(readQualityFixture(), step);
const journalFact = (sequence: number, stepId: string, localTime: string) => ({
  schemaVersion: 1, revision: 'sim:qlt:revision:v1', deviceId: 'sim:qlt:device:R1', actorId: 'sim:qlt:actor:operator',
  id: `sim:qlt:journal:${sequence}`, sequence, stepId, occurredAt: `2026-12-07T${localTime}+01:00`, recordedAt: '2026-12-07T12:00:00.123Z',
} as const);

describe('synthetic device journal', () => {
  it('qualifies the initial sensor reading with its own zoned time and synthetic procedure', () => {
    expect(view('initial')).toMatchObject({
      synthetic: true,
      deviceId: 'sim:qlt:device:R1',
      current: {
        status: 'qualified', range: 'within-fixture-range',
        reading: {
          sourceId: 'sim:qlt:source:S1', occurredAt: '2026-12-07T08:00:00+01:00',
          recordedAt: '2026-12-07T08:00:04+01:00', value: 4, unit: '°C', quality: 'valid',
          procedure: { id: 'sim:qlt:procedure:P', version: 2, scopeId: 'sim:qlt:scope:R1', synthetic: true },
        },
      },
    });
  });

  it('creates one stable range alarm for a mapped 9°C observation, and never evaluates an unmapped observation', () => {
    const range = view('range');
    expect(range.current).toMatchObject({ status: 'qualified', range: 'outside-fixture-range' });
    expect(range).toMatchObject({ alarms: [{ reason: 'outside-fixture-range', deviceId: 'sim:qlt:device:R1',
      occurredAt: '2026-12-07T08:03:00+01:00', handling: 'unacknowledged' }] });
    const unmapped = view('unmapped');
    expect(unmapped.current).toMatchObject({ status: 'unverified', reason: 'missing-mapping', reading: { value: 9, procedure: null } });
    expect(unmapped.current).not.toHaveProperty('range');
    expect(unmapped).toMatchObject({ alarms: range.alarms });
  });

  it('keeps overlapping source faults independent; neither invalid input nor recovery qualifies an old reading', () => {
    expect(view('missing').current).toEqual({ status: 'unverified', reason: 'missing-reading', reading: null });
    expect(view('connection').current).toMatchObject({ status: 'unverified', reason: 'active-fault', reading: null });
    expect(view('overlap').activeFaults.map(fault => fault.reason)).toEqual(['connection-loss', 'sensor-failure']);
    expect(view('connection-recovered').activeFaults.map(fault => fault.reason)).toEqual(['sensor-failure']);
    const invalid = view('invalid');
    expect(invalid.current).toMatchObject({ status: 'unverified', reason: 'invalid-reading', reading: { quality: 'invalid' } });
    expect(invalid.current).not.toHaveProperty('range');
    expect(invalid.alarms.map(alarm => alarm.reason)).toEqual([
      'outside-fixture-range', 'connection-loss', 'sensor-failure', 'invalid-measurement-calibration',
    ]);
    expect(view('calibration-recovered').current).toEqual({ status: 'unverified', reason: 'awaiting-fresh-sensor', reading: null });
  });

  it('shows a separately sourced manual reading during the outage and keeps the gap after a fresh sensor reading', () => {
    const manual = view('manual');
    expect(manual.manualReadings).toMatchObject([{ sourceId: 'sim:qlt:source:manual', value: 5, unit: '°C',
      occurredAt: '2026-12-07T08:15:00+01:00' }]);
    expect(manual.current).toMatchObject({ status: 'unverified', reason: 'active-fault', reading: null });
    expect(manual.readings.map(reading => reading.value)).toEqual([4, 9, 9]);
    const recovered = view('sensor-recovered');
    expect(recovered.current).toEqual({ status: 'unverified', reason: 'awaiting-fresh-sensor', reading: null });
    expect(recovered.sensorGaps).toEqual([{ from: '2026-12-07T08:10:00+01:00', until: null }]);
    const fresh = view('fresh');
    expect(fresh.current).toMatchObject({ status: 'qualified', reading: { value: 5, occurredAt: '2026-12-07T08:24:00+01:00' } });
    expect(fresh.sensorGaps).toEqual([{ from: '2026-12-07T08:10:00+01:00', until: '2026-12-07T08:24:00+01:00' }]);
    expect(fresh.readings.map(reading => reading.value)).toEqual([4, 9, 9, 5]);
  });

  it('does not count a delayed outage reading as fresh or evaluate it for a range alarm', () => {
    const fixture = readQualityFixture();
    const freshIndex = fixture.steps.findIndex(step => step.id === 'fresh');
    const fresh = fixture.steps[freshIndex].facts[0];
    if (fresh.kind !== 'sensor') throw new Error('Expected the fresh sensor fixture fact');
    const received = '2026-12-07T08:23:00+01:00';
    const sampled = '2026-12-07T08:16:00+01:00';
    fixture.steps.splice(freshIndex, 0, { id: 'late', at: received, facts: [{ ...fresh,
      id: 'sim:qlt:fact:late', measurementId: 'sim:qlt:measurement:late', value: 9, occurredAt: sampled, recordedAt: received,
    }] });
    const validated = qualityFixtureSchema.parse(fixture);
    const late = projectQualityJournal(validated, 'late');
    expect(late.readings.at(-1)).toMatchObject({ value: 9, occurredAt: sampled, recordedAt: received });
    expect(late.current).toEqual({ status: 'unverified', reason: 'awaiting-fresh-sensor', reading: null });
    expect(late.sensorGaps).toEqual([{ from: '2026-12-07T08:10:00+01:00', until: null }]);
    expect(late.alarms).toEqual(projectQualityJournal(validated, 'sensor-recovered').alarms);
  });

  it('counts exact redelivery once, classifies a changed payload, and keeps an attributable correction beside the original', () => {
    const original = view('range');
    const duplicate = view('duplicate');
    expect(duplicate.readings.map(reading => reading.value)).toEqual([4, 9, 9]);
    expect(duplicate).toMatchObject({ alarms: original.alarms, conflicts: [] });

    const conflict = view('conflict');
    expect(conflict.readings).toEqual(duplicate.readings);
    expect(conflict).toMatchObject({ conflicts: [{ kind: 'measurement-conflict', originalFactId: 'sim:qlt:fact:range',
      delivery: { measurementId: 'sim:qlt:measurement:range', value: 4, recordedAt: '2026-12-07T08:07:00+01:00' } }] });

    const corrected = view('correction');
    expect(corrected.readings).toEqual(duplicate.readings);
    expect(corrected).toMatchObject({ corrections: [{ originalFactId: 'sim:qlt:fact:range', value: 5, reason: 'fixture-transcription',
      sourceId: 'sim:qlt:source:fixture-review', actorId: 'sim:qlt:actor:fixture-review', occurredAt: '2026-12-07T08:13:00+01:00',
      procedure: { version: 2 } }] });
    expect(corrected.alarms[0]).toEqual(original.alarms[0]);
    expect(corrected.activeFaults.map(fault => fault.reason)).toEqual(['connection-loss', 'sensor-failure']);
    expect(corrected.current).toEqual({ status: 'unverified', reason: 'active-fault', reading: null });
  });

  it('resolves only the explicit batch, product and pinned version, including the supplied bake observation', () => {
    const pair = { batchId: 'sim:qlt:batch:P1', productId: 'sim:qlt:product:sku-a', productVersion: 1 };
    const resolved = { status: 'linked', batch: { ...pair, batchLabel: 'P1', productLabel: 'SKU A' } };
    expect(view('range').readings[1]).toMatchObject({ traceability: resolved });
    expect(view('range')).toMatchObject({ bakeObservations: [] });
    expect(view('bake')).toMatchObject({ bakeObservations: [{ traceability: resolved,
      actorId: 'sim:qlt:actor:bake-observer', sourceId: 'sim:qlt:source:bake-observer' }] });

    for (const step of ['unmapped', 'wrong-product', 'wrong-version', 'unknown-batch']) {
      expect(view(step).readings.at(-1)).toMatchObject({ traceability: { status: 'unlinked', message: 'Brak identyfikowalności' } });
    }
  });

  it('rejects non-synthetic scope, unknown fields, invalid time and broken fixture references', () => {
    const fixture = readQualityFixture();
    const changeFact = (stepId: string, patch: object) => ({ ...fixture, steps: fixture.steps.map(step => step.id === stepId
      ? { ...step, facts: [{ ...step.facts[0], ...patch }, ...step.facts.slice(1)] } : step) });
    for (const [label, invalid] of [
      ['not synthetic', { ...fixture, synthetic: false }], ['unscoped device', { ...fixture, deviceId: 'R1' }],
      ['unlisted source', changeFact('initial', { sourceId: 'sim:qlt:source:other' })],
      ['nonfinite temperature', changeFact('initial', { value: Infinity })], ['unknown field', changeFact('initial', { approved: true })],
      ['unzoned timestamp', changeFact('initial', { occurredAt: '2026-12-07T08:00:00' })],
      ['future delivery', changeFact('initial', { recordedAt: '2026-12-07T08:02:00+01:00' })],
      ['duplicate fact ID', changeFact('duplicate', { id: 'sim:qlt:fact:range' })],
      ['delivery before occurrence', changeFact('initial', { occurredAt: '2026-12-07T08:00:05+01:00' })],
      ['already recovered fault', changeFact('sensor-recovered', { faultId: 'sim:qlt:fact:connection' })],
      ['correction of a redelivery', changeFact('correction', { originalFactId: 'sim:qlt:fact:duplicate' })],
      ['correction of a future reading', changeFact('correction', { originalFactId: 'sim:qlt:fact:fresh' })],
    ]) expect(qualityFixtureSchema.safeParse(invalid).success, String(label)).toBe(false);
  });

  it('projects receipt, maintenance and linked action as separate facts, visible only through the cursor', () => {
    const fixture = readQualityFixture();
    const target = 'sim:qlt:alarm:v1-range';
    const facts: JournalFact[] = [
      { ...journalFact(1, 'acknowledge', '08:05:00'), kind: 'acknowledgment', alarmId: target },
      { ...journalFact(2, 'cleaning', '09:00:00'), kind: 'maintenance', maintenanceKind: 'cleaning', evidenceId: 'sim:qlt:evidence:cleaning' },
      { ...journalFact(3, 'repair', '10:00:00'), kind: 'maintenance', maintenanceKind: 'repair', evidenceId: null },
      { ...journalFact(4, 'corrective-action', '10:30:00'), kind: 'corrective-action', alarmId: target,
        result: 'recorded-follow-up', evidenceId: 'sim:qlt:evidence:follow-up' },
    ];
    for (const fact of facts) expect(journalFactSchema.parse(fact)).toEqual(fact);
    const before = JSON.stringify({ fixture, facts });
    const acknowledged = projectQualityJournal(fixture, 'acknowledge', facts);
    expect(acknowledged.alarms).toMatchObject([{ id: target, handling: 'acknowledged', acknowledgmentId: 'sim:qlt:journal:1', correctiveActionIds: [] }]);
    expect(acknowledged.journalEntries.map(entry => entry.kind)).toEqual(['acknowledgment']);
    expect(projectQualityJournal(fixture, 'range', facts).alarms[0]).toMatchObject({ id: target, handling: 'unacknowledged' });
    expect(projectQualityJournal(fixture, 'range', facts).journalEntries).toEqual([]);

    const later = projectQualityJournal(fixture, 'corrective-action', facts);
    expect(later.journalEntries).toMatchObject([
      { kind: 'acknowledgment', occurredAt: '2026-12-07T08:05:00+01:00' },
      { kind: 'maintenance', maintenanceKind: 'cleaning', occurredAt: '2026-12-07T09:00:00+01:00' },
      { kind: 'maintenance', maintenanceKind: 'repair', evidenceId: null, occurredAt: '2026-12-07T10:00:00+01:00' },
      { kind: 'corrective-action', recordedAt: '2026-12-07T12:00:00.123Z', actorId: 'sim:qlt:actor:operator', actorAlias: 'Operator demonstracyjny',
        traceability: { status: 'linked', batch: { batchLabel: 'P1', productLabel: 'SKU A' } } },
    ]);
    expect(later.alarms[0]).toMatchObject({ id: target, handling: 'acknowledged', correctiveActionIds: ['sim:qlt:journal:4'] });
    expect(later).toEqual(projectQualityJournal(fixture, 'corrective-action', facts));
    expect(JSON.stringify({ fixture, facts })).toBe(before);
  });

  it('records an action on an active fault without acknowledging, ending or clearing that fault', () => {
    const fixture = readQualityFixture();
    const fact: JournalFact = { ...journalFact(1, 'connection', '08:10:00'), kind: 'corrective-action',
      alarmId: 'sim:qlt:alarm:v1-connection', result: 'needs-follow-up', evidenceId: null };
    const before = projectQualityJournal(fixture, 'connection');
    const after = projectQualityJournal(fixture, 'connection', [fact]);
    expect(after.current).toEqual(before.current);
    expect(after.sensorGaps).toEqual(before.sensorGaps);
    expect(after.activeFaults).toMatchObject([{ reason: 'connection-loss', recovery: null, handling: 'unacknowledged',
      correctiveActionIds: [fact.id] }]);
    expect(after.journalEntries).toMatchObject([{ alarmId: fact.alarmId, evidenceId: null,
      traceability: { status: 'unlinked', message: 'Brak identyfikowalności' } }]);
  });

  it('rejects human facts outside the supported vocabulary or pointing at a future target', () => {
    const receipt = { ...journalFact(1, 'acknowledge', '08:05:00'), alarmId: 'sim:qlt:alarm:v1-connection', kind: 'acknowledgment' };
    expect(journalFactSchema.safeParse({ ...receipt, kind: 'approve' }).success).toBe(false);
    expect(journalFactSchema.safeParse({ ...receipt, actorId: 'external-operator' }).success).toBe(false);
    const validShape = journalFactSchema.parse(receipt);
    expect(() => projectQualityJournal(readQualityFixture(), 'connection', [validShape])).toThrow('Alarm nie jest widoczny');
  });
});
