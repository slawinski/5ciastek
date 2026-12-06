import type { FlowMapFixtureInput, ValidatedFlowMapFixture } from './schema';
import { validateFlowMapFixture } from './validation';

export type FlowMapScenario = 'A' | 'B' | 'C' | 'D';
export const FLOW_MAP_SCENARIOS: readonly FlowMapScenario[] = ['A', 'B', 'C', 'D'];
export const FLOW_MAP_GENERATOR_VERSION = 'map-v1';
const id = (name: string) => `sim:map:${name}`;
const at = (minute: number) => new Date(Date.parse('2026-12-04T08:00:00Z') + minute * 60000).toISOString();
const interval = (start: number, end: number) => ({ start: at(start), end: at(end), zone: 'UTC' });
const piece = (value: string) => ({ value, unit: 'piece' as const });

/** map-v1: Numerical Recipes uint32 LCG; zero is a valid seed, never a fallback. */
export function mapRandomSequence(seed: number, count: number): number[] {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isInteger(count) || count < 0) throw Error('Niepoprawny seed lub liczba próbek.');
  const result: number[] = []; let state = seed;
  for (let i = 0; i < count; i++) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; result.push(state); }
  return result;
}

type InputEvent = FlowMapFixtureInput['events'][number];
type EventBody = InputEvent extends infer E ? E extends InputEvent ? Omit<E, 'schemaVersion' | 'eventId' | 'scenarioId' | 'source' | 'sequence' | 'occurredAt' | 'recordedAt'> : never : never;

