import { createHash, randomUUID } from 'node:crypto';
import { APIError, createLocalReq, type Access, type Payload, type PayloadRequest, type Where } from 'payload';
import { z } from 'zod';
import type { DemandRecommendation } from '../../../payload-types';
import {
  baselineSelectionSchema, batchSchema, buildDemandBaseline, getDemandDayBounds, validateBatchProposal,
  BaselineSelectionError, type BatchProposal, type DemandBaseline,
} from './baseline';
import { HourlySourceError, parseHourlySource } from './schema';

const key = z.uuid();
const id = z.int().positive();
const pageNumber = z.int().min(1).max(100_000);
const batchList = z.array(batchSchema).max(256).optional();
export const saveDemandBaselineSchema = z.strictObject({
  requestKey: key, selection: baselineSelectionSchema.extend({ batches: batchList }), recalculatedFromId: id.optional(),
});
export const correctDemandRecommendationSchema = z.strictObject({
  recommendationKey: key, requestKey: key, originalId: id, expectedHeadId: id,
  quantity: z.int().nonnegative(), reason: z.string().trim().min(1).max(500), batches: batchList,
});
export type SaveDemandBaselineCommand = z.input<typeof saveDemandBaselineSchema>;
export type CorrectDemandRecommendationCommand = z.input<typeof correctDemandRecommendationSchema>;

export type DemandOriginalBody = {
  kind: 'original'; baseline: Extract<DemandBaseline, { kind: 'qualified' }>;
  sourceDigest: string; recalculatedFromId: number | null;
};
export type DemandCorrectionBody = {
  kind: 'correction'; originalId: number; predecessorId: number; quantity: number;
  batchProposal: BatchProposal; reason: string; retrospective: boolean;
};
type Body = DemandOriginalBody | DemandCorrectionBody;
export type DemandRevisionSummary = {
  id: number; recommendationKey: string; revision: number; actorId: number; createdAt: string;
};
export type DemandRevision<T extends Body = Body> = DemandRevisionSummary & { schemaVersion: 1; body: T };

const collection = 'demand-recommendations' as const;
const denied = () => new APIError('Historia rekomendacji wymaga konta administratora.', 403);
const missing = () => new APIError('Nie znaleziono rekomendacji lub wersji.', 404);
const conflict = (message: string) => new APIError(message, 409);
const unconfirmed = () => new APIError('Nie potwierdzono operacji. Otwórz historię lub ponów zapis z tym samym kluczem.', 503);

const reader = Symbol('demand recommendation reader');
type ScopedRequest = PayloadRequest & { [reader]?: number };
const writers = new WeakMap<PayloadRequest, number>();
const live = (req: PayloadRequest) => {
  const id = req.transactionID;
  return (typeof id === 'string' || typeof id === 'number') && Object.hasOwn(req.payload.db.sessions ?? {}, String(id));
};
export const demandRecommendationRead: Access = ({ req }) => {
  // Payload proxies req during query-path permission checks. The non-enumerable
  // symbol stays on the underlying request and is not a client context flag.
  const ownerId = (req as ScopedRequest)[reader];
  return req.user?.role === 'administrator' && ownerId === req.user.id ? { actor: { equals: ownerId } } : false;
};
export const demandRecommendationAppend: Access = ({ req }) => req.user?.role === 'administrator' && writers.get(req) === req.user.id && live(req);

async function scoped<T>(payload: Payload, actor: PayloadRequest['user'], append: boolean, work: (req: PayloadRequest) => Promise<T>) {
  if (actor?.role !== 'administrator') throw denied();
  const req: ScopedRequest = await createLocalReq({ user: actor }, payload);
  Object.defineProperty(req, reader, { value: actor.id, configurable: true });
  try {
    if (!append) return await work(req);
    let tx;
    try { tx = await payload.db.beginTransaction(); }
    catch { throw conflict('Historia jest zajęta. Ponów zapis z tym samym kluczem.'); }
    if (tx == null) throw unconfirmed();
    req.transactionID = tx;
    try {
      if (!live(req)) throw unconfirmed();
      writers.set(req, actor.id);
      const result = await work(req);
      if (!live(req)) throw unconfirmed();
      try { await payload.db.commitTransaction(tx); } catch { throw unconfirmed(); }
      return result;
    } catch (error) {
      try { await payload.db.rollbackTransaction(tx); } catch { throw unconfirmed(); }
      if (error instanceof APIError || error instanceof z.ZodError || error instanceof BaselineSelectionError || error instanceof HourlySourceError) throw error;
      throw unconfirmed();
    }
  } finally { writers.delete(req); delete req[reader]; }
}

