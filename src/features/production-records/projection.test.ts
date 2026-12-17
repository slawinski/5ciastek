import { expect, it } from 'vitest';
import type { Snapshot } from '../recipes/schema';
import { canonicalRecorderIntent, prepareRecorderCommand, type RecorderCommandContext } from './commands';
import { projectRecorder, RecorderSourceError } from './projection';
import { recorderCommandSchema, type CommittedGroup, type RecorderCommand } from './schema';

const scope = { siteId: 'site-a' };
const at = (time: string, day = '08') => `2026-12-${day}T${time}:00+01:00`;
const recordedAt = '2026-12-09T12:05:00.123Z';
const snapshot: Snapshot = {
  name: 'Chleb', yield: 3, description: 'Syntetyczna receptura', process: [{ instruction: 'Mieszanie' }],
  ingredients: [{ ingredientId: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna', mass: '1' }],
  totalGrams: '1.000', portionGrams: '0.333', unit: 'g',
};
const publication = { id: 'pub-1', versionKey: 'recipe:1', snapshot };
const create = { kind: 'create_batch', batchId: 'A', requestKey: 'key-1', expectedRevision: 0,
  occurredAt: at('07:55'), payload: { publicationId: publication.id, plannedPieces: 20 } } as const;

function prepare(input: object, groups: CommittedGroup[], batchId = 'A', resolvedPublication = publication) {
  const view = projectRecorder(scope, groups, at('12:00'));
  const firstSequence = view.lastSequence + 1;
  const context: RecorderCommandContext = {
    ...scope, actorId: 'operator-a', commandId: `group-${firstSequence}`, firstSequence, recordedAt,
    eventIds: Array.from({ length: 'kind' in input && ['transition_phase', 'start_guided_batch', 'advance_guided'].some(kind => kind === input.kind) ? 2 : 1 }, (_, i) => `event-${firstSequence + i}`),
    batch: view.batches.find(batch => batch.batchId === batchId) ?? null, publication: resolvedPublication,
  };
  return prepareRecorderCommand(input, context);
}

function append(groups: CommittedGroup[], input: object, batchId?: string) {
  const result = prepare(input, groups, batchId);
  if (result.status !== 'prepared') throw new Error(JSON.stringify(result));
  groups.push(result.group);
  return result.group;
}

it('pins exact publication and scaled plan on an unstarted batch, retaining distinct envelope times', () => {
  expect(canonicalRecorderIntent(recorderCommandSchema.parse(create))).toBe(
    '{"schemaVersion":1,"kind":"create_batch","batchId":"A","occurredAt":"2026-12-08T07:55:00+01:00","expectedRevision":0,"payload":{"publicationId":"pub-1","plannedPieces":20}}');
  const groups: CommittedGroup[] = [];
  append(groups, create);
  const serialized = JSON.stringify(groups);
  const view = projectRecorder(scope, JSON.parse(serialized), at('08:00'));
  expect(view).toMatchObject({ schemaVersion: 1, lastSequence: 1, batches: [{
    batchId: 'A', revision: 1, status: 'unstarted', activities: [],
    plan: { publication: { id: 'pub-1', versionKey: 'recipe:1', label: 'Chleb' }, plannedPieces: 20, plannedGrams: '6.667' },
    history: [{ schemaVersion: 1, eventId: 'event-1', commandId: 'group-1', siteId: 'site-a', batchId: 'A',
      occurredAt: at('07:55'), recordedAt, sequence: 1, source: 'manual', actorId: 'operator-a', type: 'batch_created' }],
  }] });
  expect(projectRecorder(scope, groups, at('08:00'))).toEqual(view);
  expect(JSON.stringify(groups)).toBe(serialized);

  const v2 = { id: 'pub-2', versionKey: 'recipe:2', snapshot: { ...snapshot, name: 'Chleb v2',
    totalGrams: '3.000', portionGrams: '1.000', ingredients: [{ ...snapshot.ingredients[0], mass: '3' }] } };
  const second = prepare({ ...create, batchId: 'B', payload: { ...create.payload, publicationId: v2.id } }, groups, 'B', v2);
  expect(second.status).toBe('prepared');
  if (second.status !== 'prepared') throw new Error(second.reason);
  const reopened = projectRecorder(scope, [...groups, second.group], at('08:00')).batches;
  expect(reopened[0]).toEqual(view.batches[0]);
  expect(reopened[1].plan).toMatchObject({ publication: { id: 'pub-2', versionKey: 'recipe:2', label: 'Chleb v2' }, plannedGrams: '20.000' });
});

it.each(['create_batch', 'start_guided_batch'])('recomputes the ordered count and mass for %s', kind => {
  const formatted = { ...publication, snapshot: { ...snapshot, formats: [
    { id: 'roll', name: 'Bułka', doughGrams: '60', dividerCapacity: 30 },
    { id: 'toast', name: 'Tostowy', doughGrams: '3200' },
  ] } };
  expect(prepare({ ...create, kind }, [], 'A', formatted)).toMatchObject({ status: 'invalid' });
  const payload = { publicationId: publication.id, plannedPieces: 56, portions: [
    { formatId: 'roll', pieces: 55, division: 'extra-cycle' },
    { formatId: 'toast', pieces: 1, division: 'manual-remainder' },
  ] };
  const result = prepare({ ...create, kind, payload }, [], 'A', formatted);
  expect(result).toMatchObject({ status: 'prepared', group: { events: [{}, ...(kind === 'start_guided_batch' ? [{}] : [])] } });
  if (result.status !== 'prepared') throw new Error(result.reason);
  const [batch] = projectRecorder(scope, JSON.parse(JSON.stringify([result.group])), at('08:00')).batches;
  expect(batch.plan).toMatchObject({ plannedPieces: 56, plannedGrams: '6800.000', portionPlan: { rows: [
    { name: 'Bułka', doughGrams: '60', cycles: 2, manualPieces: 0, excessPieces: 5, excessGrams: '300.000' },
    { name: 'Tostowy', doughGrams: '3200', cycles: 0, manualPieces: 1, excessPieces: 0 },
  ] } });
  expect(prepare({ ...create, kind, payload: { ...payload, plannedPieces: 61 } }, [], 'A', formatted).status).toBe('invalid');
  expect(prepare({ ...create, kind, payload: { ...payload, plannedGrams: '1.000' } }, [], 'A', formatted).status).toBe('invalid');
});

const start = (revision: number, time: string, activityRunId: string, kind = 'task', classification = 'active', workerCount?: number) => ({
  ...create, kind: 'start_activity', expectedRevision: revision, occurredAt: at(time),
  payload: { activityRunId, kind, name: activityRunId, classification, workerCount },
});
const stop = (revision: number, time: string, activityRunId: string) => ({
  ...create, kind: 'stop_activity', expectedRevision: revision, occurredAt: at(time), payload: { activityRunId },
});
const count = (revision: number, time: string, activityRunId: string, workerCount: number) => ({
  ...stop(revision, time, activityRunId), kind: 'change_worker_count', payload: { activityRunId, workerCount },
});
const transition = { ...stop(2, '08:45', 'Autoliza'), kind: 'transition_phase',
  payload: { activityRunId: 'Autoliza', next: { activityRunId: 'Bulk', name: 'Bulk', classification: 'passive' } } };
const measure = (expectedRevision: number, time: string, payload: Extract<RecorderCommand, { kind: 'record_measurement' }>['payload']) => ({
  ...create, kind: 'record_measurement', expectedRevision, occurredAt: at(time), payload,
});
const discard = (expectedRevision: number, time: string, quantity?: { unit: 'g' | 'pcs'; value: string }) => ({
  ...create, kind: 'discard_batch', expectedRevision, occurredAt: at(time), payload: { reason: 'Próba syntetyczna', quantity },
});

it('starts atomically and resumes the same batch for baking, cooling and loaf write-offs', () => {
  const groups: CommittedGroup[] = [];
  const action = (kind: string, revision: number, time: string, payload: object = {}) => ({
    ...create, kind, expectedRevision: revision, occurredAt: at(time), payload,
  });
  const source = { ...publication, snapshot: { ...snapshot, process: ['Mieszanie', 'Dzielenie / ważenie', 'Schowaj do lodówki', 'Odpiek'].map(instruction => ({ instruction })) } };
  const first = prepare({ ...create, kind: 'start_guided_batch' }, groups, 'A', source);
  if (first.status !== 'prepared') throw new Error(first.reason);
  groups.push(first.group);
  expect(first.group.events.map(event => [event.type, event.occurredAt])).toEqual([['batch_created', at('07:55')], ['activity_started', at('07:55')]]);
  expect(prepare(action('record_loaf_count', 1, '08:00', { pieces: 22 }), groups).status).toBe('conflict');
  expect(prepare(action('retard_batch', 1, '08:00'), groups).status).toBe('conflict');
  append(groups, count(1, '08:00', first.group.events[1].eventId, 2));
  append(groups, action('advance_guided', 2, '08:15'));
  append(groups, action('record_loaf_count', 3, '08:20', { pieces: 22 }));
  append(groups, action('retard_batch', 4, '08:30'));
  const [card] = projectRecorder(scope, JSON.parse(JSON.stringify(groups)), at('12:00')).batches;
  expect(card).toMatchObject({ status: 'retarded', guided: { pieces: 22 }, pieceBalance: null });
  expect(card.activities.map(run => [run.name, run.endedAt])).toEqual([['Mieszanie', at('08:15')], ['Dzielenie / ważenie', at('08:30')]]);
  expect(card.activities[1].segments[0].workerCount).toBe(2);
  expect(prepare(action('write_off_loaves', 5, '09:00', { pieces: 1 }), groups).status).toBe('conflict');
  expect(prepare(action('resume_guided_batch', 5, '08:29'), groups).status).toBe('conflict');
  const tomorrow = (kind: string, revision: number, time: string, payload: object = {}) => ({
    ...action(kind, revision, time, payload), occurredAt: at(time, '09'),
  });
  append(groups, tomorrow('resume_guided_batch', 5, '06:00'));
  append(groups, tomorrow('write_off_loaves', 6, '06:05', { pieces: 2 }));
  expect(prepare(tomorrow('write_off_loaves', 7, '06:10', { pieces: 21 }), groups).status).toBe('conflict');
  expect(prepare(tomorrow('complete_guided_batch', 7, '06:15'), groups).status).toBe('conflict');
  append(groups, tomorrow('advance_guided', 7, '06:20'));
  append(groups, tomorrow('write_off_loaves', 8, '06:25', { pieces: 1 }));
  append(groups, tomorrow('complete_guided_batch', 9, '06:30'));
  const [finished] = projectRecorder(scope, JSON.parse(JSON.stringify(groups)), at('12:00', '09')).batches;
  expect(finished).toMatchObject({ status: 'finished', guided: { pieces: 22, losses: 3, remaining: 19 }, outcome: { usablePieces: 19 } });
  expect(finished.activities.slice(2).map(run => [run.name, run.endedAt])).toEqual([['Pieczenie', at('06:20', '09')], ['Schładzanie', at('06:30', '09')]]);
  expect(prepare(tomorrow('write_off_loaves', 10, '06:35', { pieces: 1 }), groups).status).toBe('conflict');
});

it('records repeated folds during bulk fermentation without splitting the stage or requiring a fold', () => {
  const source = { ...publication, snapshot: { ...snapshot, process: ['Autoliza', 'Mieszanie', 'Fermentacja w masie',
    'Składanie ciasta', 'Dzielenie / ważenie'].map(instruction => ({ instruction })) } };
  const first = prepare({ ...create, kind: 'start_guided_batch' }, [], 'A', source);
  if (first.status !== 'prepared') throw new Error(first.reason);
  const groups = [first.group];
  const advance = (expectedRevision: number, time: string) => ({ ...create, kind: 'advance_guided',
    expectedRevision, occurredAt: at(time), payload: {} });
  const fold = (expectedRevision: number, time: string, activityRunId: string) => ({ ...create, kind: 'record_dough_fold',
    expectedRevision, occurredAt: at(time), payload: { activityRunId } });
  const autolyseId = first.group.events[1].eventId;
  expect(prepare(fold(1, '08:00', autolyseId), groups).status).toBe('conflict');
  const fermentationId = append(groups, advance(1, '08:10')).events[1].eventId;
  expect(groups[1].events).toMatchObject([
    { type: 'activity_completed', activityRunId: autolyseId, occurredAt: at('08:10') },
    { type: 'activity_started', occurredAt: at('08:10'), payload: { name: 'Fermentacja w masie' } },
  ]);
  expect(prepare(fold(2, '08:09', fermentationId), groups).status).toBe('conflict');
  expect(prepare(fold(2, '08:30', autolyseId), groups).status).toBe('conflict');
  const withoutFolds = [...groups];
  append(withoutFolds, advance(2, '08:20'));
  expect(projectRecorder(scope, withoutFolds, at('12:00')).batches[0].activities.at(-1)?.name).toBe('Dzielenie / ważenie');

  const times = ['08:30', '08:45', '09:00'];
  times.forEach((time, index) => append(groups, fold(index + 2, time, fermentationId)));
  const [active] = projectRecorder(scope, JSON.parse(JSON.stringify(groups)), at('12:00')).batches;
  expect(active.activities.at(-1)).toMatchObject({ name: 'Fermentacja w masie', startedAt: at('08:10'),
    endedAt: null, segments: [{ startedAt: at('08:10'), endedAt: null }] });
  expect(active.history.filter(event => event.type === 'dough_fold_recorded').map(event => event.occurredAt)).toEqual(times.map(time => at(time)));
  expect(prepare(advance(5, '08:55'), groups).status).toBe('conflict');
  append(groups, advance(5, '09:10'));
  expect(prepare(fold(6, '09:15', fermentationId), groups).status).toBe('conflict');
});

it('finishes with zero usable pieces and closes every running activity at the same instant', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  append(groups, start(1, '08:00', 'Bulk', 'phase', 'passive'));
  append(groups, start(2, '08:10', 'Work'));
  const payload = { beforeBake: 20, afterBake: 19, usable: 0 };
  append(groups, { ...stop(3, '08:20', 'Bulk'), kind: 'finish_batch', payload });
  const card = projectRecorder(scope, groups, at('12:00')).batches[0];
  expect(card.status).toBe('finished');
  expect(card.outcome).toEqual({ usablePieces: 0, measuredLossGrams: null, lossPercent: null, lossIncomplete: true });
  expect(card.activities.map(run => [run.endedAt, run.closedPersonMinutes])).toEqual([[at('08:20'), 0], [at('08:20'), 10]]);
  expect(card.history.at(-1)).toMatchObject({ type: 'batch_finished', source: 'manual', payload });
});

it.each([[18, -2, '90'], [20, 0, '100'], [21, 1, '105']])(
  'replays count-only closure with %i usable pieces without inventing gram loss', (usable, difference, yieldPercent) => {
    const groups: CommittedGroup[] = [];
    append(groups, create);
    append(groups, measure(1, '08:00', { kind: 'retained_dough', value: '1' }));
    append(groups, { ...stop(2, '08:20', 'Bulk'), kind: 'finish_batch', payload: { usable } });
    const card = projectRecorder(scope, JSON.parse(JSON.stringify(groups)), at('12:00')).batches[0];
    expect(card.pieceBalance).toEqual({ difference, yieldPercent });
    expect(card.outcome).toMatchObject({ usablePieces: usable, measuredLossGrams: null, lossPercent: null });
  });

it('sums only measured loss in exact grams and never presents a partial mass percentage', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  expect(projectRecorder(scope, groups, at('08:00')).batches[0].outcome)
    .toEqual({ usablePieces: null, measuredLossGrams: null, lossPercent: null, lossIncomplete: true });
  append(groups, measure(1, '08:00', { kind: 'input_mass', value: '20000' }));
  append(groups, measure(2, '08:10', { kind: 'dough_loss', value: '0.001' }));
  append(groups, measure(3, '08:15', { kind: 'dough_loss', value: '179.999', reason: 'Dzielenie', location: 'Stół' }));
  append(groups, measure(4, '08:20', { kind: 'retained_dough', value: '200' }));
  append(groups, measure(5, '08:30', { kind: 'temperature', value: '-1.5' }));
  const partial = { usablePieces: null, measuredLossGrams: '180.000', lossPercent: null, lossIncomplete: true };
  expect(projectRecorder(scope, groups, at('09:00')).batches[0].outcome).toEqual(partial);
  for (const quantity of [undefined, { unit: 'pcs', value: '4' } as const]) {
    const closed = [...groups];
    append(closed, discard(6, '09:00', quantity));
    expect(projectRecorder(scope, closed, at('09:00')).batches[0].outcome).toEqual(partial);
  }
  const finish = { ...discard(6, '09:00'), kind: 'finish_batch', payload: { beforeBake: 20, afterBake: 19, usable: 19 } };
  const finished = [...groups];
  append(finished, finish);
  expect(projectRecorder(scope, finished, at('09:00')).batches[0].outcome).toEqual({ ...partial, usablePieces: 19 });
  append(groups, discard(6, '09:00', { unit: 'g', value: '18000' }));
  expect(projectRecorder(scope, groups, at('09:00')).batches[0].outcome).toEqual({
    usablePieces: null, measuredLossGrams: '18180.000', lossPercent: '90.9', lossIncomplete: false,
  });
});

