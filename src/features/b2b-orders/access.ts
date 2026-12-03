import { APIError, createLocalReq, type Access, type Payload, type PayloadRequest } from 'payload';

const authority = new WeakMap<PayloadRequest, number>();
export function authorizeOrder(actor: PayloadRequest['user']) {
  if (actor?.role !== 'administrator') throw new APIError('Brak dostępu do zamówień B2B.', 403);
  return actor;
}
export const orderRead: Access = ({ req }) => req.user?.role === 'administrator';
export const orderAppend: Access = ({ req }) => req.user?.role === 'administrator' && authority.get(req) === req.user.id
  && (typeof req.transactionID === 'string' || typeof req.transactionID === 'number')
  && Object.hasOwn(req.payload.db.sessions ?? {}, String(req.transactionID));

/** Authority is request-identity/actor scoped, never a serializable context flag. */
export async function orderTransaction<T>(payload: Payload, actor: PayloadRequest['user'], operation: (req: PayloadRequest) => Promise<T>): Promise<T> {
  const user = authorizeOrder(actor);
  const req = await createLocalReq({ user }, payload);
  let id;
  try { id = await payload.db.beginTransaction(); }
  catch { throw new APIError('Zamówienie jest zajęte. Ponów tę samą operację.', 409); }
  if (id == null) throw new APIError('Nie potwierdzono transakcji zamówienia.', 503);
  req.transactionID = id;
  try {
    if (!Object.hasOwn(payload.db.sessions ?? {}, String(id))) throw new APIError('Nie potwierdzono aktywnej transakcji zamówienia.', 503);
    authority.set(req, user.id);
    const result = await operation(req);
    try { await payload.db.commitTransaction(id); }
    catch { throw new APIError('Nie potwierdzono zapisu zamówienia. Sprawdź historię lub ponów tę samą operację.', 503); }
    return result;
  } catch (error) {
    await payload.db.rollbackTransaction(id);
    if (error instanceof APIError) throw error;
    throw new APIError('Nie potwierdzono odczytu lub zapisu zamówienia. Ponów tę samą operację.', 503);
  } finally { authority.delete(req); }
}
