import { createHash, randomUUID } from 'node:crypto';
import { APIError, type Payload, type PayloadRequest, type Where } from 'payload';
import { z } from 'zod';
import { matchingRevision } from '@/collections/fermentation-observations';
import { observationUnavailable, withObservationRequest } from './access';
import { DossierError, prepareRevision, projectDossier } from './projection';
import { commandSchema, storedRevisionSchema, type StoredRevision, type ObservationCommandInput } from './schema';

const collection = 'fermentation-observations' as const;
const key = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const auditSize = 25;
const invalid = () => new APIError('Niepoprawne polecenie obserwacji fermentacji.', 400);
const local = (req: PayloadRequest) => ({ req, depth: 0, overrideAccess: false } as const);
const forBatch = (batchId: string): Where => ({ batchId: { equals: batchId } });
const genesis = (req: PayloadRequest): Where => ({ revision: { equals: 1 },
  ...(req.user?.role === 'baker' ? { actor: { equals: req.user.id } } : {}) });

async function findMetadata(req: PayloadRequest, where: Where, sort = 'revision') {
  return (await req.payload.find({ collection, ...local(req), where, sort, limit: 1, select: { body: false } })).docs[0];
}

async function visiblePublication(req: PayloadRequest, id: unknown) {
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) return null;
  return req.payload.findByID({ collection: 'publications', ...local(req), id, disableErrors: true });
}

async function scopedHistory(req: PayloadRequest, batchId: string, anchor?: string) {
  const first = await findMetadata(req, { ...forBatch(batchId), ...genesis(req) });
  if (!first) throw observationUnavailable();
  const publication = await visiblePublication(req, first.publication);
  if (!publication) throw observationUnavailable();
  const end = await findMetadata(req, { ...forBatch(batchId), ...(anchor ? { revisionId: { equals: anchor } } : {}) }, '-revision');
  if (!end || !Number.isSafeInteger(end.revision) || end.revision < 1) throw observationUnavailable();
  // Capture an exact cutoff before loading body columns. Do not mix in a concurrent append.
  const { docs } = await req.payload.find({ collection, ...local(req), pagination: false, sort: 'revision',
    where: { ...forBatch(batchId), revision: { less_than_equal: end.revision } } });
  const rows = docs.map(row => {
    const body = storedRevisionSchema.safeParse(row.body);
    if (!body.success || row.publication !== publication.id || row.actor !== first.actor || !matchingRevision(row, body.data)
      || (body.data.kind === 'create' && body.data.publication.versionKey !== publication.versionKey)
      || hasPhoto(body.data)) throw observationUnavailable();
    return body.data;
  });
  if (rows[0]?.revisionId !== first.revisionId || rows.at(-1)?.revisionId !== end.revisionId) throw observationUnavailable();
  return { rows, publication, fingerprint: end.fingerprint };
}

// U2 cannot accept a reference to bytes it does not yet know how to store atomically.
const hasPhoto = (row: StoredRevision) => (row.kind === 'correct' ? row.after : row.fact).kind === 'photo';
const receipt = ({ batchId, revisionId, revision, factId, recordedAt }: StoredRevision) => ({ batchId, revisionId, revision, factId, recordedAt });
export type ObservationReceipt = ReturnType<typeof receipt>;
export type SaveObservationInput = { command: Extract<ObservationCommandInput, { kind: 'create' }> }
  | { batchId: string; command: Exclude<ObservationCommandInput, { kind: 'create' }> };
const saveInput = z.strictObject({ batchId: key.optional(), command: z.unknown() });