it('requires a single comparable measured input rather than using the plan or guessing between readings', () => {
  for (const inputs of [[], ['20000', '21000'], ['100']]) {
    const groups: CommittedGroup[] = [];
    append(groups, create);
    for (const value of inputs) append(groups, measure(groups.length, '08:00', { kind: 'input_mass', value }));
    append(groups, discard(groups.length, '09:00', { unit: 'g', value: '180' }));
    expect(projectRecorder(scope, groups, at('09:00')).batches[0].outcome)
      .toMatchObject({ measuredLossGrams: '180.000', lossPercent: null, lossIncomplete: false });
  }
});

it('rejects closure before a recorded fact even if a later commit has an earlier timestamp', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  append(groups, start(1, '08:00', 'Work'));
  append(groups, count(2, '08:20', 'Work', 2));
  append(groups, measure(3, '08:40', { kind: 'dough_loss', value: '180', activityRunId: 'Work' }));
  append(groups, measure(4, '08:10', { kind: 'temperature', value: '25' }));
  expect(prepare(discard(5, '08:39'), groups)).toMatchObject({ status: 'conflict' });
  expect(prepare(discard(4, '08:40'), groups)).toMatchObject({ status: 'conflict' });
  const terminal = append(groups, discard(5, '08:40'));
  const forged = { ...terminal, events: terminal.events.map(event => ({ ...event, occurredAt: at('08:39') })) };
  expect(() => projectRecorder(scope, [...groups.slice(0, -1), forged], at('09:00'))).toThrow(RecorderSourceError);
  expect(projectRecorder(scope, groups, at('12:00')).batches[0]).toMatchObject({ status: 'discarded',
    activities: [{ status: 'completed', endedAt: at('08:40'), closedPersonMinutes: 60 }] });
  const after = measure(6, '09:00', { kind: 'temperature', value: '20' });
  expect(prepare(after, groups)).toMatchObject({ status: 'conflict' });
  const competing = append(groups.slice(0, -1), { ...after, expectedRevision: 5 });
  const replayAfterTerminal = { ...competing, batchRevision: 7, commandId: 'post-terminal', firstSequence: 7, lastSequence: 7,
    events: competing.events.map(event => ({ ...event, sequence: 7, commandId: 'post-terminal', eventId: 'event-7' })) };
  expect(() => projectRecorder(scope, [...groups, replayAfterTerminal], at('09:00'))).toThrow(RecorderSourceError);
});

