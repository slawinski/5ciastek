import { describe, expect, it } from 'vitest';
import { parseFlowMapJson, validateFlowMapFixture } from './validation';

const id = (name: string) => `sim:map:${name}`;
const at = (minute: number) => `2026-12-04T08:${String(minute).padStart(2, '0')}:00Z`;
function fixture() {
  const event = (type: string, sequence: number, payload: object, activityRunId?: string) => ({ schemaVersion: 1, eventId: id(`e${sequence}`), scenarioId: id('scenario'), batchId: id('batch'), source: 'simulation', type, sequence, occurredAt: at(sequence), recordedAt: at(30), ...(activityRunId ? { activityRunId } : {}), payload });
  return {
    schemaVersion: 1, id: id('fixture'), scenarioId: id('scenario'), source: 'simulation', generatorVersion: 'map-v1', layoutVersion: 1, seed: 1,
    interval: { start: at(0), end: at(40), zone: 'UTC' },
    topology: { version: 1, zones: [{ id: id('zone'), label: 'Pracownia', order: 0 }], nodes: [{ id: id('a'), label: 'Ciasto', zoneId: id('zone'), kind: 'source' }, { id: id('b'), label: 'Fermentacja', zoneId: id('zone'), kind: 'stage' }], edges: [{ id: id('edge'), from: id('a'), to: id('b') }] },
    products: [{ id: id('product'), label: 'Chleb' }], recipes: [{ id: id('recipe'), label: 'Receptura v1', productId: id('product') }], shifts: [],
    batches: [{ id: id('batch'), label: 'Partia', productId: id('product'), recipeId: id('recipe'), plannedPieces: 12 }],
    parts: [{ id: id('part'), batchId: id('batch'), label: 'Ciasto', parentPartIds: Array<string>() }],
    resources: [{ id: id('oven'), label: 'Piec', kind: 'equipment', availability: [] }],
    operations: [{ id: id('phase'), batchId: id('batch'), nodeId: id('b'), label: 'Fermentacja', activityType: 'phase', kind: 'passive', requestedStart: at(2), predecessors: [], demands: [] }, { id: id('task'), batchId: id('batch'), nodeId: id('b'), label: 'Składanie', activityType: 'task', kind: 'active', parentOperationId: id('phase'), requestedStart: at(3), predecessors: [], demands: [] }],
    events: [
      event('batch_created', 1, { parts: [{ partId: id('part'), nodeId: id('a'), quantity: { value: '20', unit: 'kg' } }] }),
      event('quantity_moved', 2, { from: { partId: id('part'), nodeId: id('a') }, to: { partId: id('part'), nodeId: id('b') }, quantity: { value: '20', unit: 'kg' } }),
      event('activity_started', 3, { operationId: id('phase'), workerCount: 0 }, id('phase-run')),
      event('activity_started', 4, { operationId: id('task'), parentActivityRunId: id('phase-run'), workerCount: 1 }, id('task-run')),
      event('resource_reserved', 5, { reservationId: id('reservation'), resourceId: id('oven'), quantity: { value: '12', unit: 'piece' } }, id('task-run')),
      event('worker_count_changed', 6, { workerCount: 0 }, id('task-run')),
      event('resource_released', 7, { reservationId: id('reservation'), resourceId: id('oven') }, id('task-run')),
      event('activity_completed', 8, {}, id('task-run')),
      event('activity_completed', 9, {}, id('phase-run')),
    ],
  };
}
const parse = (input: object) => parseFlowMapJson(JSON.stringify(input));

