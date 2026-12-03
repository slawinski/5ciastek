import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import type { B2BOrderRevision, B2BOrderVerification, B2BOrderConfirmation } from '../../../payload-types';
import { authorizeOrder, orderTransaction } from './access';
import { canonical, digest, saveOrderSchema, verifyOrderSchema, confirmOrderSchema, revisionBodySchema, verificationBodySchema, confirmationBodySchema, requiredAcknowledgments, type SaveOrderCommand, type VerifyOrderCommand, type ConfirmOrderCommand } from './commands';
import { publicationEvidenceSchema, withinCommandBound, type PublicationEvidence, type RawDraft } from './schema';
import { freezeVerification } from './snapshot';
import { evaluateCapacity, type CapacityResult } from './capacity';

export { requiredAcknowledgments } from './commands';
const ref = (value: number | { id: number }): number => typeof value === 'number' ? value : value.id;
export const toOrderRevision = (doc: B2BOrderRevision) => ({ id: doc.id, orderKey: doc.orderKey, version: doc.version, actor: ref(doc.actor), createdAt: doc.createdAt, body: revisionBodySchema.parse(doc.body) });
export const toOrderVerification = (doc: B2BOrderVerification) => ({ id: doc.id, orderKey: doc.orderKey, sequence: doc.sequence, revisionId: ref(doc.revision), actor: ref(doc.actor), createdAt: doc.createdAt, body: verificationBodySchema.parse(doc.body) });
export const toOrderConfirmation = (doc: B2BOrderConfirmation) => ({ id: doc.id, orderKey: doc.orderKey, revisionId: ref(doc.revision), verificationId: ref(doc.verification), actor: ref(doc.actor), createdAt: doc.createdAt, body: confirmationBodySchema.parse(doc.body) });
export type OrderRevision = ReturnType<typeof toOrderRevision>;
export type OrderVerification = ReturnType<typeof toOrderVerification>;
export type OrderConfirmation = ReturnType<typeof toOrderConfirmation>;

export class IntakeIdentityConflict extends APIError {
  constructor(public readonly existingOrderKey: string) { super('Ten identyfikator przyjęcia ma już zapisane zamówienie.', 409); }
}
export class QualificationConflict extends APIError {
  constructor(public readonly capacity: CapacityResult) { super('Potwierdź aktualny zakres ograniczeń i braków nową świadomą decyzją.', 409); }
}
const conflict = () => new APIError('Zamówienie lub weryfikacja zostały zmienione. Otwórz aktualny stan.', 409);
function commandFingerprint(kind: string, actor: number, command: SaveOrderCommand | VerifyOrderCommand | ConfirmOrderCommand): string {
  return digest({ schemaVersion: 1, kind, actor, content: { ...command, requestKey: undefined } });
}
function bound(command: object) {
  if (!withinCommandBound(JSON.stringify(command))) throw new APIError('Polecenie przekracza 256 KiB UTF-8.', 400);
}
function replayMatches(stored: { fingerprint: string }, fingerprint: string) {
  if (stored.fingerprint !== fingerprint) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409);
}
const intakeIdentity = (input: RawDraft): string => canonical([
  z.string().trim().min(1).max(128).parse(input.source.namespace),
  z.string().trim().min(1).max(128).parse(input.source.customerReference),
  z.string().trim().min(1).max(128).parse(input.source.orderReference),
]);
async function state(payload: Payload, req: PayloadRequest, orderKey: string) {
  const head = (await payload.find({ collection: 'b2b-order-revisions', req, overrideAccess: false, depth: 0, where: { orderKey: { equals: orderKey } }, sort: '-version', limit: 1 })).docs[0];
  const verification = (await payload.find({ collection: 'b2b-order-verifications', req, overrideAccess: false, depth: 0, where: { orderKey: { equals: orderKey } }, sort: '-sequence', limit: 1 })).docs[0];
  const confirmation = (await payload.find({ collection: 'b2b-order-confirmations', req, overrideAccess: false, depth: 0, where: { orderKey: { equals: orderKey } }, limit: 1 })).docs[0];
  return { head, verification, confirmation };
}
function expected(current: Awaited<ReturnType<typeof state>>, command: SaveOrderCommand | VerifyOrderCommand | ConfirmOrderCommand) {
  if ((current.head?.id ?? null) !== command.expectedRevisionId || (current.verification?.id ?? null) !== command.expectedVerificationId || (current.confirmation?.id ?? null) !== command.expectedConfirmationId) throw conflict();
  if (current.confirmation) throw new APIError('Potwierdzone zamówienie jest tylko do odczytu.', 409);
}

export async function saveOrder(payload: Payload, actor: PayloadRequest['user'], raw: SaveOrderCommand): Promise<OrderRevision> {
  const user = authorizeOrder(actor); bound(raw);
  const command = saveOrderSchema.parse(raw), fingerprint = commandFingerprint('save', user.id, command);
  return orderTransaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'b2b-order-revisions', req, overrideAccess: false, depth: 0, where: { and: [{ actor: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) { replayMatches(replay, fingerprint); return toOrderRevision(replay); }
    const current = await state(payload, req, command.orderKey); expected(current, command);
    const identity = intakeIdentity(command.input);
    if (current.head) {
      if (identity !== intakeIdentity(revisionBodySchema.parse(current.head.body).input)) throw new APIError('Tożsamość przyjęcia nie może zostać zmieniona.', 409);
    } else {
      const existing = (await payload.find({ collection: 'b2b-order-revisions', req, overrideAccess: false, depth: 0, where: { knownIntakeIdentity: { equals: identity } }, limit: 1 })).docs[0];
      if (existing) throw new IntakeIdentityConflict(existing.orderKey);
    }
    return toOrderRevision(await payload.create({ collection: 'b2b-order-revisions', req, overrideAccess: false, depth: 0, data: {
      orderKey: command.orderKey, version: (current.head?.version ?? 0) + 1, previousRevision: current.head?.id,
      knownIntakeIdentity: current.head ? undefined : identity, actor: user.id, requestKey: command.requestKey, fingerprint,
      schemaVersion: 1, body: { schemaVersion: 1, input: command.input },
    } }));
  });
}