it('validates outcome facts at preparation and rejects invalid stored payloads during replay', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  const result = { ...discard(1, '08:00'), kind: 'finish_batch', payload: { beforeBake: 3, afterBake: 2, usable: 3 } };
  for (const command of [result, { ...result, payload: { beforeBake: -1, afterBake: 0, usable: 0 } },
    discard(1, '08:00', { unit: 'pcs', value: '2.5' }), discard(1, '08:00', { unit: 'g', value: '0' }),
    { ...discard(1, '08:00'), payload: { reason: ' ' } },
    ...['1.2345', '0', '-1', '1e3'].map(value => measure(1, '08:00', { kind: 'dough_loss', value }))]) {
    expect(prepare(command, groups)).toMatchObject({ status: 'invalid' });
  }
  expect(prepare(measure(1, '08:00', { kind: 'temperature', value: '0', activityRunId: 'unknown' }), groups))
    .toMatchObject({ status: 'conflict' });
  const valid = append(groups, measure(1, '08:00', { kind: 'dough_loss', value: '1.235' }));
  const corrupt = { ...valid, events: valid.events.map(event => ({ ...event, payload: { ...event.payload, value: '1.2345' } })) };
  expect(() => projectRecorder(scope, [groups[0], corrupt], at('08:00'))).toThrow(RecorderSourceError);
});