describe('complete synthetic fixture boundary', () => {
  it('accepts phase/task/reservation history, preserves raw display and separate recording time, and qualifies missing constraints', () => {
    const result = parse(fixture());
    expect(result.success).toBe(true);
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    expect(result.fixture.events[0]).toMatchObject({ occurredAt: at(1), recordedAt: at(30), payload: { parts: [{ quantity: { value: '20000', unit: 'g', raw: { value: '20', unit: 'kg' } } }] } });
    expect(Object.isFrozen(result.fixture.events[0].payload)).toBe(true);
    expect(result.qualifications).toEqual(expect.arrayContaining([expect.objectContaining({ identity: id('oven'), code: 'missing_capacity' }), expect.objectContaining({ identity: id('phase'), code: 'missing_window' })]));
  });
  it('rejects unsupported commands, wrong authority, duplicate IDs, references and cycles atomically', () => {
    const mutations = [
      (f: ReturnType<typeof fixture>) => { f.schemaVersion = 2; },
      (f: ReturnType<typeof fixture>) => { f.events[0].type = 'event_corrected'; },
      (f: ReturnType<typeof fixture>) => { f.source = 'manual'; },
      (f: ReturnType<typeof fixture>) => { f.recipes[0].id = 'production:recipe'; },
      (f: ReturnType<typeof fixture>) => { f.events[1].sequence = 1; },
      (f: ReturnType<typeof fixture>) => { f.topology.nodes[1].id = id('a'); },
      (f: ReturnType<typeof fixture>) => { f.parts[0].parentPartIds.push(id('absent')); },
      (f: ReturnType<typeof fixture>) => { f.topology.edges.push({ id: id('cycle'), from: id('b'), to: id('a') }); },
      (f: ReturnType<typeof fixture>) => { f.operations[0].nodeId = id('absent'); },
    ];
    for (const mutate of mutations) { const input = fixture(); mutate(input); expect(parse(input)).toMatchObject({ success: false }); }
    expect(parseFlowMapJson('{"__proto__":{}}')).toMatchObject({ success: false });
    expect(parseFlowMapJson('{"nested":{"constructor":{}}}')).toMatchObject({ success: false });
  });
  it('bounds bytes/depth/UTF-8 and rejects invalid quantities, times, offsets and unknown payload fields', () => {
    expect(parseFlowMapJson(' '.repeat(1024 * 1024 + 1))).toMatchObject({ success: false });
    expect(parseFlowMapJson(new Uint8Array([0xc3, 0x28]))).toMatchObject({ success: false });
    expect(parseFlowMapJson('['.repeat(17) + '0' + ']'.repeat(17))).toMatchObject({ success: false });
    expect(parseFlowMapJson('{')).toMatchObject({ success: false });
    for (const value of ['0', '-1', '0.0000001']) {
      const input = JSON.parse(JSON.stringify(fixture())); input.events[1].payload.quantity.value = value;
      expect(parse(input)).toMatchObject({ success: false });
    }
    for (const mutation of [
      { interval: { start: at(40), end: at(0), zone: 'UTC' } },
      { interval: { start: '2026-12-04T08:00:00+25:00', end: at(40), zone: 'UTC' } },
      { interval: { start: Number.MAX_SAFE_INTEGER + 1, end: at(40), zone: 'UTC' } },
      { seed: 4294967296 },
    ]) expect(parse({ ...fixture(), ...mutation })).toMatchObject({ success: false });
    const input = JSON.parse(JSON.stringify(fixture())); input.events[5].payload.workerCount = 0.5;
    expect(parse(input)).toMatchObject({ success: false });
    input.events[5].payload = { workerCount: 0, html: '<b>not authority</b>' };
    expect(parse(input)).toMatchObject({ success: false });
  });
  it('rejects malformed activity, release, chronology and stock histories but not unknown quantity', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.events[1].payload.quantity.value = '21'; expect(parse(input)).toMatchObject({ success: false });
    input.events[1].payload.quantity.value = '20';
    input.events[7].activityRunId = id('never-started'); expect(parse(input)).toMatchObject({ success: false });
    input.events[7].activityRunId = id('task-run');
    input.events[6].payload.reservationId = id('wrong'); expect(parse(input)).toMatchObject({ success: false });
    input.events[6].payload.reservationId = id('reservation');
    input.events[2].occurredAt = at(1); expect(parse(input).success).toBe(false);
    input.events[2].occurredAt = at(2); expect(parse(input).success).toBe(true);
    delete input.events[0].payload.parts[0].quantity;
    const unknown = validateFlowMapFixture(input); expect(unknown.success).toBe(true);
    if (unknown.success) expect(unknown.qualifications.some(q => q.code === 'missing_quantity')).toBe(true);
  });
  it('retains authored capacity/availability/technology deviations as qualifications, never reschedules them', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.resources[0].capacity = { value: '10', unit: 'piece' };
    input.operations[1].requestedStart = at(5);
    const result = parse(input);
    expect(result.success).toBe(true);
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    expect(result.fixture.events[3].occurredAt).toBe(at(4));
    expect(result.qualifications.map(q => q.code)).toEqual(expect.arrayContaining(['capacity_exceeded', 'outside_availability', 'before_ready']));
  });
  it('names corrections as explicitly unsupported and rejects invalid recording offsets', () => {
    const input = fixture(); input.events[0].type = 'event_corrected';
    const result = parse(input);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors).toContainEqual({ path: '$.events.0.type', message: 'event_corrected nie jest obsługiwane w fixture v1.' });
    input.events[0].type = 'batch_created'; input.events[0].recordedAt = '2026-12-04T08:00:00+25:00';
    expect(parse(input).success).toBe(false);
  });
  it('preserves both split sources at a join, rejects missing parent input and never double-debits loss', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.topology.nodes.push({ id: id('waste'), label: 'Odpad', zoneId: id('zone'), kind: 'waste' });
    input.topology.edges.push({ id: id('waste-edge'), from: id('b'), to: id('waste') });
    input.parts.push({ id: id('left'), batchId: id('batch'), label: '12', parentPartIds: [id('part')] }, { id: id('right'), batchId: id('batch'), label: '8', parentPartIds: [id('part')] }, { id: id('join'), batchId: id('batch'), label: 'Złączenie', parentPartIds: [id('left'), id('right')] });
    input.topology.nodes.push({ id: id('join-node'), label: 'Złączenie', zoneId: id('zone'), kind: 'sink' });
    input.topology.edges.push({ id: id('join-edge'), from: id('b'), to: id('join-node') });
    const movement = input.events[1];
    input.events = [input.events[0],
      { ...movement, payload: { ...movement.payload, to: { partId: id('left'), nodeId: id('b') }, quantity: { value: '12', unit: 'kg' } } },
      { ...movement, eventId: id('split2'), sequence: 3, payload: { ...movement.payload, to: { partId: id('right'), nodeId: id('b') }, quantity: { value: '8', unit: 'kg' } } },
      { ...movement, eventId: id('join1'), sequence: 4, payload: { from: { partId: id('left'), nodeId: id('b') }, to: { partId: id('join'), nodeId: id('join-node') }, quantity: { value: '12', unit: 'kg' } } },
      { ...movement, eventId: id('join2'), sequence: 5, payload: { from: { partId: id('right'), nodeId: id('b') }, to: { partId: id('join'), nodeId: id('join-node') }, quantity: { value: '8', unit: 'kg' } } },
    ];
    expect(parse(input).success).toBe(true);
    input.events.pop(); expect(parse(input).success).toBe(false);
    const loss = JSON.parse(JSON.stringify(fixture()));
    loss.topology.nodes.push({ id: id('waste'), label: 'Odpad', zoneId: id('zone'), kind: 'waste' });
    loss.topology.edges.push({ id: id('waste-edge'), from: id('b'), to: id('waste') });
    loss.events = loss.events.slice(0, 2);
    loss.events.push({ ...loss.events[1], type: 'loss_recorded', eventId: id('loss'), sequence: 3, payload: { from: { partId: id('part'), nodeId: id('b') }, to: { partId: id('part'), nodeId: id('waste') }, quantity: { value: '0.5', unit: 'kg' }, reason: 'Próba' } });
    expect(parse(loss).success).toBe(true);
    loss.events.push({ ...loss.events[2], eventId: id('remainder'), sequence: 4, payload: { ...loss.events[2].payload, quantity: { value: '19.5', unit: 'kg' } } });
    expect(parse(loss).success).toBe(true);
    loss.events[3].payload.quantity.value = '20';
    expect(parse(loss).success).toBe(false);
  });
  it('makes worker segments half-open by occurrence order and release idempotent for exactly its owner', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.events[5].occurredAt = input.events[4].occurredAt;
    const release = { ...input.events[6], eventId: id('release-again'), sequence: 8 };
    input.events.splice(7, 0, release); input.events[8].sequence = 9; input.events[9].sequence = 10;
    expect(parse(input).success).toBe(true);
    input.events[5].payload.start = at(4); input.events[5].payload.end = at(8);
    expect(parse(input).success).toBe(false);
  });
  it('enforces bounded metadata, unknown versions and complete event-array limits', () => {
    for (const patch of [{ generatorVersion: 'future' }, { layoutVersion: 2 }]) expect(parse({ ...fixture(), ...patch }).success).toBe(false);
    const input = fixture(); input.topology.nodes[0].label = 'x'.repeat(2001); expect(parse(input).success).toBe(false);
    input.topology.nodes[0].label = '<script>alert(1)</script>'; expect(parse(input).success).toBe(true);
    input.batches[0].id = id('ą'); expect(parse(input).success).toBe(false);
    const oversized = fixture(); oversized.events = Array.from({ length: 5001 }, () => oversized.events[0]); expect(parse(oversized).success).toBe(false);
  });
  it('rejects duplicate runs, wrong reservation owners and mismatched sourced conversions', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.events[3].activityRunId = id('phase-run'); expect(parse(input).success).toBe(false);
    input.events[3].activityRunId = id('task-run'); input.events[6].activityRunId = id('phase-run'); expect(parse(input).success).toBe(false);
    input.events[6].activityRunId = id('task-run'); input.events[4].payload.resourceId = id('absent'); expect(parse(input).success).toBe(false);
    input.events[4].payload.resourceId = id('oven');
    input.resources[0].capacity = { value: '6000', unit: 'g' };
    input.events[4].payload.conversion = { from: { value: '1', unit: 'kg' }, to: { value: '500', unit: 'g' }, source: 'Przykładowy uzysk' };
    expect(parse(input).success).toBe(false);
    input.events[4].payload.conversion.from = { value: '1', unit: 'piece' }; expect(parse(input).success).toBe(true);
    delete input.resources[0].capacity; expect(parse(input).success).toBe(true);
  });
  it('rejects oversized graphs/batch lists and a 32-day interval, preserving boundary values', () => {
    expect(parse({ ...fixture(), seed: 4294967295, layoutTemplate: 'columns-v1' }).success).toBe(true);
    expect(parse({ ...fixture(), layoutTemplate: 'future' }).success).toBe(false);
    const input = fixture(); input.interval.end = '2027-01-05T08:00:00Z'; expect(parse(input).success).toBe(false);
    input.interval.end = '2027-01-04T08:00:00Z'; expect(parse(input).success).toBe(true);
    for (const [field, size] of [['nodes', 65], ['edges', 129]] as const) {
      const graph = JSON.parse(JSON.stringify(fixture())); graph.topology[field] = Array.from({ length: size }, () => graph.topology[field][0]);
      expect(parse(graph).success).toBe(false);
    }
    const batches = fixture(); batches.batches = Array.from({ length: 17 }, () => batches.batches[0]); expect(parse(batches).success).toBe(false);
  });
  it('retains authored qualifications and validates exact shared-work shares without inventing allocation', () => {
    const input = JSON.parse(JSON.stringify(fixture()));
    input.sharedWork = [{ id: id('pool'), label: 'Wspólna praca', start: at(0), end: at(30), workerCount: 1 }];
    input.operations[1].sharedWorkId = id('pool');
    input.qualifications = [{ identity: id('batch'), domain: 'materials', code: 'example_unknown', reason: 'Brak pomiaru' }];
    const result = parse(input); expect(result.success).toBe(true);
    if (result.success) expect(result.qualifications).toEqual(expect.arrayContaining([...input.qualifications, expect.objectContaining({ identity: id('pool'), code: 'missing_allocation' })]));
    input.sharedWork[0].allocations = [{ batchId: id('batch'), share: '0.5' }]; expect(parse(input).success).toBe(false);
    input.sharedWork[0].allocations[0].share = '1'; expect(parse(input).success).toBe(true);
    input.sharedWork[0].allocations.push({ batchId: id('batch'), share: '0' }); expect(parse(input).success).toBe(false);
  });
});
