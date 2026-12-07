import { createHash, randomUUID } from 'node:crypto';
import { APIError, type Payload, type PayloadRequest, type Where } from 'payload';
import { z } from 'zod';
import { introducedPhoto, matchingRevision } from '@/collections/fermentation-observations';
import { observationDenied, observationUnavailable, withObservationRequest } from './access';
import { invalidPhoto, maxPhotoInputBytes, normalizePhoto, photoDigest, storedPhotoBytes } from './photo';
import { DossierError, prepareRevision, projectDossier } from './projection';
import { commandSchema, photoCommandSchema, storedRevisionSchema, type StoredRevision, type ObservationCommandInput, type PhotoCommandInput } from './schema';

const collection = 'fermentation-observations' as const;
const photos = 'fermentation-photos' as const;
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

async function scopedBatch(req: PayloadRequest, batchId: string) {
  const first = await findMetadata(req, { ...forBatch(batchId), ...genesis(req) });
  if (!first) throw observationUnavailable();
  const publication = await visiblePublication(req, first.publication);
  if (!publication) throw observationUnavailable();
  return { first, publication };
}

async function scopedHistory(req: PayloadRequest, batchId: string, anchor?: string) {
  const { first, publication } = await scopedBatch(req, batchId);
  const end = await findMetadata(req, { ...forBatch(batchId), ...(anchor ? { revisionId: { equals: anchor } } : {}) }, '-revision');
  if (!end || !Number.isSafeInteger(end.revision) || end.revision < 1) throw observationUnavailable();
  // Capture an exact cutoff before loading body columns. Do not mix in a concurrent append.
  const { docs } = await req.payload.find({ collection, ...local(req), pagination: false, sort: 'revision',
    where: { ...forBatch(batchId), revision: { less_than_equal: end.revision } } });
  const rows = docs.map(row => {
    const body = storedRevisionSchema.safeParse(row.body);
    if (!body.success || row.publication !== publication.id || row.actor !== first.actor || !matchingRevision(row, body.data)
      || (body.data.kind === 'create' && body.data.publication.versionKey !== publication.versionKey)) throw observationUnavailable();
    return body.data;
  });
  if (rows[0]?.revisionId !== first.revisionId || rows.at(-1)?.revisionId !== end.revisionId) throw observationUnavailable();
  return { rows, publication, fingerprint: end.fingerprint };
}

const receipt = ({ batchId, revisionId, revision, factId, recordedAt }: StoredRevision) => ({ batchId, revisionId, revision, factId, recordedAt });
export type ObservationReceipt = ReturnType<typeof receipt>;
export type SaveObservationInput = { command: Extract<ObservationCommandInput, { kind: 'create' }> }
  | { batchId: string; command: Exclude<ObservationCommandInput, { kind: 'create' }> };
const saveInput = z.strictObject({ batchId: key.optional(), command: z.unknown() });
export type SaveObservationPhotoInput = { batchId: string; command: PhotoCommandInput; file: File };
const photoSaveInput = z.strictObject({ batchId: key, command: z.unknown(), file: z.instanceof(File) });
const findReceipt = (req: PayloadRequest, actorId: number, requestKey: string) =>
  findMetadata(req, { actor: { equals: actorId }, requestKey: { equals: requestKey } });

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
    return persist(req, user.id, batchId, command, () => raw);
  });
}