it('projects complete phase transitions, nested work and contiguous declared labor separately', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  append(groups, start(1, '08:00', 'Autoliza', 'phase', 'passive'));
  const change = append(groups, transition);
  expect(change).toMatchObject({ firstSequence: 3, lastSequence: 4, batchRevision: 3, events: [
    { type: 'activity_completed', activityRunId: 'Autoliza', sequence: 3, occurredAt: at('08:45') },
    { type: 'activity_started', activityRunId: 'Bulk', sequence: 4, occurredAt: at('08:45') },
  ] });
  append(groups, start(3, '09:30', 'Składanie'));
  append(groups, stop(4, '09:35', 'Składanie'));
  const during = projectRecorder(scope, groups, at('09:40')).batches[0];
  expect(during.activities).toMatchObject([
    { activityRunId: 'Autoliza', status: 'completed', elapsedMinutes: 45, closedPersonMinutes: 0 },
    { activityRunId: 'Bulk', status: 'active', elapsedMinutes: 55, closedPersonMinutes: 0 },
    { activityRunId: 'Składanie', status: 'completed', elapsedMinutes: 5, closedPersonMinutes: 5 },
  ]);
  expect(projectRecorder(scope, groups, at('09:50')).batches[0].activities[1].elapsedMinutes).toBe(65);
  append(groups, stop(5, '11:30', 'Bulk'));
  append(groups, start(6, '11:40', 'Formowanie'));
  append(groups, count(7, '11:50', 'Formowanie', 2));
  append(groups, stop(8, '12:10', 'Formowanie'));
  append(groups, start(9, '12:20', 'Formowanie-2', 'task', 'active', 2));
  append(groups, stop(10, '12:50', 'Formowanie-2'));
  append(groups, start(11, '12:50', 'Mycie', 'task', 'support', 1));
  append(groups, stop(12, '13:05', 'Mycie'));
  const view = projectRecorder(scope, groups, at('13:05')).batches[0];
  expect(view.activities.slice(3)).toMatchObject([
    { elapsedMinutes: 30, closedPersonMinutes: 50, segments: [
      { startedAt: at('11:40'), endedAt: at('11:50'), workerCount: 1 },
      { startedAt: at('11:50'), endedAt: at('12:10'), workerCount: 2 },
    ] },
    { elapsedMinutes: 30, closedPersonMinutes: 60 },
    { elapsedMinutes: 15, closedPersonMinutes: 15, classification: 'support' },
  ]);
  expect(view).toMatchObject({ elapsedMinutesByClassification: { active: 65, passive: 210, support: 15 },
    labor: { basis: 'declared', allocation: 'unreconciled', closedPersonMinutes: 130 } });
});

