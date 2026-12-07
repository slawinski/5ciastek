import { expect, it } from 'vitest';
import { getSchedulerFixture, schedulerFixtureIds } from './fixtures';
import { compileSchedulerModel } from './model';

const basic = () => {
  const fixture = getSchedulerFixture('basic');
  if (!fixture) throw new Error('Missing bundled basic fixture');
  return fixture;
};

it('projects exact PLN/WRK revisions and recipe publications without optional adapters', () => {
  const result = compileSchedulerModel(basic());
  expect(result.kind).toBe('ready');
  if (result.kind !== 'ready') return;
  expect(result.model.sources).toMatchObject({
    plan: { planKey: 'synthetic-plan', id: 101, version: 1 },
    workforce: { scheduleKey: 'synthetic-workforce', id: 201, version: 1 },
    publications: [{ id: 301, versionKey: 'bread:1' }, { id: 302, versionKey: 'rolls:1' }],
  });
  expect(result.model.workers.map(worker => worker.id)).toEqual(['baker-a']);
  expect(result.model.items.map(item => [item.id, item.quantity])).toEqual([['bread', 24], ['rolls', 12]]);
  expect(result.missing).toMatchObject([{ rule: 'wait_window', scope: { operationId: 'bread-bake' }, source: { id: 'synthetic-process', version: 1 }, effect: 'limited_coverage' }]);
  expect(result.model.operations.filter(operation => operation.oven).map(operation => [operation.id, operation.oven?.pieces]))
    .toEqual([['bread-bake/1', 12], ['bread-bake/2', 12], ['rolls-bake/1', 12]]);
  expect(result.model.operations.find(operation => operation.id === 'retard')).toMatchObject({ start: [1200, 1200], duration: 600, labor: [], cold: { amount: 1, unit: 'slot' } });
  expect(result.model.operations.find(operation => operation.id === 'fold')).toMatchObject({ phase: { operationId: 'retard', offset: 30 }, labor: [{ skill: 'baker', offset: 0, duration: 5 }] });
  expect(result.model.transitions).toContainEqual(expect.objectContaining({ fromC: 240, toC: 180, duration: 15 }));
  expect(Object.isFrozen(result.model.operations[0])).toBe(true);
});

it('selects the exact revision, not the newer content, and rejects foreign or mismatched pins', () => {
  const original = compileSchedulerModel(basic());
  const revised = getSchedulerFixture('revised');
  if (!revised || original.kind !== 'ready') throw new Error('Expected bundled revisions');
  const projected = compileSchedulerModel(revised);
  expect(projected.kind).toBe('ready');
  if (projected.kind !== 'ready') return;
  expect(projected.model.sources.plan).toMatchObject({ id: 102, version: 2 });
  expect(projected.model.sources.workforce).toMatchObject({ id: 202, version: 2 });
  expect(projected.model.workers).toHaveLength(2);
  expect(projected.model.items[0].deadline.minute).not.toBe(original.model.items[0].deadline.minute);
  expect(compileSchedulerModel(basic())).toEqual(original);
  const unusedNewerBody = basic();
  unusedNewerBody.planHistory[0].body.items[0].quantity = 0;
  expect(compileSchedulerModel(unusedNewerBody)).toEqual(original);
  const foreign = basic();
  foreign.selection.workforce.scheduleKey = 'foreign';
  expect(compileSchedulerModel(foreign)).toMatchObject({ kind: 'invalid', issue: { rule: 'revision_pin' } });
  const mismatch = basic();
  mismatch.publications[0].versionKey = 'bread:wrong';
  expect(compileSchedulerModel(mismatch)).toMatchObject({ kind: 'invalid', issue: { rule: 'publication_pin' } });
  expect(getSchedulerFixture('https://example.test/fixture')).toBeUndefined();
});

it('subtracts paid and unpaid breaks and sourced rest from verified shifts and extra time', () => {
  const result = compileSchedulerModel(basic());
  expect(result.kind).toBe('ready');
  if (result.kind !== 'ready') return;
  expect(result.model.workers[0]).toMatchObject({ regular: [[1230, 1235], [1800, 1860], [1865, 1870], [1875, 1880], [1885, 1890]], extra: [[1890, 1920]], skills: [{ id: 'baker', state: 'confirmed' }] });
});

