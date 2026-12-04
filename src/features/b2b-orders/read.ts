import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import { authorizeOrder, orderTransaction } from './access';
import { orderKeySchema, requiredAcknowledgments } from './commands';
import { evaluateCapacity } from './capacity';
import { toOrderRevision, toOrderVerification, toOrderConfirmation } from './service';
import { OrderSourceFailure } from './failures';

const pageSchema = z.number().int().positive().safe();
const idSchema = z.number().int().positive().safe().nullable().optional();
export const orderSelectionSchema = z.strictObject({ orderKey: orderKeySchema, revisionId: idSchema, verificationId: idSchema, revisionPage: pageSchema.optional(), verificationPage: pageSchema.optional() });
export type OrderSelection = z.infer<typeof orderSelectionSchema>;
export interface OrderPage<T> { docs: T[]; page: number; totalDocs: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean }
function pageOf<T>(result: { docs: T[]; page?: number; totalDocs: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean }): OrderPage<T> {
  return { docs: result.docs, page: result.page ?? 1, totalDocs: result.totalDocs, totalPages: result.totalPages, hasNextPage: result.hasNextPage, hasPrevPage: result.hasPrevPage };
}
const revisionSelect = { orderKey: true, version: true, createdAt: true } as const;
const verificationSelect = { orderKey: true, sequence: true, revision: true, createdAt: true } as const;
const notFound = () => new APIError('Nie znaleziono wskazanej historii.', 404);

/** Recent revision metadata only: no contact, source excerpt, contract or hydrated body. */
export async function listOrders(payload: Payload, actor: PayloadRequest['user'], page = 1) {
  authorizeOrder(actor); pageSchema.parse(page);
  return orderTransaction(payload, actor, async req => pageOf(await payload.find({ collection: 'b2b-order-revisions', req, overrideAccess: false, depth: 0, select: revisionSelect, sort: '-id', limit: 20, page })));
}

/** Every query shares one actual transaction; historical values never re-read sources. */
export async function readOrder(payload: Payload, actor: PayloadRequest['user'], raw: OrderSelection) {
  authorizeOrder(actor);
  const selection = orderSelectionSchema.parse(raw);
  return orderTransaction(payload, actor, async req => {
    const common = { req, overrideAccess: false, depth: 0 } as const;
    const where = { orderKey: { equals: selection.orderKey } };
    const headDoc = (await payload.find({ ...common, collection: 'b2b-order-revisions', where, sort: '-version', limit: 1 })).docs[0];
    if (!headDoc) throw notFound();
    const head = toOrderRevision(headDoc);
    const latestDoc = (await payload.find({ ...common, collection: 'b2b-order-verifications', where, sort: '-sequence', limit: 1 })).docs[0];
    const latestVerification = latestDoc ? toOrderVerification(latestDoc) : null;
    const headCheckDoc = (await payload.find({ ...common, collection: 'b2b-order-verifications', where: { and: [where, { revision: { equals: head.id } }] }, sort: '-sequence', limit: 1 })).docs[0];
    const headVerification = headCheckDoc ? toOrderVerification(headCheckDoc) : null;
    const receiptDoc = (await payload.find({ ...common, collection: 'b2b-order-confirmations', where, limit: 1 })).docs[0];
    const confirmation = receiptDoc ? toOrderConfirmation(receiptDoc) : null;
    let selectedVerification = null;
    if (selection.verificationId != null) {
      const doc = (await payload.find({ ...common, collection: 'b2b-order-verifications', where: { and: [where, { id: { equals: selection.verificationId } }] }, limit: 1 })).docs[0];
      if (!doc) throw notFound();
      selectedVerification = toOrderVerification(doc);
    }
    // A verification-only URL pins its own revision, never the current head.
    const revisionId = selection.revisionId ?? selectedVerification?.revisionId ?? head.id;
    if (selectedVerification && selectedVerification.revisionId !== revisionId) throw notFound();
    const selectedDoc = revisionId === head.id ? headDoc : (await payload.find({ ...common, collection: 'b2b-order-revisions', where: { and: [where, { id: { equals: revisionId } }] }, limit: 1 })).docs[0];
    if (!selectedDoc) throw notFound();
    const selectedRevision = toOrderRevision(selectedDoc);
    if (selection.verificationId == null) {
      const doc = (await payload.find({ ...common, collection: 'b2b-order-verifications', where: { and: [where, { revision: { equals: revisionId } }] }, sort: '-sequence', limit: 1 })).docs[0];
      selectedVerification = doc ? toOrderVerification(doc) : null;
    }
    const revisions = pageOf(await payload.find({ ...common, collection: 'b2b-order-revisions', where, select: revisionSelect, sort: '-version', limit: 20, page: selection.revisionPage ?? 1 }));
    const checks = await payload.find({ ...common, collection: 'b2b-order-verifications', where, select: verificationSelect, sort: '-sequence', limit: 20, page: selection.verificationPage ?? 1 });
    const verifications = pageOf({ ...checks, docs: checks.docs.map(doc => ({ id: doc.id, orderKey: doc.orderKey, sequence: doc.sequence, createdAt: doc.createdAt, revisionId: typeof doc.revision === 'number' ? doc.revision : doc.revision.id })) });
    const capacity = !confirmation && headVerification ? evaluateCapacity(headVerification.body.snapshot.input, new Date().toISOString()) : null;
    return { orderKey: head.orderKey, head, latestVerification, headVerification, confirmation, selectedRevision, selectedVerification, revisions, verifications,
      readOnly: !!confirmation || selection.revisionId != null || selection.verificationId != null,
      confirmationPreview: capacity ? { verificationId: headVerification!.id, revisionId: head.id, capacity, requiredAcknowledgments: requiredAcknowledgments(capacity) } : null };
  });
}
export type OrderDetail = Awaited<ReturnType<typeof readOrder>>;
export type RecentOrders = Awaited<ReturnType<typeof listOrders>>;

/** Server-access checked source options, bounded independently from order loading. */
export async function loadOrderMetadata(payload: Payload, actor: PayloadRequest['user'], page = 1) {
  const user = authorizeOrder(actor); pageSchema.parse(page);
  try {
    const result = await payload.find({ collection: 'publications', user, overrideAccess: false, depth: 0, sort: '-id', limit: 100, page, select: { versionKey: true, snapshot: true } });
    const options = result.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, name: z.object({ name: z.string().min(1).max(200) }).parse(doc.snapshot).name }));
    return { options, page: result.page ?? 1, totalDocs: result.totalDocs, totalPages: result.totalPages, hasNextPage: result.hasNextPage, hasPrevPage: result.hasPrevPage, emptyMessage: result.totalDocs === 0 ? 'Brak dostępnych publikacji' : options.length ? null : 'Brak publikacji na tej stronie.' };
  } catch { throw new OrderSourceFailure(); }
}
export type OrderMetadata = Awaited<ReturnType<typeof loadOrderMetadata>>;