it('provides versioned canonical intent independent of key, property order and explicit start defaults', () => {
  const absent = start(1, '08:00', 'Fold');
  const explicit = { ...absent, requestKey: 'key-2', payload: {
    workerCount: 1, classification: 'active', name: ' Fold ', kind: 'task', activityRunId: 'Fold',
  } };
  const intent = (value: object) => canonicalRecorderIntent(recorderCommandSchema.parse(value));
  expect(intent(absent)).toBe(intent(explicit));
  expect(intent(absent)).toBe('{"schemaVersion":1,"kind":"start_activity","batchId":"A","occurredAt":"2026-12-08T08:00:00+01:00","expectedRevision":1,"payload":{"activityRunId":"Fold","kind":"task","name":"Fold","classification":"active","workerCount":1}}');
  expect(JSON.parse(intent(absent))).toMatchObject({ schemaVersion: 1, kind: 'start_activity', batchId: 'A', expectedRevision: 1,
    occurredAt: at('08:00'), payload: { activityRunId: 'Fold', workerCount: 1 } });
  expect(intent(absent)).not.toBe(intent({ ...explicit, expectedRevision: 2 }));
  expect(intent(absent)).not.toBe(intent({ ...explicit, payload: { ...explicit.payload, workerCount: 2 } }));
});