/** Produces raw, exportable input, including ALL materialized events. No import regeneration. */
export function createFlowMapFixtureInput(scenario: FlowMapScenario, seed = 1): FlowMapFixtureInput {
  if (!FLOW_MAP_SCENARIOS.includes(scenario)) throw Error('Nieobsługiwany scenariusz.');
  const offset = (mapRandomSequence(seed, 1)[0] % 3 + 2) % 3;
  const stages = [
    ['flour', 'Mąka', 'source'], ['water', 'Woda', 'source'], ['mix', 'Mieszanie', 'stage'], ['autolyse', 'Autoliza', 'stage'],
    ['ferment', 'Fermentacja', 'stage'], ['divide', 'Dzielenie', 'stage'], ['shape', 'Formowanie', 'stage'], ['proof', 'Garowanie', 'stage'],
    ['oven', 'Piec', 'stage'], ['cool', 'Chłodzenie', 'stage'], ['shop', 'Sklep', 'sink'], ['waste', 'Odpad', 'waste'],
  ] as const;
  const links = [['flour', 'mix'], ['water', 'mix'], ['mix', 'autolyse'], ['autolyse', 'ferment'], ['ferment', 'divide'], ['divide', 'shape'], ['shape', 'proof'], ['proof', 'oven'], ['oven', 'cool'], ['cool', 'shop'], ['cool', 'waste'], ['mix', 'waste'], ['mix', 'shop']];
  const f: FlowMapFixtureInput = {
    schemaVersion: 1, id: id(`${scenario}:fixture`), scenarioId: id(`${scenario}:scenario`), source: 'simulation', generatorVersion: 'map-v1', layoutVersion: 1, seed,
    interval: interval(0, 360),
    topology: { version: 1, zones: ['Surowce', 'Pracownia', 'Wypiek', 'Wydanie'].map((label, order) => ({ id: id(`zone:${order}`), label, order })),
      nodes: stages.map(([name, label, kind], i) => ({ id: id(name), label, kind, zoneId: id(`zone:${i < 2 ? 0 : i < 8 ? 1 : i < 10 ? 2 : 3}`) })),
      edges: links.map(([from, to], i) => ({ id: id(`edge:${i}`), from: id(from), to: id(to) })) },
    products: [{ id: id('product'), label: 'Chleb — przykład' }], recipes: [{ id: id('recipe'), productId: id('product'), label: 'Receptura v1 — przykład' }],
    shifts: [{ id: id('shift'), label: 'Zmiana przykładowa', start: at(0), end: at(360) }],
    batches: [], parts: [], resources: [], operations: [], events: [],
  };
  const drafts: { minute: number; body: EventBody }[] = [];
  const emit = (minute: number, body: EventBody) => drafts.push({ minute, body });
  const batch = (index: number) => {
    const batchId = id(`${scenario}:batch:${index}`);
    f.batches.push({ id: batchId, productId: id('product'), recipeId: id('recipe'), shiftId: id('shift'), label: `Partia ${index + 1} — ${scenario}`, plannedPieces: scenario === 'B' ? 12 : 20 });
    return batchId;
  };
  const part = (name: string, batchId: string, parents: string[] = []) => { const partId = id(name); f.parts.push({ id: partId, batchId, label: name, parentPartIds: parents }); return partId; };
  const operation = (name: string, batchId: string, node: string, start: number, end: number, kind: 'active' | 'passive' = 'active', extra: Partial<FlowMapFixtureInput['operations'][number]> = {}) => {
    const operationId = id(name); const activityRunId = id(`${name}:run`);
    f.operations.push({ id: operationId, label: `${name} — czas przykładowy`, batchId, nodeId: id(node), activityType: kind === 'passive' ? 'phase' : 'task', kind, predecessors: [], requestedStart: at(start), expectedDurationMinutes: String(end - start), workerCount: kind === 'passive' ? 0 : 1, demands: [], ...extra });
    emit(start, { type: 'activity_started', batchId, activityRunId, payload: { operationId, ...(extra.parentOperationId ? { parentActivityRunId: id(`${extra.parentOperationId.slice(8)}:run`) } : {}) } });
    emit(end, { type: 'activity_completed', batchId, activityRunId, payload: {} });
    return activityRunId;
  };
  const move = (minute: number, batchId: string, fromPart: string, from: string, toPart: string, to: string, value: string, unit: 'piece' | 'kg' = 'piece', loss = false) => {
    const payload = { from: { partId: fromPart, nodeId: id(from) }, to: { partId: toPart, nodeId: id(to) }, quantity: { value, unit } };
    emit(minute, loss ? { type: 'loss_recorded', batchId, payload: { ...payload, reason: 'Przykładowa strata przy obróbce' } } : { type: 'quantity_moved', batchId, payload });
  };
  if (scenario === 'A') {
    for (let i = 0; i < 2; i++) {
      const b = batch(i); const prefix = `A:${i}`; const flour = part(`${prefix}:flour`, b); const water = part(`${prefix}:water`, b);
      const joined = part(`${prefix}:joined`, b, [flour, water]); const split12 = part(`${prefix}:split12`, b, [joined]); const split8 = part(`${prefix}:split8`, b, [joined]); const rejoined = part(`${prefix}:rejoined`, b, [split12, split8]);
      emit(i * 5 + offset, { type: 'batch_created', batchId: b, payload: { parts: [{ partId: flour, nodeId: id('flour'), quantity: piece('12') }, { partId: water, nodeId: id('water'), quantity: piece('8') }] } });
      move(10 + offset, b, flour, 'flour', joined, 'mix', '12'); move(10 + offset, b, water, 'water', joined, 'mix', '8');
      move(40 + offset, b, joined, 'mix', split12, 'autolyse', '12'); move(40 + offset, b, joined, 'mix', split8, 'autolyse', '8');
      move(60 + offset, b, split12, 'autolyse', rejoined, 'ferment', '12'); move(60 + offset, b, split8, 'autolyse', rejoined, 'ferment', '8');
      const route = ['ferment', 'divide', 'shape', 'proof', 'oven', 'cool', 'shop'];
      for (let j = 0; j < route.length - 1; j++) move(100 + j * 30 + offset, b, rejoined, route[j], rejoined, route[j + 1], '20');
      operation(`${prefix}:mix`, b, 'mix', 10 + offset, 40 + offset, 'active', { sharedWorkId: id('A:pool') });
      const work = ['autolyse', 'ferment', 'divide', 'shape', 'proof', 'oven', 'cool'];
      const starts = [40, 60, 100, 130, 160, 190, 220]; const ends = [60, 100, 130, 160, 190, 220, 250];
      work.forEach((node, j) => operation(`${prefix}:${node}`, b, node, starts[j] + offset, ends[j] + offset, ['autolyse', 'ferment', 'proof', 'cool'].includes(node) ? 'passive' : 'active'));
    }
    f.sharedWork = [{ id: id('A:pool'), label: 'Wspólne mieszanie — jeden nakład', start: at(10 + offset), end: at(40 + offset), workerCount: 1, allocations: f.batches.map(b => ({ batchId: b.id, share: '0.5' })) }];
  } else if (scenario === 'B') {
    f.resources.push({ id: id('B:oven'), label: 'Wspólny piec 20 szt.', kind: 'equipment', capacity: piece('20'), availability: [interval(0, 360)] });
    for (let i = 0; i < 2; i++) {
      const b = batch(i); const p = part(`B:${i}:part`, b);
      emit(i * 5 + offset, { type: 'batch_created', batchId: b, payload: { parts: [{ partId: p, nodeId: id('proof'), quantity: piece('12') }] } });
      const start = 30 + i * 30 + offset; const end = start + 30;
      const run = operation(`B:${i}:bake`, b, 'oven', start, end, 'active', { requestedStart: at(30 + offset), demands: [{ resourceId: id('B:oven'), quantity: piece('12') }] });
      emit(start, { type: 'resource_reserved', batchId: b, activityRunId: run, payload: { reservationId: id(`B:${i}:reservation`), resourceId: id('B:oven'), quantity: piece('12') } });
      emit(end, { type: 'resource_released', batchId: b, activityRunId: run, payload: { reservationId: id(`B:${i}:reservation`), resourceId: id('B:oven') } });
      move(start, b, p, 'proof', p, 'oven', '12'); move(end, b, p, 'oven', p, 'cool', '12');
    }
  } else if (scenario === 'C') {
    const b = batch(0); const p = part('C:part', b);
    emit(offset, { type: 'batch_created', batchId: b, payload: { parts: [{ partId: p, nodeId: id('flour'), quantity: { value: '20', unit: 'kg' } }] } });
    move(10 + offset, b, p, 'flour', p, 'mix', '20', 'kg');
    move(20 + offset, b, p, 'mix', p, 'waste', '0.5', 'kg', true);
    move(30 + offset, b, p, 'mix', p, 'shop', '19.5', 'kg');
  } else {
    const b = batch(0); const p = part('D:part', b);
    f.resources.push({ id: id('D:baker'), label: 'Piekarz — dostępność, nie obecność', kind: 'role', capacity: { value: '1', unit: 'person' }, availability: [interval(0, 90 + offset), interval(180 + offset, 360)] });
    emit(offset, { type: 'batch_created', batchId: b, payload: { parts: [{ partId: p, nodeId: id('ferment'), quantity: { value: '20', unit: 'kg' } }] } });
    operation('D:phase', b, 'ferment', offset, 240 + offset, 'passive');
    operation('D:fold', b, 'ferment', 60 + offset, 65 + offset, 'active', { parentOperationId: id('D:phase') });
    const run = operation('D:shape', b, 'shape', 180 + offset, 210 + offset, 'active', { requestedStart: at(90 + offset), demands: [{ resourceId: id('D:baker'), quantity: { value: '1', unit: 'person' } }] });
    emit(190 + offset, { type: 'worker_count_changed', batchId: b, activityRunId: run, payload: { workerCount: 2 } });
  }
  drafts.sort((a, b) => a.minute - b.minute);
  f.events = drafts.map(({ minute, body }, i) => ({ schemaVersion: 1, eventId: id(`${scenario}:event:${i + 1}`), scenarioId: f.scenarioId, source: 'simulation', occurredAt: at(minute), recordedAt: at(400 + i), sequence: i + 1, ...body }));
  return f;
}

export function createFlowMapFixture(scenario: FlowMapScenario, seed = 1): ValidatedFlowMapFixture {
  const result = validateFlowMapFixture(createFlowMapFixtureInput(scenario, seed));
  if (!result.success) throw Error(`Niepoprawny przykład ${scenario}: ${JSON.stringify(result.errors)}`);
  return result.fixture;
}
