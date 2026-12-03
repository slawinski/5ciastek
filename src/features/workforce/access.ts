import { APIError, createLocalReq, type Access, type Payload, type PayloadRequest } from 'payload';
const authority = Symbol('workforce-service');
export function manager(user: PayloadRequest['user']) { if (user?.role !== 'administrator') throw new APIError('Brak dostępu do grafików.', 403); return user; }
export const workforceRead: Access = ({ req }) => req.user?.role === 'administrator';
export const workforceAppend: Access = ({ req }) => req.user?.role === 'administrator' && req.context.workforce === authority
  && (typeof req.transactionID === 'string' || typeof req.transactionID === 'number') && Object.hasOwn(req.payload.db.sessions ?? {}, String(req.transactionID));
export const workforceRequest = (payload: Payload, actor: PayloadRequest['user']) => createLocalReq({ user: manager(actor), context: { workforce: authority } }, payload);