it('rejects invalid input and conflicting run changes with no group and no change to the prior card', () => {
  const groups: CommittedGroup[] = [];
  append(groups, create);
  expect(prepare(stop(1, '08:15', 'Missing'), groups)).toMatchObject({ status: 'conflict' });
  append(groups, start(1, '08:00', 'Autoliza', 'phase', 'passive'));
  expect(prepare(stop(2, '07:59', 'Autoliza'), groups)).toMatchObject({ status: 'conflict' });
  append(groups, count(2, '08:10', 'Autoliza', 1));
  const previous = projectRecorder(scope, groups, at('08:15'));
  const invalid = [count(3, '08:20', 'Autoliza', -1), count(3, '08:20', 'Autoliza', 1.5),
    { ...start(3, '08:20', 'Other'), payload: { ...start(3, '08:20', 'Other').payload, name: ' ' } },
    { ...stop(3, '08:20', 'Autoliza'), occurredAt: '2026-12-08T08:20:00' },
    { ...create, payload: { ...create.payload, plannedPieces: 0 } },
    { ...create, payload: { ...create.payload, plannedGrams: '123.000' } },
    { ...create, source: 'simulation' }, { ...create, actorId: 'forged' }, { ...create, recordedAt }];
  for (const command of invalid) {
    const result = prepare(command, groups);
    expect(result.status).toBe('invalid');
    expect(result).not.toHaveProperty('group');
  }
  for (const command of [start(3, '08:15', 'Autoliza'), stop(3, '08:09', 'Autoliza'), count(3, '08:09', 'Autoliza', 2),
    stop(2, '08:20', 'Autoliza'), { ...transition, expectedRevision: 3,
      payload: { ...transition.payload, next: { ...transition.payload.next, activityRunId: 'Autoliza' } } }]) {
    const result = prepare(command, groups);
    expect(result.status).toBe('conflict');
    expect(result).not.toHaveProperty('group');
  }
  expect(projectRecorder(scope, groups, at('08:15'))).toEqual(previous);
});

