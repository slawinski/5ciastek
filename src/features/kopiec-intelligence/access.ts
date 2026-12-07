import { APIError, type Access, type PayloadRequest } from 'payload';

// Registry identity survives separate Next bundles, but cannot arrive over JSON/REST.
const authority = Symbol.for('5ciastek.kopiec-intelligence-service');

export const intelligenceDenied = () => new APIError('Brak dostępu do Kopiec Intelligence.', 403);
export const intelligenceContext = () => ({ intelligenceAuthority: authority });
export const isIntelligenceRequest = (req: PayloadRequest) =>
  req.context.intelligenceAuthority === authority && req.user?.role === 'administrator';

export const intelligenceRead: Access = ({ req }) => isIntelligenceRequest(req)
  ? { owner: { equals: req.user?.id } } : false;
export const intelligenceAppend: Access = ({ req, data }) =>
  isIntelligenceRequest(req) && data?.owner === req.user?.id;

export function authorizeOwner(actor: PayloadRequest['user']) {
  if (actor?.role !== 'administrator') throw intelligenceDenied();
  return actor;
}
