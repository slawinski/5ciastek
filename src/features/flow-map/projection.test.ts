import { describe, expect, it } from 'vitest';
import { createFlowMapFixture, createFlowMapFixtureInput } from './fixtures';
import { projectFlowMap } from './projection';
import { validateFlowMapFixture } from './validation';
import type { FlowMapFixtureInput } from './schema';

const id = (s: string) => `sim:map:${s}`;
function checked(input: FlowMapFixtureInput) {
  const result = validateFlowMapFixture(input);
  if (!result.success) throw Error(JSON.stringify(result.errors));
  return result.fixture;
}
const at = (minute: number) => new Date(Date.parse('2026-12-04T08:00:00Z') + minute * 60000).toISOString();

describe('prefix replay owns facts, never scheduling or geometry', () => {
  it('conserves C exactly, including known zero and a single loss debit/cue', () => {
    const f = createFlowMapFixture('C', 0);
    const p = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    expect(p.balances.filter(b => b.quantity?.value !== '0').map(b => [b.nodeId, b.quantity?.value, b.quantity?.unit])).toEqual([[id('waste'), '500', 'g'], [id('shop'), '19500', 'g']]);
    expect(p.balances.find(b => b.nodeId === id('flour'))?.quantity?.value).toBe('0');
    expect(p.transfers.filter(t => t.type === 'loss_recorded')).toHaveLength(1);
    expect(p.transfers.every(t => t.ratePerHour === null)).toBe(true);
    expect(projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end })).toEqual(p);
  });
  it('uses cursor, not asOf alone, when stepping tied events', () => {
    const f = createFlowMapFixture('A', 0);
    const p = projectFlowMap(f, { cursor: 1, asOf: f.events[0].occurredAt });
    expect(p.batches.filter(b => b.created)).toHaveLength(1);
    expect(p.transfers).toHaveLength(0);
    expect(() => projectFlowMap(f, { cursor: 3, asOf: f.interval.start })).toThrow();
    expect(() => projectFlowMap(f, { cursor: f.events.length + 1, asOf: f.interval.end })).toThrow();
  });
  it('retains both split and join sources and the independent 12/8 result', () => {
    const f = createFlowMapFixture('A', 0);
    const p = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    expect(p.balances.find(b => b.partId === id('A:0:split12') && b.nodeId === id('autolyse'))?.quantity?.value).toBe('0');
    expect(p.transfers.filter(t => t.to.partId === id('A:0:rejoined') && t.from.partId !== t.to.partId).map(t => t.quantity.value)).toEqual(['12', '8']);
    expect(p.balances.find(b => b.partId === id('A:0:rejoined') && b.nodeId === id('shop'))).toMatchObject({ quantity: { value: '20', unit: 'piece' }, parentPartIds: [id('A:0:split12'), id('A:0:split8')] });
  });
  it('shows B waiting with serialized explicit occupancy and independently qualified technology', () => {
    const f = createFlowMapFixture('B', 0);
    const cursor = f.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(at(45))).length;
    const p = projectFlowMap(f, { cursor, asOf: at(45) });
    expect(p.activities.find(a => a.operationId === id('B:1:bake'))).toMatchObject({ status: 'waiting', reasons: ['resource_busy'] });
    expect(p.reservations.filter(r => r.releasedAt === null)).toHaveLength(1);
    expect(p.reservations[0].quantity?.value).toBe('12');
    const raw = createFlowMapFixtureInput('B', 0); delete raw.resources[0].capacity;
    const unknown = projectFlowMap(checked(raw), { cursor, asOf: at(45) });
    expect(unknown.qualifications.some(q => q.code === 'missing_capacity')).toBe(true);
    expect(unknown.qualifications.some(q => q.code === 'missing_window')).toBe(true);
  });
  it('keeps D passive for four hours, nested fold labor and an explicit workforce gap', () => {
    const f = createFlowMapFixture('D', 0);
    const cursor = f.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(at(120))).length;
    const p = projectFlowMap(f, { cursor, asOf: at(120) });
    expect(p.activities.find(a => a.operationId === id('D:phase'))).toMatchObject({ status: 'active', elapsedMinutes: '120', remainingEstimatedMinutes: '120', personMinutes: '0' });
    expect(p.activities.find(a => a.operationId === id('D:fold'))).toMatchObject({ status: 'complete', personMinutes: '5' });
    expect(p.activities.find(a => a.operationId === id('D:shape'))).toMatchObject({ status: 'waiting', reasons: ['outside_availability'] });
    expect(p.transfers).toHaveLength(0); expect(p.reservations).toHaveLength(0);
    const end = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    expect(end.activities.find(a => a.operationId === id('D:phase'))?.elapsedMinutes).toBe('240');
    expect(end.activities.find(a => a.operationId === id('D:shape'))?.personMinutes).toBe('50');
  });
  it('counts shared 30 minutes once, allocates 15+15, and leaves missing allocation unreconciled', () => {
    const f = createFlowMapFixture('A', 0);
    const p = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    expect(p.sharedWork[0]).toMatchObject({ personMinutes: '30', reconciled: true, allocations: [{ personMinutes: '15' }, { personMinutes: '15' }] });
    expect(p.uniquePeople).toBeNull(); expect(p.exactCost).toBeNull();
    const raw = createFlowMapFixtureInput('A', 0); delete raw.sharedWork![0].allocations;
    const missing = projectFlowMap(checked(raw), { cursor: f.events.length, asOf: f.interval.end });
    expect(missing.sharedWork[0]).toMatchObject({ personMinutes: '30', reconciled: false, allocations: [] });
  });
  it('does not leak future deviations, keeps late recording separate, and never invents stock', () => {
    const raw = createFlowMapFixtureInput('D', 0);
    raw.operations.find(o => o.id === id('D:shape'))!.readyBy = at(190);
    raw.qualifications = [{ identity: id('D:shape'), domain: 'technology', code: 'deadline_missed', reason: 'Jawnie opisane odchylenie w późniejszym fakcie.' }];
    const f = checked(raw);
    const early = projectFlowMap(f, { cursor: 1, asOf: at(0), lastSourceReadAt: at(300) });
    expect(early.qualifications.some(q => q.code === 'deadline_missed')).toBe(false);
    expect(early.provenance.lastSourceReadAt).toBe(at(300));
    const final = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    expect(final.qualifications.some(q => q.code === 'deadline_missed')).toBe(true);
  });
  it('distinguishes missing quantities/duration from known zero and does not infer occupancy', () => {
    const raw = createFlowMapFixtureInput('D', 0);
    const opening = raw.events[0];
    if (opening.type !== 'batch_created') throw Error('Expected opening');
    delete opening.payload.parts[0].quantity;
    delete raw.operations[0].expectedDurationMinutes;
    const f = checked(raw);
    const p = projectFlowMap(f, { cursor: 2, asOf: at(30) });
    expect(p.balances[0].quantity).toBeNull();
    expect(p.activities[0]).toMatchObject({ elapsedMinutes: '30', remainingEstimatedMinutes: null, personMinutes: '0' });
    expect(p.transfers).toEqual([]); expect(p.reservations).toEqual([]);
    const known = projectFlowMap(createFlowMapFixture('D', 0), { cursor: 2, asOf: at(30) });
    expect(known.balances[0].quantity).toEqual({ value: '20000', unit: 'g' });
    expect(known.activities[0].remainingEstimatedMinutes).toBe('210');
  });
  it('qualifies unit conversion separately from capacity and never infers kg to pieces', () => {
    const raw = createFlowMapFixtureInput('B', 0);
    raw.resources[0].capacity = { value: '20', unit: 'kg' };
    const f = checked(raw);
    const p = projectFlowMap(f, { cursor: 2, asOf: at(45) });
    expect(p.qualifications.some(q => q.code === 'missing_conversion')).toBe(true);
    expect(p.activities.every(a => a.status === 'unknown')).toBe(true);
    expect(p.reservations).toHaveLength(0);
  });
  it('qualifies only an observed reservation deviation, not future history or the fixture end', () => {
    const raw = createFlowMapFixtureInput('B', 0);
    raw.resources[0].availability = [{ start: at(0), end: at(50), zone: 'UTC' }];
    raw.resources[0].capacity = { value: '10', unit: 'piece' };
    const f = checked(raw);
    const p = projectFlowMap(f, { cursor: 2, asOf: at(20) });
    expect(p.qualifications.some(q => q.code === 'capacity_exceeded' || q.code === 'outside_availability')).toBe(false);
    const during = projectFlowMap(f, { cursor: f.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(at(45))).length, asOf: at(45) });
    expect(during.qualifications.some(q => q.code === 'capacity_exceeded')).toBe(true);
    expect(during.qualifications.some(q => q.code === 'outside_availability')).toBe(false);
    const after = projectFlowMap(f, { cursor: during.cursor, asOf: at(55) });
    expect(after.qualifications.some(q => q.code === 'outside_availability')).toBe(true);
  });
  it('checks D labor and phase/task boundaries against an independent oracle at every prefix', () => {
    const f = createFlowMapFixture('D', 0);
    const expected = [
      [null, null, null], [null, null, null], ['0', null, null], ['0', '0', null],
      ['0', '5', null], ['0', '5', '0'], ['0', '5', '10'], ['0', '5', '50'], ['0', '5', '50'],
    ];
    expect(f.events).toHaveLength(8);
    for (let cursor = 0; cursor <= f.events.length; cursor++) {
      const p = projectFlowMap(f, { cursor, asOf: cursor ? f.events[cursor - 1].occurredAt : at(0) });
      expect(p.activities.map(a => a.personMinutes)).toEqual(expected[cursor]);
      expect(p.transfers).toEqual([]); expect(p.reservations).toEqual([]);
      if (cursor >= 2 && cursor < 8) expect(p.activities[0].completedAt).toBeNull();
    }
  });
  it('keeps the other batch unchanged at tied steps, and checks every A prefix allocation independently', () => {
    const f = createFlowMapFixture('A', 0);
    const firstMix = f.events.findIndex(e => e.type === 'activity_started');
    const time = f.events[firstMix].occurredAt;
    const before = projectFlowMap(f, { cursor: firstMix, asOf: time });
    const after = projectFlowMap(f, { cursor: firstMix + 1, asOf: time });
    const otherBatch = f.batches[1].id;
    expect(after.activities.filter(a => a.batchId === otherBatch)).toEqual(before.activities.filter(a => a.batchId === otherBatch));
    expect(after.balances.filter(a => a.batchId === otherBatch)).toEqual(before.balances.filter(a => a.batchId === otherBatch));
    for (let cursor = 0; cursor <= f.events.length; cursor++) {
      const asOf = cursor ? f.events[cursor - 1].occurredAt : at(0);
      const elapsed = Math.max(0, Math.min(30, (Date.parse(asOf) - Date.parse(at(10))) / 60000));
      const p = projectFlowMap(f, { cursor, asOf });
      expect(p.sharedWork[0].personMinutes).toBe(String(elapsed));
      expect(p.sharedWork[0].allocations.map(a => a.personMinutes)).toEqual([String(elapsed / 2), String(elapsed / 2)]);
    }
  });
});

