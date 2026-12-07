import 'server-only';

import { QUALITY_DEVICE, QUALITY_MANUAL_SOURCE, QUALITY_PROCEDURE, QUALITY_REVISION, QUALITY_SENSOR,
  qualityFixtureSchema, type QualityFixture, type SensorFact, type SourceFact } from './schema';

const at = (time: string) => `2026-12-07T${time}+01:00`;
const procedureRef = { id: QUALITY_PROCEDURE, version: 2 } as const;
const batchRef = { batchId: 'sim:qlt:batch:P1', productId: 'sim:qlt:product:sku-a', productVersion: 1 };
const times = (id: string, time: string, recorded = time) => ({
  id: `sim:qlt:fact:${id}`, occurredAt: at(time), recordedAt: at(recorded),
});
const sensor = (id: string, time: string, value: number, extra: Partial<SensorFact> = {}): SensorFact => ({
  ...times(id, time), kind: 'sensor', sourceId: QUALITY_SENSOR, measurementId: `sim:qlt:measurement:${id}`,
  value, unit: '°C', quality: 'valid', procedureRef, batchRef, ...extra,
});
const step = (id: string, time: string, ...facts: SourceFact[]) => ({ id, at: at(time), facts });
const range = sensor('range', '08:03:00', 9);

const fixture = {
  schemaVersion: 1, synthetic: true, revision: QUALITY_REVISION, deviceId: QUALITY_DEVICE, timeZone: 'Europe/Warsaw',
  procedure: { ...procedureRef, synthetic: true, scopeId: 'sim:qlt:scope:R1', min: 2, max: 6 },
  batches: [{ ...batchRef, batchLabel: 'P1', productLabel: 'SKU A' }],
  steps: [
    step('missing', '07:59:00'),
    step('initial', '08:00:04', sensor('initial', '08:00:00', 4, { recordedAt: at('08:00:04') })),
    step('range', '08:03:00', range),
    step('unmapped', '08:04:00', sensor('unmapped', '08:04:00', 9, { procedureRef: null, batchRef: null })),
    step('acknowledge', '08:05:00'),
    step('duplicate', '08:06:00', { ...range, ...times('duplicate', '08:03:00', '08:06:00') }),
    step('conflict', '08:07:00', { ...range, ...times('conflict', '08:03:00', '08:07:00'), value: 4 }),
    step('connection', '08:10:00', { ...times('connection', '08:10:00'), kind: 'fault-start', sourceId: QUALITY_SENSOR, reason: 'connection-loss' }),
    step('overlap', '08:12:00', { ...times('sensor', '08:12:00'), kind: 'fault-start', sourceId: QUALITY_SENSOR, reason: 'sensor-failure' }),
    step('correction', '08:13:00', { ...times('correction', '08:13:00'), kind: 'correction', originalFactId: range.id, value: 5, unit: '°C',
      sourceId: 'sim:qlt:source:fixture-review', actorId: 'sim:qlt:actor:fixture-review', reason: 'fixture-transcription' }),
    step('manual', '08:15:00', { ...times('manual', '08:15:00'), kind: 'manual', sourceId: QUALITY_MANUAL_SOURCE, value: 5, unit: '°C', procedureRef, batchRef: null }),
    step('connection-recovered', '08:20:00', { ...times('connection-end', '08:20:00'), kind: 'fault-recovery', faultId: 'sim:qlt:fact:connection' }),
    step('sensor-recovered', '08:22:00', { ...times('sensor-end', '08:22:00'), kind: 'fault-recovery', faultId: 'sim:qlt:fact:sensor' }),
    step('fresh', '08:24:00', sensor('fresh', '08:24:00', 5)),
    step('invalid', '08:26:00',
      { ...times('calibration', '08:26:00'), kind: 'fault-start', sourceId: QUALITY_SENSOR, reason: 'invalid-measurement-calibration' },
      sensor('invalid', '08:26:00', 4, { quality: 'invalid' })),
    step('calibration-recovered', '08:28:00', { ...times('calibration-end', '08:28:00'), kind: 'fault-recovery', faultId: 'sim:qlt:fact:calibration' }),
    step('bake', '08:30:00', { ...times('bake', '08:29:00', '08:30:00'), kind: 'bake', procedureRef, batchRef,
      actorId: 'sim:qlt:actor:bake-observer', sourceId: 'sim:qlt:source:bake-observer', observation: 'example-crust-observation' }),
    step('wrong-product', '08:32:00', sensor('wrong-product', '08:32:00', 4, { batchRef: { ...batchRef, productId: 'sim:qlt:product:sku-b' } })),
    step('wrong-version', '08:33:00', sensor('wrong-version', '08:33:00', 4, { batchRef: { ...batchRef, productVersion: 2 } })),
    step('unknown-batch', '08:34:00', sensor('unknown-batch', '08:34:00', 4, { batchRef: { ...batchRef, batchId: 'sim:qlt:batch:unknown' } })),
    step('cleaning', '09:00:00'),
    step('repair', '10:00:00'),
    step('corrective-action', '10:30:00'),
  ],
} satisfies QualityFixture;

export function readQualityFixture(): QualityFixture {
  return qualityFixtureSchema.parse(fixture);
}