it('keeps midnight elapsed and late independent facts in site sequence, with independent batch revisions', () => {
  const groups: CommittedGroup[] = [];
  append(groups, { ...create, occurredAt: at('22:50') });
  append(groups, start(1, '23:00', 'Retard', 'phase', 'passive'));
  append(groups, { ...create, batchId: 'B', occurredAt: at('21:00') }, 'B');
  append(groups, { ...stop(2, '01:00', 'Retard'), occurredAt: at('01:00', '09') });
  const view = projectRecorder(scope, groups, at('01:00', '09'));
  expect(groups.flatMap(group => group.events.map(event => [event.sequence, event.occurredAt]))).toEqual([
    [1, at('22:50')], [2, at('23:00')], [3, at('21:00')], [4, at('01:00', '09')],
  ]);
  expect(view.batches).toMatchObject([{ batchId: 'A', revision: 3, activities: [{ elapsedMinutes: 120 }] },
    { batchId: 'B', revision: 1, activities: [], history: [{ sequence: 3, occurredAt: at('21:00'), recordedAt }] }]);
  expect(projectRecorder({ ...scope, batchId: 'A' }, groups.filter(group => group.batchId === 'A'), at('01:00', '09')).batches)
    .toEqual([view.batches[0]]);
});

it('fails the whole read on half transitions, unknown versions and inconsistent or out-of-scope history', () => {
  const groups: CommittedGroup[] = [];
  const opening = append(groups, create);
  const phase = append(groups, start(1, '08:00', 'Autoliza', 'phase', 'passive'));
  const change = append(groups, transition);
  const [stopEvent, startEvent] = change.events;
  const invalid = [
    { ...change, lastSequence: 3, events: [stopEvent] },
    { ...change, schemaVersion: 2 },
    { ...change, events: [stopEvent, { ...startEvent, schemaVersion: 2 }] },
    { ...change, events: [startEvent, stopEvent] },
    { ...change, events: [stopEvent, { ...startEvent, sequence: 5 }] },
    { ...change, events: [stopEvent, { ...startEvent, occurredAt: at('08:46') }] },
    { ...change, events: [stopEvent, { ...startEvent, actorId: 'other' }] },
    { ...change, events: [stopEvent, { ...startEvent, commandId: 'wrong' }] },
    { ...change, events: [stopEvent, { ...startEvent, batchId: 'B' }] },
    { ...change, events: [stopEvent, { ...startEvent, eventId: stopEvent.eventId }] },
    { ...change, events: [{ ...stopEvent, activityRunId: 'Missing' }, startEvent] },
    { ...change, events: [{ ...stopEvent, payload: { equipmentId: 'oven' } }, startEvent] },
    { ...change, events: [stopEvent, { ...startEvent, payload: { ...startEvent.payload, name: ' Bulk ' } }] },
    { ...change, batchRevision: 4 },
  ];
  for (const group of invalid) expect(() => projectRecorder(scope, [opening, phase, group], at('09:00'))).toThrow(RecorderSourceError);
  expect(() => projectRecorder(scope, [opening, change], at('09:00'))).toThrow(RecorderSourceError);
  expect(() => projectRecorder({ siteId: 'site-b' }, groups, at('09:00'))).toThrow(RecorderSourceError);
  expect(() => projectRecorder({ ...scope, batchId: 'B' }, groups, at('09:00'))).toThrow(RecorderSourceError);
  expect(projectRecorder(scope, groups, at('09:00')).lastSequence).toBe(4);
});

