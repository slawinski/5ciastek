import { APIError, createLocalReq, type Payload, type PayloadRequest } from 'payload';

const authority = new WeakMap<object, { req: PayloadRequest; actorId: number; role: 'baker' | 'administrator'; transactionId?: string | number }>();
// Payload wraps req in a proxy during query permission checks. The opaque
// context token survives that wrapper; a client-supplied lookalike does not.
const grantFor = (req: PayloadRequest) => authority.get(req.context?.fermentation as object);
export const observationUnavailable = () => new APIError('Obserwacja fermentacji jest niedostępna.', 404);
export const observationDenied = () => new APIError('Brak dostępu do obserwacji fermentacji.', 403);
export const observationUnconfirmed = () => new APIError('Nie potwierdzono operacji. Ponów tę samą operację.', 503);

export function observationRead({ req }: { req: PayloadRequest }) {
  const grant = grantFor(req);
  return Boolean(grant && req.user?.id === grant.actorId && req.user.role === grant.role);
}

export function observationAppend({ req }: { req: PayloadRequest }) {
  const grant = grantFor(req);
  const id = grant?.transactionId;
  return grant?.req === req && observationRead({ req }) && req.user?.role === 'baker' && id !== undefined && req.transactionID === id
    && Object.hasOwn(req.payload.db.sessions ?? {}, String(id));
}

// Only server callers supply actor, from the authenticated recipe session. Reload the
// account inside the write transaction rather than trusting its session-time role.
export async function withObservationRequest<T>(payload: Payload, actor: PayloadRequest['user'], write: boolean,
  operation: (req: PayloadRequest, user: NonNullable<PayloadRequest['user']>) => Promise<T>): Promise<T> {
  if (!actor || !Number.isSafeInteger(actor.id)) throw observationDenied();
  const token = {};
  const req = await createLocalReq({ user: actor, context: { fermentation: token } }, payload);
  let id: string | number | undefined;
  if (write) {
    try { id = (await payload.db.beginTransaction()) ?? undefined; }
    catch { throw new APIError('Zapis jest zajęty. Ponów tę samą operację.', 409); }
    if (id === undefined) throw observationUnconfirmed();
    req.transactionID = id;
  }
  try {
    if (id !== undefined && !Object.hasOwn(payload.db.sessions ?? {}, String(id))) throw observationUnconfirmed();
    const user = await payload.findByID({ collection: 'users', id: actor.id, req, overrideAccess: false, depth: 0, disableErrors: true });
    if (!user || (user.role !== 'baker' && (write || user.role !== 'administrator'))) throw observationDenied();
    req.user = user;
    authority.set(token, { req, actorId: user.id, role: user.role, transactionId: id });
    const result = await operation(req, user);
    if (id !== undefined) {
      if (!observationAppend({ req })) throw observationUnconfirmed();
      await payload.db.commitTransaction(id);
    }
    return result;
  } catch (error) {
    if (id !== undefined) {
      try { await payload.db.rollbackTransaction(id); }
      catch { throw observationUnconfirmed(); }
    }
    if (error instanceof APIError && error.status < 500) throw error;
    if (write) throw observationUnconfirmed();
    throw observationUnavailable();
  } finally { authority.delete(token); }
}