it('matches a separately authored synthetic manual ledger at EVERY prefix against independent balances', () => {
  // This is a test adapter, NOT an additional public import source. No production IDs.
  const raw: FlowMapFixtureInput = {
    schemaVersion: 1, id: id('C:fixture'), scenarioId: id('C:scenario'), source: 'simulation', generatorVersion: 'map-v1', layoutVersion: 1, seed: 0,
    interval: { start: at(0), end: at(360), zone: 'UTC' },
    topology: { version: 1, zones: [{ id: id('zone'), label: 'Przykład', order: 0 }], nodes: [
      { id: id('flour'), label: 'Mąka', zoneId: id('zone'), kind: 'source' }, { id: id('mix'), label: 'Mieszanie', zoneId: id('zone'), kind: 'stage' },
      { id: id('waste'), label: 'Odpad', zoneId: id('zone'), kind: 'waste' }, { id: id('shop'), label: 'Sklep', zoneId: id('zone'), kind: 'sink' },
    ], edges: [['flour', 'mix'], ['mix', 'waste'], ['mix', 'shop']].map(([from, to], i) => ({ id: id(`manual-edge:${i}`), from: id(from), to: id(to) })) },
    products: [{ id: id('product'), label: 'Chleb — przykład' }], recipes: [{ id: id('recipe'), productId: id('product'), label: 'Receptura v1 — przykład' }],
    shifts: [{ id: id('shift'), label: 'Zmiana przykładowa', start: at(0), end: at(360) }],
    batches: [{ id: id('C:batch:0'), label: 'Partia 1 — C', productId: id('product'), recipeId: id('recipe'), plannedPieces: 20, shiftId: id('shift') }],
    parts: [{ id: id('C:part'), label: 'C:part', batchId: id('C:batch:0'), parentPartIds: [] }], resources: [], operations: [],
    events: [
      { type: 'batch_created' as const, payload: { parts: [{ partId: id('C:part'), nodeId: id('flour'), quantity: { value: '20', unit: 'kg' as const } }] } },
      { type: 'quantity_moved' as const, payload: { from: { partId: id('C:part'), nodeId: id('flour') }, to: { partId: id('C:part'), nodeId: id('mix') }, quantity: { value: '20', unit: 'kg' as const } } },
      { type: 'loss_recorded' as const, payload: { from: { partId: id('C:part'), nodeId: id('mix') }, to: { partId: id('C:part'), nodeId: id('waste') }, quantity: { value: '0.5', unit: 'kg' as const }, reason: 'Przykładowa strata przy obróbce' } },
      { type: 'quantity_moved' as const, payload: { from: { partId: id('C:part'), nodeId: id('mix') }, to: { partId: id('C:part'), nodeId: id('shop') }, quantity: { value: '19.5', unit: 'kg' as const } } },
    ].map((body, i) => ({ schemaVersion: 1, eventId: id(`C:event:${i + 1}`), scenarioId: id('C:scenario'), batchId: id('C:batch:0'), source: 'simulation', sequence: i + 1, occurredAt: at(i * 10), recordedAt: at(900 - i), ...body })),
  };
  const manualText = JSON.stringify(raw).replaceAll('sim:map:', 'sim:map:manual:').replaceAll('"simulation"', '"manual"');
  const manualNormalized = checked(JSON.parse(manualText.replaceAll('sim:map:manual:', 'sim:map:').replaceAll('"manual"', '"simulation"')));
  const simulation = createFlowMapFixture('C', 0);
  const expected = [[], [['flour', '20000']], [['flour', '0'], ['mix', '20000']], [['flour', '0'], ['mix', '19500'], ['waste', '500']], [['flour', '0'], ['mix', '0'], ['waste', '500'], ['shop', '19500']]];
  for (let cursor = 0; cursor <= 4; cursor++) {
    const options = { cursor, asOf: at(Math.max(0, cursor - 1) * 10) };
    const a = projectFlowMap(simulation, options); const b = projectFlowMap(manualNormalized, options);
    expect(a.balances.map(row => [row.nodeId.slice(8), row.quantity?.value])).toEqual(expected[cursor]);
    for (const field of ['balances', 'activities', 'batches', 'transfers', 'sharedWork', 'qualifications'] as const) expect(a[field]).toEqual(b[field]);
    if (cursor) expect(b.provenance.events.map(e => e.recordedAt)).not.toEqual(a.provenance.events.map(e => e.recordedAt));
  }
});