it('projects equivalent normalized synthetic work in memory, without accepting simulated envelopes or inventing observations', () => {
  const manual: CommittedGroup[] = [];
  append(manual, create);
  append(manual, start(1, '08:00', 'Wypiek'));
  append(manual, start(2, '08:00', 'Pakowanie'));
  append(manual, stop(3, '08:30', 'Wypiek'));
  append(manual, stop(4, '08:30', 'Pakowanie'));

  // Independent simulation fixture. Its adapter is test-local, not an accepted recorder source.
  const simulation = {
    scenarioId: 'sim:example', source: 'simulation',
    runs: [{ name: 'Wypiek', offsetMinutes: 0, durationMinutes: 30, workers: 1 },
      { name: 'Pakowanie', offsetMinutes: 0, durationMinutes: 30, workers: 1 }],
  };
  expect(() => projectRecorder(scope, manual.map(group => ({ ...group,
    events: group.events.map(event => ({ ...event, source: simulation.source, scenarioId: simulation.scenarioId })),
  })), at('08:30'))).toThrow(RecorderSourceError);
  const normalized: CommittedGroup[] = [];
  append(normalized, create);
  const time = (minutes: number) => new Date(Date.parse(at('08:00')) + minutes * 60000).toISOString();
  simulation.runs.forEach((run, i) => append(normalized, { ...start(i + 1, '08:00', `sim:${i}`, 'task', 'active', run.workers),
    occurredAt: time(run.offsetMinutes), payload: { activityRunId: `sim:${i}`, name: run.name, kind: 'task',
      classification: 'active', workerCount: run.workers } }));
  simulation.runs.forEach((run, i) => append(normalized, { ...stop(i + 3, '08:30', `sim:${i}`),
    occurredAt: time(run.offsetMinutes + run.durationMinutes) }));
  const outcomes = (groups: CommittedGroup[]) => {
    const { activities, observation, labor } = projectRecorder(scope, groups, at('08:30')).batches[0];
    return { observation, labor, activities: activities.map(({ name, status, elapsedMinutes, closedPersonMinutes }) =>
      ({ name, status, elapsedMinutes, closedPersonMinutes })) };
  };
  expect(outcomes(normalized)).toEqual(outcomes(manual));
  expect(outcomes(manual)).toEqual({ observation: { actualYield: null, equipment: null, transfers: null, conditions: null },
    labor: { basis: 'declared', allocation: 'unreconciled', closedPersonMinutes: 60 },
    activities: ['Wypiek', 'Pakowanie'].map(name => ({ name, status: 'completed', elapsedMinutes: 30, closedPersonMinutes: 30 })) });
});
