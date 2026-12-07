import {
  commandSchema, extractPublication, revisionMetadataSchema, storedRevisionSchema,
  type Fact, type RecipePublicationInput, type RevisionMetadata, type StoredRevision,
} from './schema';

export class DossierError extends Error {
  constructor(public readonly code: 'unavailable' | 'invalid-history' | 'stale' | 'conflict' | 'publication-mismatch',
    public readonly factId?: string) {
    super(factId ? `${code}: ${factId}` : code);
    this.name = 'DossierError';
  }
}

type Entry = { id: string; fact: Fact; introduced: RevisionMetadata; updated: RevisionMetadata };
type FactOf<K extends Fact['kind']> = Extract<Fact, { kind: K }>;
type EntryOf<K extends Fact['kind']> = Entry & { fact: FactOf<K> };
const hasKind = <K extends Fact['kind']>(entry: Entry | undefined, kind: K): entry is EntryOf<K> => entry?.fact.kind === kind;
const parentId = (fact: Fact) => 'stageId' in fact ? fact.stageId : 'resultId' in fact ? fact.resultId : undefined;
const instant = (time: Fact['occurredAt']) => Date.parse(time.instant);
const minutes = (start: Fact['occurredAt'], end: Fact['occurredAt']) => (instant(end) - instant(start)) / 60_000;
const order = (a: Entry, b: Entry) => instant(a.fact.occurredAt) - instant(b.fact.occurredAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

class Fold {
  readonly history: StoredRevision[] = [];
  readonly facts = new Map<string, Entry>();
  private readonly ids = new Set<string>();
  private readonly children = new Map<string, string[]>();

  get head() { return this.history.at(-1); }
  get creation() {
    const first = this.history[0];
    if (first?.kind !== 'create') throw new DossierError('unavailable');
    return first;
  }

  related<K extends Fact['kind']>(id: string, kind: K) {
    for (const child of this.children.get(id) ?? []) {
      const entry = this.facts.get(child);
      if (hasKind(entry, kind)) return entry;
    }
  }

  apply(revision: StoredRevision) {
    const head = this.head;
    if (this.ids.has(revision.revisionId) || (revision.kind === 'create'
      ? Boolean(head)
      : !head || revision.previousRevisionId !== head.revisionId || revision.expectedRevision !== head.revision
        || revision.revision !== head.revision + 1 || revision.actorId !== this.creation.actorId)) {
      throw new DossierError('invalid-history');
    }
    const id = revision.factId;
    const previous = this.facts.get(id);
    const metadata = { batchId: revision.batchId, revisionId: revision.revisionId, actorId: revision.actorId, recordedAt: revision.recordedAt };
    let fact: Fact;
    if (revision.kind === 'correct') {
      fact = revision.after;
      if (!previous || JSON.stringify(previous.fact) !== JSON.stringify(revision.before)) throw new DossierError('invalid-history');
      if (previous.fact.kind !== fact.kind || parentId(previous.fact) !== parentId(fact)
        || (previous.fact.kind === 'point' && fact.kind === 'point' && previous.fact.measurement.kind !== fact.measurement.kind)
        || (previous.fact.kind === 'starter' && fact.kind === 'starter' && previous.fact.event !== fact.event)) {
        throw new DossierError('conflict', id);
      }
    } else {
      if (previous || id !== revision.revisionId) throw new DossierError('invalid-history');
      fact = revision.fact;
    }

    const parent = parentId(fact);
    if ('resultId' in fact && !hasKind(this.facts.get(fact.resultId), 'result')) throw new DossierError('conflict', id);
    if ('stageId' in fact && fact.stageId && !hasKind(this.facts.get(fact.stageId), 'stage')) throw new DossierError('conflict', id);
    if (parent && !previous && (fact.kind === 'stage-end' || fact.kind === 'assessment' || fact.kind === 'photo')
      && this.related(parent, fact.kind)) throw new DossierError('conflict', id);

    const entry = { id, fact, introduced: previous?.introduced ?? metadata, updated: metadata };
    this.facts.set(id, entry);
    if (parent && !previous) {
      const children = this.children.get(parent);
      if (children) children.push(id);
      else this.children.set(parent, [id]);
    }

    if (hasKind(entry, 'stage')) this.validateStage(entry);
    if (fact.kind === 'stage-end') {
      const stage = this.facts.get(fact.stageId);
      if (hasKind(stage, 'stage')) this.validateStage(stage);
    }
    if (fact.kind === 'point' || fact.kind === 'gap') this.validateTimedFact(id, fact);
    this.ids.add(revision.revisionId);
    this.history.push(revision);
  }

  private validateStage(stage: EntryOf<'stage'>) {
    const end = this.related(stage.id, 'stage-end');
    if (end && (!stage.fact.start || minutes(stage.fact.start, end.fact.occurredAt) < 0)) throw new DossierError('conflict', end.id);
    for (const id of this.children.get(stage.id) ?? []) {
      const fact = this.facts.get(id)?.fact;
      if (fact?.kind === 'point' || fact?.kind === 'gap') this.validateTimedFact(id, fact, end);
    }
  }

  private validateTimedFact(id: string, fact: FactOf<'point' | 'gap'>,
    end = fact.stageId ? this.related(fact.stageId, 'stage-end') : undefined) {
    const stage = fact.stageId ? this.facts.get(fact.stageId) : undefined;
    const start = hasKind(stage, 'stage') ? stage.fact.start : undefined;
    const first = fact.occurredAt;
    const last = fact.kind === 'gap' ? fact.until : first;
    if ((fact.kind === 'gap' && minutes(first, last) <= 0) || (start && minutes(start, first) < 0)
      || (end && minutes(last, end.fact.occurredAt) < 0)) throw new DossierError('conflict', id);
  }
}

// The caller queries one batch in revision order. A pinned read validates only its prefix.
function foldHistory(rows: readonly unknown[], batchId: string, anchor?: string) {
  const fold = new Fold();
  for (const row of rows) {
    const parsed = storedRevisionSchema.safeParse(row);
    if (!parsed.success || parsed.data.batchId !== batchId) throw new DossierError('invalid-history');
    try { fold.apply(parsed.data); } catch (error) {
      if (error instanceof DossierError) throw new DossierError('invalid-history');
      throw error;
    }
    if (anchor === parsed.data.revisionId) return fold;
  }
  if (anchor !== undefined) throw new DossierError('unavailable');
  return fold;
}

/** Prepare one candidate. No storage, authorization, idempotency lookup or clock reads occur here. */
export function prepareRevision(rows: readonly unknown[], metadata: RevisionMetadata, rawCommand: unknown,
  publication?: RecipePublicationInput): StoredRevision {
  const command = commandSchema.parse(rawCommand);
  const meta = revisionMetadataSchema.parse(metadata);
  const fold = foldHistory(rows, meta.batchId);
  const head = fold.head;
  const envelope = { ...meta, schemaVersion: 1, factId: meta.revisionId } as const;
  let candidate: StoredRevision;
  if (command.kind === 'create') {
    if (head) throw new DossierError('stale');
    if (publication?.id !== command.publicationId) throw new DossierError('publication-mismatch');
    candidate = { ...envelope, kind: 'create', revision: 1, publication: extractPublication(publication), fact: command.context };
  } else {
    if (!head || command.expectedRevision !== head.revision) throw new DossierError('stale');
    if (meta.actorId !== fold.creation.actorId) throw new DossierError('conflict');
    const next = { ...envelope, revision: head.revision + 1, expectedRevision: command.expectedRevision, previousRevisionId: head.revisionId };
    if (command.kind === 'append') candidate = { ...next, kind: 'append', fact: command.fact };
    else {
      const before = fold.facts.get(command.factId)?.fact;
      if (!before) throw new DossierError('conflict', command.factId);
      candidate = { ...next, kind: 'correct', factId: command.factId, reason: command.reason, before, after: command.after };
    }
  }
  const revision = storedRevisionSchema.parse(candidate);
  fold.apply(revision);
  return revision;
}

const recorded = { status: 'recorded' } as const;
const missing = { status: 'missing' } as const;
const unqualified = (label: string) => ({ status: 'unqualified', label } as const);
const based = (value?: { basis?: string }) => !value ? missing : value.basis ? recorded : unqualified('Nieznana podstawa');

function timelineQualification(fact: FactOf<'point' | 'gap' | 'starter'>) {
  if (fact.kind === 'gap') return missing;
  if (fact.kind === 'starter') {
    return fact.event === 'activity' && (!fact.method || !fact.unit) ? unqualified('Brak metody lub jednostki') : recorded;
  }
  const reading = fact.measurement;
  if (reading.kind === 'temperature' && !reading.unit) return unqualified('Brak jednostki');
  if (reading.kind === 'acidity' && (!reading.method || !reading.unit)) return unqualified('Brak metody lub jednostki');
  return recorded;
}

function volumeDelta(volumes: FactOf<'result'>['volumes']) {
  const { before, after } = volumes ?? {};
  if (!before || !after) return;
  // Compare identical supplied units or explicitly known L/mL conversions, in the starting unit.
  const shift = before.unit === after.unit ? 0 : before.unit === 'L' && after.unit === 'mL' ? -3
    : before.unit === 'mL' && after.unit === 'L' ? 3 : undefined;
  if (shift === undefined) return;
  const [afterWhole, afterFraction = ''] = after.value.split('.');
  const [beforeWhole, beforeFraction = ''] = before.value.split('.');
  const afterScale = afterFraction.length - shift;
  const scale = Math.max(afterScale, beforeFraction.length);
  const delta = BigInt(afterWhole + afterFraction) * 10n ** BigInt(scale - afterScale)
    - BigInt(beforeWhole + beforeFraction.padEnd(scale, '0'));
  const magnitude = (delta < 0n ? -delta : delta).toString().padStart(scale + 1, '0');
  const fraction = scale ? magnitude.slice(-scale).replace(/0+$/, '') : '';
  const value = `${delta < 0n ? '-' : ''}${magnitude.slice(0, magnitude.length - scale)}${fraction ? `.${fraction}` : ''}`;
  return { value, unit: before.unit, basis: before };
}

/** Return the validated current dossier or exactly the requested revision. No photo bytes enter this model. */
export function projectDossier(rows: readonly unknown[], batchId: string, anchor?: string) {
  const fold = foldHistory(rows, batchId, anchor);
  const creation = fold.creation;
  const context = fold.facts.get(creation.factId);
  if (!hasKind(context, 'context')) throw new DossierError('invalid-history');
  const { flour, hydration, inoculum, salt } = context.fact;
  const chronological = [...fold.facts.values()].sort(order);
  return {
    batchId, ownerId: creation.actorId, publication: creation.publication, head: fold.head ?? creation,
    history: fold.history, context,
    contextQualification: { flour: flour ? recorded : missing, hydration: based(hydration), inoculum: based(inoculum),
      salt: salt?.unit === 'g' ? recorded : based(salt) },
    stages: chronological.filter(entry => hasKind(entry, 'stage')).map(entry => {
      const end = fold.related(entry.id, 'stage-end');
      const start = entry.fact.start;
      return { ...entry, end, elapsedMinutes: start && end ? minutes(start, end.fact.occurredAt) : undefined };
    }),
    timeline: chronological.filter(entry => hasKind(entry, 'point') || hasKind(entry, 'gap') || hasKind(entry, 'starter'))
      .map(entry => ({ ...entry, qualification: timelineQualification(entry.fact) })),
    results: chronological.filter(entry => hasKind(entry, 'result')).map(entry => {
      const assessment = fold.related(entry.id, 'assessment');
      const photo = fold.related(entry.id, 'photo');
      const judgment = assessment?.fact.judgment;
      return { ...entry, assessment, photo, expansionQualification: based(entry.fact.expansion),
        assessmentQualification: !judgment ? missing : judgment.kind === 'scale' && !judgment.definition
          ? unqualified('Brak definicji skali') : recorded,
        volumeDelta: volumeDelta(entry.fact.volumes),
      };
    }),
  };
}