it('matches a separately authored manual shared-work ledger at every A prefix, without doubling labor', () => {
  const manual: FlowMapFixtureInput = {
    schemaVersion: 1, id: id('manual-labor-fixture'), scenarioId: id('A:scenario'), source: 'simulation', generatorVersion: 'map-v1', layoutVersion: 1, seed: 0,
    interval: { start: at(0), end: at(360), zone: 'UTC' },
    topology: { version: 1, zones: [{ id: id('manual-zone'), label: 'Pracownia', order: 0 }], nodes: [{ id: id('mix'), label: 'Mieszanie', zoneId: id('manual-zone'), kind: 'stage' }], edges: [] },
    products: [{ id: id('product'), label: 'Chleb — przykład' }], recipes: [{ id: id('recipe'), productId: id('product'), label: 'Receptura v1 — przykład' }], shifts: [],
    batches: [0, 1].map(i => ({ id: id(`A:batch:${i}`), label: `Partia ${i + 1} — A`, productId: id('product'), recipeId: id('recipe') })),
    parts: [], resources: [],
    operations: [0, 1].map(i => ({ id: id(`A:${i}:mix`), label: `A:${i}:mix — czas przykładowy`, batchId: id(`A:batch:${i}`), nodeId: id('mix'), activityType: 'task', kind: 'active', predecessors: [], requestedStart: at(10), expectedDurationMinutes: '30', workerCount: 1, demands: [], sharedWorkId: id('A:pool') })),
    sharedWork: [{ id: id('A:pool'), label: 'Wspólne mieszanie — jeden nakład', start: at(10), end: at(40), workerCount: 1, allocations: [{ batchId: id('A:batch:0'), share: '0.5' }, { batchId: id('A:batch:1'), share: '0.5' }] }],
    events: [],
  };
  for (const [sequence, minute, batch, type] of [
    [1, 0, 0, 'batch_created'], [2, 5, 1, 'batch_created'], [3, 10, 0, 'activity_started'], [4, 10, 1, 'activity_started'], [5, 40, 0, 'activity_completed'], [6, 40, 1, 'activity_completed'],
  ] as const) {
    const envelope = { schemaVersion: 1 as const, eventId: id(`manual-labor-event:${sequence}`), scenarioId: id('A:scenario'), batchId: id(`A:batch:${batch}`), source: 'simulation' as const, occurredAt: at(minute), recordedAt: at(999 - sequence), sequence };
    if (type === 'batch_created') manual.events.push({ ...envelope, type, payload: { parts: [] } });
    else if (type === 'activity_started') manual.events.push({ ...envelope, type, activityRunId: id(`A:${batch}:mix:run`), payload: { operationId: id(`A:${batch}:mix`) } });
    else manual.events.push({ ...envelope, type, activityRunId: id(`A:${batch}:mix:run`), payload: {} });
  }
  // The recorder's different synthetic IDs/source/late entry are normalized only here.
  const recorded = JSON.stringify(manual).replaceAll('sim:map:', 'sim:map:manual:').replaceAll('"simulation"', '"manual"');
  const normalized = checked(JSON.parse(recorded.replaceAll('sim:map:manual:', 'sim:map:').replaceAll('"manual"', '"simulation"')));
  const simulation = createFlowMapFixture('A', 0);
  for (let cursor = 0; cursor <= simulation.events.length; cursor++) {
    const prefix = simulation.events.slice(0, cursor);
    const asOf = prefix.at(-1)?.occurredAt ?? at(0);
    const manualCursor = prefix.filter(e => e.type === 'batch_created' || ('activityRunId' in e && e.activityRunId.endsWith(':mix:run'))).length;
    const a = projectFlowMap(simulation, { cursor, asOf });
    const b = projectFlowMap(normalized, { cursor: manualCursor, asOf });
    expect(a.activities.filter(row => row.nodeId === id('mix'))).toEqual(b.activities);
    expect(a.sharedWork).toEqual(b.sharedWork);
    const expectedMinutes = Math.max(0, Math.min(30, (Date.parse(asOf) - Date.parse(at(10))) / 60000));
    expect(b.sharedWork[0].personMinutes).toBe(String(expectedMinutes));
    expect(b.sharedWork[0].allocations.map(row => row.personMinutes)).toEqual([String(expectedMinutes / 2), String(expectedMinutes / 2)]);
  }
});