const hash = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
// Commands are parsed by strict, ordered Zod shapes before fingerprinting.
const fingerprintOf = (kind: Body['kind'], command: object) => hash(JSON.stringify([kind, command]));
const options = (req: PayloadRequest) => ({ collection, req, overrideAccess: false as const, depth: 0 });
const inKey = (recommendationKey: string) => ({ recommendationKey: { equals: recommendationKey } });
const summary = ({ id, actor, recommendationKey, revision, createdAt }: Pick<DemandRecommendation, 'id' | 'actor' | 'recommendationKey' | 'revision' | 'createdAt'>): DemandRevisionSummary => ({
  id, actorId: typeof actor === 'number' ? actor : actor.id, recommendationKey, revision, createdAt,
});
function dto(doc: DemandRecommendation): DemandRevision {
  const body = doc.body as Body;
  if (doc.schemaVersion !== 1 || body?.kind !== (doc.revision === 1 ? 'original' : 'correction')) throw unconfirmed();
  return { ...summary(doc), schemaVersion: 1, body };
}
function originalDTO(doc: DemandRecommendation): DemandRevision<DemandOriginalBody> {
  const value = dto(doc);
  if (value.body.kind !== 'original') throw missing();
  return { ...value, body: value.body };
}
async function findOne(req: PayloadRequest, where: Where, sort?: string) {
  return (await req.payload.find({ ...options(req), where, sort, limit: 1 })).docs[0];
}
async function replay(req: PayloadRequest, requestKey: string, fingerprint: string) {
  const prior = await findOne(req, { requestKey: { equals: requestKey } });
  if (prior && prior.fingerprint !== fingerprint) throw conflict('Klucz ponowienia dotyczy innej treści.');
  return prior;
}
async function append(req: PayloadRequest, recommendationKey: string, revision: number, requestKey: string, fingerprint: string, createdAt: string, body: Body, sourceRevision?: string) {
  return req.payload.create({ ...options(req), data: {
    recommendationKey, revision, actor: req.user!.id, requestKey, fingerprint, createdAt, sourceRevision, schemaVersion: 1, body,
  } });
}

export function saveDemandBaseline(payload: Payload, actor: PayloadRequest['user'], raw: SaveDemandBaselineCommand, bytes: Uint8Array) {
  return scoped(payload, actor, true, async req => {
    const command = saveDemandBaselineSchema.parse(raw);
    command.selection.comparableDates.sort((a, b) => a.date.localeCompare(b.date));
    const source = parseHourlySource(bytes);
    const sourceDigest = hash(bytes);
    const fingerprint = fingerprintOf('original', { ...command, sourceDigest });
    const retry = await replay(req, command.requestKey, fingerprint);
    if (retry) return originalDTO(retry);

    const sourceRevision = JSON.stringify([source.sourceId, source.sourceVersion]);
    const used = await findOne(req, { sourceRevision: { equals: sourceRevision } });
    if (used && originalDTO(used).body.sourceDigest !== sourceDigest) throw conflict('Ta wersja źródła ma już inną zawartość.');
    if (command.recalculatedFromId !== undefined) {
      const parent = await findOne(req, { id: { equals: command.recalculatedFromId }, revision: { equals: 1 } });
      if (!parent) throw missing();
      const prior = originalDTO(parent).body.baseline;
      const { sku, zone, locationId, targetDate } = command.selection;
      if (sku !== prior.scope.sku || zone !== prior.scope.zone || locationId !== prior.scope.locationId || targetDate !== prior.scope.targetDate) {
        throw new BaselineSelectionError('Nowa rekomendacja musi dotyczyć tego samego dnia, SKU, lokalizacji i strefy.');
      }
      if (parent.sourceRevision === sourceRevision) throw conflict('Przeliczenie wymaga nowej wersji źródła.');
    }
    const cutoff = Date.now();
    const baseline = buildDemandBaseline(source, command.selection, cutoff);
    if (baseline.kind !== 'qualified') throw new BaselineSelectionError('Brak podstaw do zapisania rekomendacji.');
    return originalDTO(await append(req, randomUUID(), 1, command.requestKey, fingerprint, new Date(cutoff).toISOString(), {
      kind: 'original', baseline, sourceDigest, recalculatedFromId: command.recalculatedFromId ?? null,
    }, sourceRevision));
  });
}

