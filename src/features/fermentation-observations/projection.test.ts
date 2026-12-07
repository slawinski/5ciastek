import { describe, expect, it } from 'vitest';
import { freezeRecipe } from '../recipes/publication';
import { prepareRevision, projectDossier } from './projection';
import { commandSchema, type AppendFactInput, type ObservationCommandInput, type StoredRevision } from './schema';

const batchId = 'batch-demo';
const source = { kind: 'manual', reference: 'Notatka testowa' } as const;
const at = (hours: string, day = '2026-12-01', offset = '+01:00') => ({
  local: `${day}T${hours}:00`, offset, zone: 'Europe/Warsaw',
});
const observed = (hours: string, day?: string) => ({ occurredAt: at(hours, day), source });
const flour = { id: 1, name: 'Mąka żytnia', kind: 'flour', flourType: 'Żyto' };
const publication = {
  id: 8, versionKey: '3:1', snapshot: freezeRecipe({
    name: 'Chleb testowy', yield: 1, description: 'Próba', process: [{ instruction: 'Próba' }],
    standalone: true, ingredients: [
      { ingredient: flour, mass: '500' }, { ingredient: { id: 2, name: 'Sól', kind: 'salt' }, mass: '10' },
    ],
  }),
};
type CreateCommand = Extract<ObservationCommandInput, { kind: 'create' }>;
type Correction = Extract<ObservationCommandInput, { kind: 'correct' }>;
const context = {
  ...observed('07:00'), kind: 'context', flour: [{ value: 'Żyto', source }],
  hydration: { value: '80', unit: '%', basis: 'mąka', source },
  inoculum: { value: '20', unit: '%', basis: 'mąka', source },
  salt: { value: '2', unit: '%', basis: 'mąka', source },
} satisfies CreateCommand['context'];
const create = { kind: 'create', requestKey: 'request-1', publicationId: 8, context } satisfies CreateCommand;
const metadata = (n: number) => ({
  batchId, revisionId: `r${n}`, actorId: 42, recordedAt: `2026-12-02T10:${String(n).padStart(2, '0')}:00.000Z`,
});
const start = (input: ObservationCommandInput = create) => [prepareRevision([], metadata(1), input, publication)];
function append(history: StoredRevision[], fact: AppendFactInput) {
  return [...history, prepareRevision(history, metadata(history.length + 1), {
    kind: 'append', requestKey: `request-${history.length + 1}`, expectedRevision: history.length, fact,
  })];
}
const bulk = { kind: 'stage', stageKind: 'bulk', start: at('08:00'), ...observed('08:00') } as const;
const dough = (hours: string, value: string) => ({
  kind: 'point', stageId: 'r2', ...observed(hours), measurement: { kind: 'temperature', location: 'dough', value, unit: '°C' },
} as const);
const end = (stageId: string, hours: string, day?: string) => ({ kind: 'stage-end', stageId, ...observed(hours, day) } as const);
const correct = (rows: StoredRevision[], factId: string, after: Correction['after']) => prepareRevision(rows, metadata(rows.length + 1), {
  kind: 'correct', requestKey: 'correction', expectedRevision: rows.length, factId, after, reason: 'Weryfikacja zapisu',
});