/** Use only with a server-authenticated actor; batch/actor/revision IDs in a new receipt are server-owned. */
export async function saveObservation(payload: Payload, actor: PayloadRequest['user'], input: SaveObservationInput): Promise<ObservationReceipt> {
  return withObservationRequest(payload, actor, true, async (req, user) => {
    const envelope = saveInput.safeParse(input);
    if (!envelope.success) throw invalid();
    const { batchId, command: raw } = envelope.data;
    const parsed = commandSchema.safeParse(raw);
    if (!parsed.success) throw invalid();
    const command = parsed.data;
    if ((command.kind === 'create') !== (batchId === undefined)
      || (command.kind === 'append' && command.fact.kind === 'photo') || (command.kind === 'correct' && command.after.kind === 'photo')) throw invalid();
    // Schema output normalizes known fields and their order. Bind retries to the target as well as the command.
    const fingerprint = createHash('sha256').update(JSON.stringify({ schemaVersion: 1, batchId, command })).digest('hex');
    const previous = await findMetadata(req, { actor: { equals: user.id }, requestKey: { equals: command.requestKey } });
    if (previous) {
      const { rows, fingerprint: stored } = await scopedHistory(req, previous.batchId, previous.revisionId);
      const head = projectDossier(rows, previous.batchId, previous.revisionId).head;
      if (fingerprint !== stored) throw new APIError('Klucz zapisu jest już użyty dla innego polecenia.', 409);
      return receipt(head);
    }
    const target = batchId ?? randomUUID();
    const existing = batchId === undefined ? undefined : await scopedHistory(req, batchId);
    const publication = command.kind === 'create' ? await visiblePublication(req, command.publicationId) : existing?.publication;
    if (!publication) throw observationUnavailable();
    let revision: StoredRevision;
    try {
      revision = prepareRevision(existing?.rows ?? [], { batchId: target, revisionId: randomUUID(), actorId: user.id,
        recordedAt: new Date().toISOString() }, raw, publication);
    } catch (error) {
      if (error instanceof DossierError) {
        if (error.code === 'stale') throw new APIError('Partia ma nowszą wersję.', 409);
        if (error.code === 'conflict') throw new APIError('Polecenie koliduje z historią partii.', 409, { factId: error.factId });
        throw observationUnavailable();
      }
      if (error instanceof z.ZodError) throw observationUnavailable();
      throw error;
    }
    await req.payload.create({ collection, ...local(req), data: { batchId: target, revisionId: revision.revisionId,
      revision: revision.revision, actor: user.id, publication: publication.id, requestKey: command.requestKey,
      fingerprint, schemaVersion: revision.schemaVersion, body: revision } });
    return receipt(revision);
  });
}

export async function readObservation(payload: Payload, actor: PayloadRequest['user'], batchId: string,
  options: { revisionId?: string; auditPage?: number } = {}) {
  return withObservationRequest(payload, actor, false, async req => {
    const { revisionId, auditPage = 1 } = options;
    if (!key.safeParse(batchId).success || (revisionId !== undefined && !key.safeParse(revisionId).success)) throw observationUnavailable();
    if (!Number.isSafeInteger(auditPage) || auditPage < 1) throw invalid();
    const { rows } = await scopedHistory(req, batchId, revisionId);
    const { history, ...dossier } = projectDossier(rows, batchId, revisionId);
    const end = Math.max(0, history.length - (auditPage - 1) * auditSize);
    return { ...dossier, audit: { page: auditPage, hasNext: end > auditSize,
      entries: history.slice(Math.max(0, end - auditSize), end).reverse() } };
  });
}

/** Cursor is the last returned opaque key; no count or cursor for hidden records. */
export async function listObservations(payload: Payload, actor: PayloadRequest['user'], options: { after?: string; limit?: number } = {}) {
  return withObservationRequest(payload, actor, false, async req => {
    const { limit = 20 } = options;
    let { after } = options;
    if ((after !== undefined && !key.safeParse(after).success) || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw invalid();
    const batches: { batchId: string; ownerId: number; publication: Extract<StoredRevision, { kind: 'create' }>['publication']; recordedAt: string }[] = [];
    while (true) {
      const { docs, hasNextPage } = await req.payload.find({ collection, ...local(req), limit: 50, sort: 'batchId', select: { body: false },
        where: { ...genesis(req), ...(after ? { batchId: { greater_than: after } } : {}) } });
      for (const candidate of docs) {
        after = candidate.batchId;
        if (!await visiblePublication(req, candidate.publication)) continue;
        const { rows } = await scopedHistory(req, candidate.batchId, candidate.revisionId);
        const { head, publication, ownerId } = projectDossier(rows, candidate.batchId, candidate.revisionId);
        if (batches.length === limit) return { batches, nextCursor: batches.at(-1)?.batchId ?? null };
        batches.push({ batchId: candidate.batchId, ownerId, publication, recordedAt: head.recordedAt });
      }
      if (!hasNextPage) return { batches, nextCursor: null };
    }
  });
}
