import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import type { PublicationOption } from './analyze';

/** Read-only metadata boundary shared by the page and its independently callable action. */
export async function readSalesPublications(payload: Payload, user: PayloadRequest['user']): Promise<PublicationOption[]> {
  if (user?.role !== 'administrator') throw new APIError('Podgląd sprzedaży wymaga konta administratora.', 403);
  const result = await payload.find({ collection: 'publications', user, overrideAccess: false, depth: 0, pagination: false, limit: 0, sort: '-createdAt' });
  return result.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, name: z.object({ name: z.string() }).parse(doc.snapshot).name }));
}