describe('FER batch dossier', () => {
  it('pins the REC extract and roundtrips sourced context and dated feeding', () => {
    const revisions = append(start(), { kind: 'starter', event: 'feeding', note: 'Dokarmienie testowe', ...observed('06:00') });
    const plain = JSON.parse(JSON.stringify(revisions));
    expect(projectDossier(plain, batchId)).toMatchObject({
      publication: { id: 8, versionKey: '3:1', ingredients: [{ flourType: 'Żyto', grams: '500.000' }, { grams: '10.000' }] },
      context: { fact: context },
      contextQualification: { flour: { status: 'recorded' }, inoculum: { status: 'recorded' } },
      timeline: [{ id: 'r2', fact: { event: 'feeding', occurredAt: { local: '2026-12-01T06:00:00' }, source } }],
    });
    expect(projectDossier(plain, batchId).publication).not.toHaveProperty('process');
    const laterPublication = { ...publication, id: 9, versionKey: '3:2', snapshot: structuredClone(publication.snapshot) };
    laterPublication.snapshot.ingredients[0].flourType = 'Pszenica';
    const laterBatch = prepareRevision([], metadata(1), { ...create, publicationId: 9 }, laterPublication);
    expect(projectDossier([laterBatch], batchId).publication.ingredients[0].flourType).toBe('Pszenica');
    expect(projectDossier(revisions, batchId).publication.ingredients[0].flourType).toBe('Żyto');
    const noBasis = start({ ...create, context: { ...context, inoculum: { ...context.inoculum, basis: undefined } } });
    expect(projectDossier(noBasis, batchId).contextQualification.inoculum)
      .toEqual({ status: 'unqualified', label: 'Nieznana podstawa' });
    expect(commandSchema.safeParse({ ...create, context: { ...context, salt: { value: '1.2345', unit: 'g', source } } }).success).toBe(false);
    const saltMass = start({ ...create, context: { ...context, salt: { value: '001.23', unit: 'g', source } } });
    expect(projectDossier(saltMass, batchId).context.fact.salt?.value).toBe('1.230');
  });

  it('keeps overnight stage dates, separate gaps and locations, and both clocks for late readings', () => {
    let rows = append(start(), bulk); // r2
    rows = append(rows, dough('10:30', '25'));
    rows = append(rows, { kind: 'gap', stageId: 'r2', ...observed('09:00'), until: at('10:00') });
    rows = append(rows, end('r2', '12:00'));
    rows = append(rows, { kind: 'stage', stageKind: 'proof', start: at('12:15'), ...observed('12:15') });
    rows = append(rows, end('r6', '13:15'));
    rows = append(rows, { kind: 'stage', stageKind: 'retard', start: at('20:00'), ...observed('20:00') });
    rows = append(rows, { kind: 'point', stageId: 'r8', ...observed('05:00', '2026-12-02'),
      measurement: { kind: 'temperature', unit: '°C', location: 'equipment', value: '4' } });
    rows = append(rows, end('r8', '06:00', '2026-12-02'));
    rows = append(rows, dough('08:10', '24'));
    rows = append(rows, { ...dough('08:10', '22'), measurement: { kind: 'temperature', unit: '°C', location: 'ambient', value: '22' } });

    const dossier = projectDossier(rows, batchId);
    expect(dossier.stages.map(stage => [stage.fact.stageKind, stage.elapsedMinutes, stage.end?.fact.occurredAt.local])).toEqual([
      ['bulk', 240, '2026-12-01T12:00:00'], ['proof', 60, '2026-12-01T13:15:00'], ['retard', 600, '2026-12-02T06:00:00'],
    ]);
    expect(dossier.history.map(row => row.revisionId)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11', 'r12']);
    expect(dossier.timeline).toMatchObject([
      { id: 'r11', fact: { occurredAt: { local: '2026-12-01T08:10:00' }, measurement: { value: '24', location: 'dough' } },
        introduced: { recordedAt: '2026-12-02T10:11:00.000Z' } },
      { id: 'r12', fact: { measurement: { value: '22', location: 'ambient' } } },
      { id: 'r4', fact: { kind: 'gap', occurredAt: { local: '2026-12-01T09:00:00' }, until: { local: '2026-12-01T10:00:00' } },
        qualification: { status: 'missing' } },
      { id: 'r3', fact: { measurement: { value: '25', location: 'dough' } } },
      { id: 'r9', fact: { measurement: { value: '4', location: 'equipment' } } },
    ]);
  });

  it('requires an actual start before an end and rejects reversed ranges', () => {
    const rows = append(start(), bulk);
    expect(() => append(rows, end('r2', '07:59'))).toThrow('conflict: r3');
    const missingStart = append(start(), { ...bulk, start: undefined });
    expect(projectDossier(missingStart, batchId).stages[0].elapsedMinutes).toBeUndefined();
    expect(() => append(missingStart, end('r2', '12:00'))).toThrow('conflict: r3');
    expect(() => append(rows, { kind: 'gap', stageId: 'r2', ...observed('10:00'), until: at('09:00') })).toThrow('conflict: r3');
  });

  it.each([
    at('02:30', '2026-03-29'), at('08:00', '2026-02-30'),
    { local: '2026-10-25T02:30:00', zone: 'Europe/Warsaw' }, at('02:30', '2026-10-25', '+03:00'),
  ])('rejects invalid or unresolved local time %j', occurredAt => {
    expect(commandSchema.safeParse({ ...create, context: { ...context, occurredAt } }).success).toBe(false);
  });

  it('derives duration from instants even when both autumn clock readings look the same', () => {
    const first = at('02:30', '2026-10-25', '+02:00');
    const second = at('02:30', '2026-10-25', '+01:00');
    const rows = append(append(start(), { ...bulk, start: first, occurredAt: first }), {
      ...end('r2', '02:30'), occurredAt: second,
    });
    expect(projectDossier(rows, batchId).stages[0]).toMatchObject({ elapsedMinutes: 60,
      fact: { start: { ...first, instant: '2026-10-25T00:30:00.000Z' } },
      end: { fact: { occurredAt: { ...second, instant: '2026-10-25T01:30:00.000Z' } } },
    });
  });

  it('keeps optional readings separate and exposes incomplete methods or units', () => {
    let rows = append(append(start(), bulk), dough('08:20', '24'));
    expect(projectDossier(rows, batchId).timeline).toHaveLength(1);
    rows = append(rows, { ...dough('08:30', '24'), measurement: { kind: 'pH', value: '04.200' } });
    rows = append(rows, { ...dough('08:40', '24'), measurement: { kind: 'acidity', value: '5' } });
    rows = append(rows, { ...dough('08:50', '24'), measurement: { kind: 'humidity', value: '70.1234', unit: '%' } });
    rows = append(rows, { kind: 'starter', event: 'activity', ...observed('09:00'), method: 'Metoda testowa', unit: 'mm', value: '8' });
    rows = append(rows, { ...dough('09:10', '24'), measurement: { kind: 'temperature', value: '24', location: 'dough' } });
    expect(projectDossier(rows, batchId).timeline).toMatchObject([
      { fact: { measurement: { kind: 'temperature', value: '24' } }, qualification: { status: 'recorded' } },
      { fact: { measurement: { kind: 'pH', value: '4.2' } }, qualification: { status: 'recorded' } },
      { fact: { measurement: { kind: 'acidity' } }, qualification: { status: 'unqualified' } },
      { fact: { measurement: { kind: 'humidity', value: '70.1234', unit: '%' } }, qualification: { status: 'recorded' } },
      { fact: { kind: 'starter', event: 'activity', source, method: 'Metoda testowa', unit: 'mm' }, qualification: { status: 'recorded' } },
      { fact: { measurement: { kind: 'temperature' } }, qualification: { status: 'unqualified', label: 'Brak jednostki' } },
    ]);
    expect(() => append(rows, { ...dough('09:20', '24'), measurement: { kind: 'pH', value: '' } })).toThrow();
  });

  it('derives an exact volume increase only with a measured compatible basis', () => {
    const result = { kind: 'result', elapsedMinutes: '240', ...observed('12:00'),
      volumes: { before: { value: '1', unit: 'L' }, after: { value: '1.8', unit: 'L' } },
      expansion: { value: '80', unit: '%', basis: 'objętość początkowa' },
    } as const;
    const rows = append(start(), result);
    const view = projectDossier(rows, batchId).results[0];
    expect(view).toMatchObject({ fact: { elapsedMinutes: '240', volumes: result.volumes, expansion: result.expansion },
      volumeDelta: { value: '0.8', unit: 'L', basis: { value: '1', unit: 'L' } }, assessmentQualification: { status: 'missing' },
    });
    expect(view.assessment).toBeUndefined();
    expect(view.photo).toBeUndefined();
    const mixedUnits = { ...result.volumes, after: { value: '1800', unit: 'mL' } };
    expect(projectDossier(append(start(), { ...result, volumes: mixedUnits }), batchId).results[0].volumeDelta).toEqual(view.volumeDelta);
    for (const volumes of [undefined, { after: result.volumes.after }, { ...result.volumes, after: { value: '2', unit: 'miarka' } }]) {
      expect(projectDossier(append(start(), { ...result, volumes }), batchId).results[0].volumeDelta).toBeUndefined();
    }
  });

  it('preserves both pinned values and rejects stage corrections that invalidate attached observations', () => {
    const rows = append(append(append(start(), bulk), end('r2', '12:00')), dough('11:00', '24'));
    const correction = correct(rows, 'r4', dough('11:00', '25'));
    expect(correction).toMatchObject({ kind: 'correct', factId: 'r4', actorId: 42, expectedRevision: 4, previousRevisionId: 'r4',
      reason: 'Weryfikacja zapisu', before: { measurement: { value: '24' } }, after: { measurement: { value: '25' } },
    });
    const updated = [...rows, correction];
    const before = projectDossier(updated, batchId, 'r4');
    expect(before.timeline[0].fact).toMatchObject({ measurement: { value: '24' } });
    expect(projectDossier(updated, batchId, 'r5').timeline[0]).toMatchObject({ id: 'r4', fact: { measurement: { value: '25' } },
      introduced: { revisionId: 'r4' }, updated: { revisionId: 'r5' },
    });
    expect(() => correct(rows, 'r3', end('r2', '10:59'))).toThrow('conflict: r4');
    expect(() => correct(rows, 'r2', { ...bulk, start: at('11:01') })).toThrow('conflict: r4');
    expect(projectDossier(rows, batchId)).toEqual(before);
  });

  it('appends only the first stage end, assessment and photo, retaining exact earlier views', () => {
    let rows = append(start(), bulk);
    rows = append(rows, end('r2', '12:00'));
    const result = { kind: 'result', ...observed('12:00') } as const;
    rows = append(rows, result);
    const assessment = { kind: 'assessment', resultId: 'r4', ...observed('12:05'),
      judgment: { kind: 'description', text: 'Notatka piekarza' } } as const;
    rows = append(rows, assessment);
    const photo = { kind: 'photo', resultId: 'r4', photoId: 'photo-demo', ...observed('12:10') } as const;
    rows = append(rows, photo);
    expect(projectDossier(rows, batchId, 'r2').stages[0].end).toBeUndefined();
    expect(projectDossier(rows, batchId, 'r4').results[0].assessment).toBeUndefined();
    expect(projectDossier(rows, batchId, 'r5').results[0].photo).toBeUndefined();
    expect(projectDossier(rows, batchId).results[0]).toMatchObject({
      assessment: { introduced: { actorId: 42 }, fact: { judgment: assessment.judgment, occurredAt: { local: '2026-12-01T12:05:00' } } },
      photo: { fact: { photoId: 'photo-demo' } },
    });
    for (const duplicate of [end('r2', '12:15'), { ...assessment, ...observed('12:10') }, { ...photo, photoId: 'other' }]) {
      expect(() => append(rows, duplicate)).toThrow('conflict: r7');
    }
    const change = correct(rows, 'r5', { ...assessment, judgment: { kind: 'scale', value: 'B' } });
    expect(projectDossier([...rows, change], batchId).results[0].assessmentQualification).toEqual({ status: 'unqualified', label: 'Brak definicji skali' });
  });

  it('fails closed on unknown anchors, corrupt rows and stale or rebound commands', () => {
    const rows = append(append(start(), bulk), dough('09:00', '24'));
    const revision = correct(rows, 'r3', dough('09:00', '25'));
    if (revision.kind !== 'correct') throw new Error('Expected correction fixture');
    expect(() => projectDossier(rows, batchId, 'unknown')).toThrow('unavailable');
    expect(() => projectDossier(rows, 'other-batch', 'r2')).toThrow('invalid-history');
    for (const forged of [
      { ...revision, previousRevisionId: 'r1' }, { ...revision, actorId: 43 }, { ...revision, before: revision.after },
      { ...revision, after: { ...revision.after, occurredAt: { ...revision.after.occurredAt, instant: '2026-12-01T00:00:00.000Z' } } },
    ]) {
      expect(() => projectDossier([...rows, forged], batchId)).toThrow('invalid-history');
      expect(projectDossier([...rows, forged], batchId, 'r3')).toEqual(projectDossier(rows, batchId));
    }
    expect(() => projectDossier([rows[0], rows[2]], batchId)).toThrow('invalid-history');
    const command = { kind: 'correct', requestKey: 'correction', expectedRevision: 2, factId: 'r3', after: dough('09:00', '25'), reason: 'Notatka' };
    expect(() => prepareRevision(rows, metadata(4), command)).toThrow('stale');
    expect(() => correct(rows, 'r3', { ...dough('09:00', '25'), stageId: undefined })).toThrow('conflict: r3');
    expect(commandSchema.safeParse({ ...command, expectedRevision: 3, actorId: 43 }).success).toBe(false);
    expect(commandSchema.safeParse({ ...command, after: { ...context, publicationId: 9 } }).success).toBe(false);
  });
});