it('does not turn unknown skill, availability, capacity or transition evidence into hard absences', () => {
  const fixture = basic();
  fixture.workforceHistory[1].body.input.workers[0].skills[0].state = 'unknown';
  const unknownSkill = compileSchedulerModel(fixture);
  expect(unknownSkill).toMatchObject({ kind: 'not_evaluated', missing: expect.arrayContaining([expect.objectContaining({ rule: 'skill', scope: { workerId: 'baker-a', skill: 'baker' }, effect: 'blocks_model' })]) });
  expect(unknownSkill).not.toHaveProperty('model');
  fixture.workforceHistory[1].body.input.workers[0].skills[0].state = 'absent';
  expect(compileSchedulerModel(fixture)).toMatchObject({ kind: 'ready', model: { workers: [{ skills: [{ id: 'baker', state: 'absent' }] }] } });
  const unknownAvailability = basic();
  unknownAvailability.workforceHistory[1].body.input.workers[0].availability = { known: false, intervals: [] };
  expect(compileSchedulerModel(unknownAvailability)).toMatchObject({ kind: 'not_evaluated', missing: expect.arrayContaining([expect.objectContaining({ rule: 'worker_availability', scope: { workerId: 'baker-a' } })]) });
  const unknownOven = basic();
  unknownOven.process.oven.capacity = null;
  unknownOven.process.transitions = [];
  expect(compileSchedulerModel(unknownOven)).toMatchObject({ kind: 'not_evaluated', missing: expect.arrayContaining([
    expect.objectContaining({ rule: 'capacity', scope: { resourceId: 'oven' } }),
    expect.objectContaining({ rule: 'oven_transition', scope: { resourceId: 'oven', fromC: 240, toC: 180 } }),
  ]) });
});

it('rejects cyclic dependencies, sub-minute precision, unsupported units and lost pieces', () => {
  const cycle = basic();
  cycle.process.operations.find(operation => operation.id === 'retard')!.predecessors = ['bread-bake'];
  expect(compileSchedulerModel(cycle)).toMatchObject({ kind: 'invalid', issue: { rule: 'cycle' } });
  const seconds = basic();
  seconds.planHistory[1].body.items[0].deadline.local = '2026-12-08T07:00:30';
  seconds.planHistory[1].body.items[0].deadline.instant = '2026-12-08T06:00:30.000Z';
  expect(compileSchedulerModel(seconds)).toMatchObject({ kind: 'invalid', issue: { rule: 'minute_precision' } });
  const units = basic();
  units.process.oven.capacity = { value: '20', unit: 'kg' };
  expect(compileSchedulerModel(units)).toMatchObject({ kind: 'invalid', issue: { rule: 'capacity_unit' } });
  const lost = basic();
  lost.process.operations.find(operation => operation.id === 'bread-bake')!.bake!.loads = [12, 11];
  expect(compileSchedulerModel(lost)).toMatchObject({ kind: 'invalid', issue: { rule: 'partition' } });
});

it('checks the operation bound after load expansion and setup slots', () => {
  const fixture = basic();
  const bake = fixture.process.operations.find(operation => operation.id === 'bread-bake')!.bake!;
  bake.loads = [6, 6, 6, 6];
  expect(compileSchedulerModel(fixture)).toMatchObject({ kind: 'invalid', issue: { rule: 'operation_bound', detail: 'Expanded operations and setup slots: 14' } });
  bake.loads = [3, 3, 3, 3, 3, 3, 3, 3];
  expect(compileSchedulerModel(fixture)).toMatchObject({ kind: 'invalid', issue: { rule: 'operation_bound', detail: 'Expanded operations: 14' } });
});

it('projects all bundled evidence cases without requiring a solver or database', () => {
  for (const id of schedulerFixtureIds) {
    const fixture = getSchedulerFixture(id);
    if (!fixture) throw new Error(`Missing bundled fixture ${id}`);
    const result = compileSchedulerModel(fixture);
    expect(result.kind, id).toBe(id === 'missing-capacity' || id === 'missing-transition' ? 'not_evaluated' : 'ready');
    if (result.kind !== 'ready') continue;
    if (id === 'wait-window') expect(result.model.operations.find(row => row.id === 'rolls-bake/1')).toMatchObject({ waitWindow: { maxMinutes: 30, predecessorIds: ['rolls-shape'] } });
    if (id === 'extra-block') expect(result.model.operations.find(row => row.id === 'pack-rolls')).toMatchObject({ start: [1890, 1890], labor: [{ duration: 30 }] });
  }
});
