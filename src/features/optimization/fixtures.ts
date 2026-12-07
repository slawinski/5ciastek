import { toInstant } from '../workforce/time';
import type { SchedulerFixture } from './model';

const zone = 'Europe/Warsaw';
const point = (at: string) => ({ local: `2026-12-${at}:00`, offset: '+01:00' });
const instant = (at: string) => toInstant(point(at), zone);
const localRange = (start: string, end: string) => ({ start: point(start), end: point(end) });
const elapsedRange = (start: string, end: string) => ({ startAt: instant(start), endAt: instant(end) });
const due = (at: string) => ({ ...point(at), zone, instant: instant(at) });
const starts = (first: string, last = first): [ReturnType<typeof point>, ReturnType<typeof point>] => [point(first), point(last)];
const shift = (id: string, workerId: string, start: string, end: string) => ({ id, workerId, ...elapsedRange(start, end), breaks: [] });
const labor = (duration: number) => [{ skill: 'baker', offset: 0, duration }];
const breadPublication = { id: 301, versionKey: 'bread:1' };
const rollsPublication = { id: 302, versionKey: 'rolls:1' };
const publications = [breadPublication, rollsPublication];
const noWait = { kind: 'not_applicable' } as const;
const worker = (id: string, state: 'confirmed' | 'absent') => ({ id, skills: [{ id: 'baker', state }],
  availability: { known: true, intervals: [localRange('07T20:30', '07T20:35'), localRange('08T06:00', '08T08:00'), localRange('08T08:30', '08T09:00')] },
});
const overlapWorkforceBases = { 'fixed-overlap': 410, 'unqualified-overlap': 420, 'qualified-overlap': 430, 'wait-window': 440 };

