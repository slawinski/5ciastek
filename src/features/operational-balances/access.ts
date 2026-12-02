import { APIError, createLocalReq, type Access, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import type { PublicationOption } from './analyze';

const admissionAuthority = Symbol('sales-admission-service');
export function requireSalesAdministrator(user: PayloadRequest['user']) {
  if (user?.role !== 'administrator') throw new APIError('Brak dostępu do przyjęć sprzedaży.', 403);
  return user;
}
export const salesRead: Access = ({ req }) => req.user?.role === 'administrator';
export const salesAppend: Access = ({ req }) => {
  const id = req.transactionID;
  return req.user?.role === 'administrator' && req.context.salesAdmission === admissionAuthority
    && (typeof id === 'string' || typeof id === 'number') && Object.hasOwn(req.payload.db.sessions ?? {}, String(id));
};
export async function admissionRequest(payload: Payload, user: PayloadRequest['user']) {
  return createLocalReq({ user: requireSalesAdministrator(user), context: { salesAdmission: admissionAuthority } }, payload);
}

/** Read-only metadata boundary shared by the page and its independently callable action. */
export async function readSalesPublications(payload: Payload, user: PayloadRequest['user']): Promise<PublicationOption[]> {
  if (user?.role !== 'administrator') throw new APIError('Podgląd sprzedaży wymaga konta administratora.', 403);
  const result = await payload.find({ collection: 'publications', user, overrideAccess: false, depth: 0, pagination: false, limit: 0, sort: '-createdAt' });
  return result.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, name: z.object({ name: z.string() }).parse(doc.snapshot).name }));
}