export function correctDemandRecommendation(payload: Payload, actor: PayloadRequest['user'], raw: CorrectDemandRecommendationCommand) {
  return scoped(payload, actor, true, async req => {
    const command = correctDemandRecommendationSchema.parse(raw);
    const fingerprint = fingerprintOf('correction', command);
    const retry = await replay(req, command.requestKey, fingerprint);
    if (retry) return correctionDTO(retry);
    const { recommendationKey, originalId, expectedHeadId, requestKey, quantity, batches, reason } = command;
    const original = await findOne(req, { ...inKey(recommendationKey), id: { equals: originalId }, revision: { equals: 1 } });
    if (!original) throw missing();
    const head = await findOne(req, inKey(recommendationKey), '-revision');
    if (head?.id !== expectedHeadId) throw conflict('Historia została zmieniona. Otwórz aktualną wersję.');
    const target = originalDTO(original).body.baseline.scope;
    const batchProposal = validateBatchProposal(target, quantity, batches);
    const now = Date.now();
    const retrospective = now >= getDemandDayBounds(target.targetDate, target.zone).startMs;
    return correctionDTO(await append(req, recommendationKey, head.revision + 1, requestKey, fingerprint, new Date(now).toISOString(), {
      kind: 'correction', originalId, predecessorId: head.id, quantity, batchProposal, reason, retrospective,
    }));
  });
}

function correctionDTO(doc: DemandRecommendation): DemandRevision<DemandCorrectionBody> {
  const value = dto(doc);
  if (value.body.kind !== 'correction') throw missing();
  return { ...value, body: value.body };
}

export function listDemandRecommendations(payload: Payload, actor: PayloadRequest['user'], page = 1) {
  return scoped(payload, actor, false, async req => {
    const result = await payload.find({ ...options(req), where: { revision: { equals: 1 } }, page: pageNumber.parse(page), sort: '-id', limit: 20 });
    return { page, totalPages: result.totalPages, docs: result.docs.map(doc => {
      const { baseline } = originalDTO(doc).body;
      return { ...summary(doc), scope: baseline.scope, quantity: baseline.quantity };
    }) };
  });
}

export function readDemandRecommendation(payload: Payload, actor: PayloadRequest['user'], recommendationKey: string, selectedId?: number, page = 1) {
  return scoped(payload, actor, false, async req => {
    key.parse(recommendationKey);
    id.optional().parse(selectedId);
    pageNumber.parse(page);
    const where = inKey(recommendationKey);
    const head = await findOne(req, where, '-revision');
    if (!head) throw missing();
    const original = head.revision === 1 ? head : await findOne(req, { ...where, revision: { equals: 1 } });
    const selected = selectedId === undefined ? null : await findOne(req, { ...where, id: { equals: selectedId }, revision: { greater_than: 1, less_than_equal: head.revision } });
    if (!original || (selectedId !== undefined && !selected)) throw missing();
    const history = await payload.find({ ...options(req), where: { ...where, revision: { less_than_equal: head.revision } }, sort: '-revision', page, limit: 20,
      select: { actor: true, recommendationKey: true, revision: true, createdAt: true } });
    return { original: originalDTO(original), selected: selected ? correctionDTO(selected) : null, head: summary(head),
      history: { page, totalPages: history.totalPages, docs: history.docs.map(summary) } };
  });
}

export type DemandRecommendationList = Awaited<ReturnType<typeof listDemandRecommendations>>;
export type DemandRecommendationDetail = Awaited<ReturnType<typeof readDemandRecommendation>>;