function makeFixture(id: SchedulerFixtureId, revision: 1 | 2): SchedulerFixture {
  const overlap = id === 'fixed-overlap' || id === 'unqualified-overlap' || id === 'qualified-overlap' || id === 'wait-window';
  const planPin = (version: 1 | 2) => ({ planKey: 'synthetic-plan', id: 100 + version, version });
  const workforcePin = (version: 1 | 2) => ({ scheduleKey: overlap ? `synthetic-workforce-${id}` : 'synthetic-workforce', id: (overlap ? overlapWorkforceBases[id] : 200) + version, version });
  const plan = (version: 1 | 2): SchedulerFixture['planHistory'][number] => ({ ...planPin(version), body: { schemaVersion: 1, items: [
    { id: 'bread', publicationId: breadPublication.id, versionKey: breadPublication.versionKey, quantity: 24, deadline: due(version === 1 ? '08T07:00' : '08T07:10') },
    { id: 'rolls', publicationId: rollsPublication.id, versionKey: rollsPublication.versionKey, quantity: 12, deadline: due('08T07:00') },
  ] } });
  const workforce = (version: 1 | 2): SchedulerFixture['workforceHistory'][number] => ({ ...workforcePin(version), body: { schemaVersion: 1, input: { zone,
    workers: [worker('baker-a', 'confirmed'), ...(version === 2 ? [worker('baker-b', id === 'unqualified-overlap' ? 'absent' : 'confirmed')] : [])],
  }, shifts: [shift('fold-shift', 'baker-a', '07T20:30', '07T20:35'), {
    ...shift('morning', 'baker-a', '08T05:30', '08T07:30'), breaks: [
      { id: 'paid-pause', payment: 'paid', ...elapsedRange('08T07:00', '08T07:05') },
      { id: 'unpaid-pause', payment: 'unpaid', ...elapsedRange('08T07:10', '08T07:15') },
    ],
  }, ...(id.includes('overlap') ? [shift('later', 'baker-a', '08T08:30', '08T09:00')] : []),
  ...(version === 2 ? [shift('second-baker', 'baker-b', '08T06:00', '08T06:20')] : [])] } });

  const rollsStart = id === 'wait-window' ? '08T07:05' : '08T06:55';
  const rollsCompletion = id === 'extra-block' ? 'pack-rolls' : 'rolls-bake';
  return {
    id, version: 1, schemaVersion: 1, horizon: { zone, ...localRange('07T00:00', '08T12:00') },
    selection: { plan: planPin(revision), workforce: workforcePin(revision) },
    // Both histories deliberately put a newer revision first, including in the v1 case.
    planHistory: [plan(2), plan(1)], workforceHistory: [workforce(2), workforce(1)], publications: publications.map(row => ({ ...row })),
    laborPolicy: { source: { id: overlap ? `synthetic-rest-and-extra-${id}` : 'synthetic-rest-and-extra', version: revision }, workforce: workforcePin(revision), workers: [
      { workerId: 'baker-a', rest: [localRange('08T07:20', '08T07:25')], extra: [localRange('08T07:30', '08T08:00')] },
      ...(revision === 2 ? [{ workerId: 'baker-b', rest: [], extra: [] }] : []),
    ] },
    process: {
      source: { id: id === 'basic' || id === 'revised' ? 'synthetic-process' : `synthetic-process-${id}`, version: id === 'revised' ? 2 : 1 }, publications: publications.map(row => ({ ...row })),
      oven: { id: 'oven', capacity: id === 'missing-capacity' ? null : { value: '20', unit: 'piece' }, availability: [localRange('08T06:00', '08T08:00')] },
      cold: { id: 'cold', capacity: { value: 1, unit: 'slot' }, availability: [localRange('07T20:00', '08T06:00')] },
      transitions: [{ fromC: 240, toC: 240, duration: 0, labor: [] },
        ...(id === 'missing-transition' ? [] : [{ fromC: 240, toC: 180, duration: 15, labor: labor(5) }])],
      milestones: [ { itemId: 'bread', operationId: 'bread-ready', deadlineKind: 'hard' },
        { itemId: 'rolls', operationId: rollsCompletion, deadlineKind: id === 'impossible-cutoff' ? 'hard' : 'soft' } ],
      operations: [
        { id: 'retard', itemId: 'bread', kind: 'passive', duration: 600, start: starts('07T20:00'), predecessors: [], labor: [], cold: { amount: 1, unit: 'slot' }, waitWindow: noWait },
        { id: 'fold', itemId: 'bread', kind: 'active', duration: 5, start: starts('07T20:30'), predecessors: [], labor: labor(5), phase: { operationId: 'retard', offset: 30 }, waitWindow: noWait },
        { id: 'bread-shape', itemId: 'bread', kind: 'active', duration: 20, start: starts('08T06:00'), predecessors: ['retard'], labor: labor(20), waitWindow: { kind: 'max', minutes: 0 } },
        { id: 'rolls-shape', itemId: 'rolls', kind: 'active', duration: 20, start: starts(overlap ? '08T06:00' : '08T06:20'), predecessors: [], labor: labor(20), waitWindow: noWait },
        { id: 'bread-bake', itemId: 'bread', kind: 'passive', duration: 10, start: starts('08T06:20', '08T06:30'), predecessors: ['bread-shape'], labor: [], bake: { temperatureC: 240, loads: [12, 12] }, waitWindow: id === 'basic' ? { kind: 'missing' } : { kind: 'max', minutes: 10 } },
        { id: 'bread-ready', itemId: 'bread', kind: 'auxiliary', duration: 0, start: starts('08T06:40'), predecessors: ['bread-bake'], labor: [], waitWindow: noWait },
        { id: 'rolls-bake', itemId: 'rolls', kind: 'passive', duration: id === 'impossible-cutoff' ? 6 : 5, start: starts(rollsStart), predecessors: ['rolls-shape', 'bread-bake'], labor: [], bake: { temperatureC: 180, loads: [12] }, waitWindow: id === 'wait-window' ? { kind: 'max', minutes: 30, predecessorId: 'rolls-shape' } : noWait },
      ],
    },
  };
}

export const schedulerFixtureIds = Object.freeze([
  'basic', 'revised', 'impossible-cutoff', 'missing-capacity', 'missing-transition',
  'fixed-overlap', 'unqualified-overlap', 'qualified-overlap', 'wait-window', 'extra-block',
] as const);
type SchedulerFixtureId = typeof schedulerFixtureIds[number];

/** No file/URL input. Each selection returns a fresh copy of the bundled source projection. */
export function getSchedulerFixture(id: string): SchedulerFixture | undefined {
  const selected = schedulerFixtureIds.find(candidate => candidate === id);
  if (!selected) return undefined;
  const fixture = makeFixture(selected, ['revised', 'unqualified-overlap', 'qualified-overlap', 'wait-window'].includes(selected) ? 2 : 1);
  if (selected === 'extra-block') fixture.process.operations.push({
    id: 'pack-rolls', itemId: 'rolls', kind: 'active', duration: 30, start: starts('08T07:30'), predecessors: ['rolls-bake'], labor: labor(30), waitWindow: noWait,
  });
  return fixture;
}