/** Server-only multipart boundary. The actor comes from session auth and the photo ID from this service. */
export async function saveObservationPhoto(payload: Payload, actor: PayloadRequest['user'], input: SaveObservationPhotoInput): Promise<ObservationReceipt> {
  // Never run the decoder under SQLite's write lock. Existing receipts need only
  // the source digest, so replay is independent of changes to the encoder.
  const { batchId, command, upload } = await withObservationRequest(payload, actor, false, async (req, user) => {
    if (user.role !== 'baker') throw observationDenied();
    const envelope = photoSaveInput.safeParse(input);
    if (!envelope.success) throw invalid();
    const { batchId, command: raw, file } = envelope.data;
    const parsed = photoCommandSchema.safeParse(raw);
    if (!parsed.success) throw invalid();
    await scopedBatch(req, batchId);
    if (!file.size || file.size > maxPhotoInputBytes) throw invalidPhoto();
    const bytes = Buffer.from(await file.arrayBuffer());
    const inputDigest = photoDigest(bytes);
    const previous = await findReceipt(req, user.id, parsed.data.requestKey);
    return { batchId, command: parsed.data, upload: { inputDigest, photo: previous ? undefined : await normalizePhoto(bytes) } };
  });
  const candidate = input.command;
  return withObservationRequest(payload, actor, true, (req, user) => persist(req, user.id, batchId, command, () => {
    const photoId = randomUUID();
    return candidate.kind === 'append' ? { ...candidate, fact: { ...candidate.fact, photoId } }
      : { ...candidate, after: { ...candidate.after, photoId } };
  }, upload));
}

async function persist(req: PayloadRequest, actorId: number, batchId: string | undefined,
  command: z.output<typeof commandSchema> | z.output<typeof photoCommandSchema>, revisionCommand: () => unknown,
  upload?: { inputDigest: string; photo?: Awaited<ReturnType<typeof normalizePhoto>> }): Promise<ObservationReceipt> {
  // Omit an absent input digest to preserve fingerprints for existing text-only commands.
  const fingerprint = createHash('sha256').update(JSON.stringify({ schemaVersion: 1, batchId, command, inputDigest: upload?.inputDigest })).digest('hex');
  const previous = await findReceipt(req, actorId, command.requestKey);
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
    revision = prepareRevision(existing?.rows ?? [], { batchId: target, revisionId: randomUUID(), actorId,
      recordedAt: new Date().toISOString() }, revisionCommand(), publication);
  } catch (error) {
    if (error instanceof DossierError) {
      if (error.code === 'stale') throw new APIError('Partia ma nowszą wersję.', 409);
      if (error.code === 'conflict') throw new APIError('Polecenie koliduje z historią partii.', 409, { factId: error.factId });
      throw observationUnavailable();
    }
    if (error instanceof z.ZodError) throw observationUnavailable();
    throw error;
  }
  const photoId = introducedPhoto(revision);
  const photo = upload?.photo;
  if (Boolean(photoId) !== Boolean(photo) || (upload && !photo)) throw observationUnavailable();
  const row = await req.payload.create({ collection, ...local(req), data: { batchId: target, revisionId: revision.revisionId,
    revision: revision.revision, actor: actorId, publication: publication.id, requestKey: command.requestKey,
    fingerprint, schemaVersion: revision.schemaVersion, body: revision } });
  if (photoId && photo) await req.payload.create({ collection: photos, ...local(req), data: {
    batchId: target, photoId, introducedBy: row.id, ...photo } });
  return receipt(revision);
}

export async function readObservationPhoto(payload: Payload, actor: PayloadRequest['user'], batchId: string, photoId: string) {
  return withObservationRequest(payload, actor, false, async req => {
    if (!key.safeParse(batchId).success || !key.safeParse(photoId).success) throw observationUnavailable();
    const { rows } = await scopedHistory(req, batchId);
    projectDossier(rows, batchId);
    const introductions = rows.filter(row => introducedPhoto(row) === photoId);
    if (introductions.length !== 1) throw observationUnavailable();
    const introduction = await findMetadata(req, { ...forBatch(batchId), revisionId: { equals: introductions[0].revisionId } });
    if (!introduction) throw observationUnavailable();
    const { docs: [photo] } = await req.payload.find({ collection: photos, ...local(req), limit: 1, where: {
      ...forBatch(batchId), photoId: { equals: photoId }, introducedBy: { equals: introduction.id },
    } });
    const bytes = photo && storedPhotoBytes(photo);
    if (!bytes) throw observationUnavailable();
    return bytes;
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