async function publications(payload: Payload, req: PayloadRequest, input: RawDraft): Promise<PublicationEvidence> {
  const ids = [...new Set(input.agreement.rows.flatMap(row => row.publicationId === null ? [] : [row.publicationId]))];
  if (!ids.length) return { status: 'read', publications: [] };
  try {
    const result = await payload.find({ collection: 'publications', req, overrideAccess: false, depth: 0, where: { id: { in: ids } }, pagination: false, limit: 100 });
    return publicationEvidenceSchema.parse({ status: 'read', publications: result.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, ...z.object({ name: z.string().min(1).max(200), code: z.string().max(128).optional() }).parse(doc.snapshot) })) });
  } catch {
    // A readable source failure can be frozen only while this transaction still works.
    if (!Object.hasOwn(payload.db.sessions ?? {}, String(req.transactionID))) throw new APIError('Nie potwierdzono aktywnej transakcji.', 503);
    await payload.count({ collection: 'b2b-order-revisions', req, overrideAccess: false, where: { id: { equals: -1 } } });
    return { status: 'failed' };
  }
}

export async function verifyOrder(payload: Payload, actor: PayloadRequest['user'], raw: VerifyOrderCommand): Promise<OrderVerification> {
  const user = authorizeOrder(actor); bound(raw);
  const command = verifyOrderSchema.parse(raw), fingerprint = commandFingerprint('verify', user.id, command);
  return orderTransaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'b2b-order-verifications', req, overrideAccess: false, depth: 0, where: { and: [{ actor: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) { replayMatches(replay, fingerprint); return toOrderVerification(replay); }
    const current = await state(payload, req, command.orderKey); expected(current, command);
    if (!current.head || current.head.id !== command.revisionId) throw conflict();
    const revision = revisionBodySchema.parse(current.head.body);
    const input = { ...revision.input, checks: command.checks };
    const sources = await publications(payload, req, input);
    const snapshot = freezeVerification(input, sources, new Date().toISOString());
    return toOrderVerification(await payload.create({ collection: 'b2b-order-verifications', req, overrideAccess: false, depth: 0, data: {
      orderKey: command.orderKey, sequence: (current.verification?.sequence ?? 0) + 1, revision: current.head.id, previousVerification: current.verification?.id,
      actor: user.id, requestKey: command.requestKey, fingerprint, schemaVersion: 1,
      body: { schemaVersion: 1, revisionDigest: digest(revision), checks: command.checks, note: command.note, snapshot },
    } }));
  });
}

export async function confirmOrder(payload: Payload, actor: PayloadRequest['user'], raw: ConfirmOrderCommand): Promise<OrderConfirmation> {
  const user = authorizeOrder(actor); bound(raw);
  const command = confirmOrderSchema.parse(raw), fingerprint = commandFingerprint('confirm', user.id, command);
  return orderTransaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'b2b-order-confirmations', req, overrideAccess: false, depth: 0, where: { and: [{ actor: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) { replayMatches(replay, fingerprint); return toOrderConfirmation(replay); }
    const current = await state(payload, req, command.orderKey);
    if (current.confirmation) {
      const receipt = toOrderConfirmation(current.confirmation);
      if (receipt.revisionId !== command.revisionId || receipt.verificationId !== command.verificationId || canonical(receipt.body.decision) !== canonical(command.decision)) throw conflict();
      return receipt;
    }
    expected(current, command);
    if (!current.head || !current.verification || current.head.id !== command.revisionId || current.verification.id !== command.verificationId || ref(current.verification.revision) !== current.head.id) throw conflict();
    const revision = revisionBodySchema.parse(current.head.body), verification = verificationBodySchema.parse(current.verification.body);
    if (verification.revisionDigest !== digest(revision) || canonical(verification.snapshot.input) !== canonical({ ...revision.input, checks: verification.checks })) throw new APIError('Nie potwierdzono integralności weryfikacji.', 503);
    if (verification.snapshot.commercial.status !== 'passed') throw new APIError('Warunki zamówienia nie przeszły weryfikacji.', 400);
    const capacity = evaluateCapacity(verification.snapshot.input, new Date().toISOString());
    if (requiredAcknowledgments(capacity).some(scope => !command.decision.acknowledgments.includes(scope))) throw new QualificationConflict(capacity);
    return toOrderConfirmation(await payload.create({ collection: 'b2b-order-confirmations', req, overrideAccess: false, depth: 0, data: {
      orderKey: command.orderKey, revision: current.head.id, verification: current.verification.id,
      actor: user.id, requestKey: command.requestKey, fingerprint, schemaVersion: 1,
      body: { schemaVersion: 1, revisionDigest: digest(revision), verificationDigest: digest(verification), decision: command.decision, capacity },
    } }));
  });
}
