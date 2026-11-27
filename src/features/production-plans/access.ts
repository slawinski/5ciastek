import { APIError, type Access, type PayloadRequest } from 'payload';

const authority = Symbol.for('5ciastek.plan-service-append');
export function authorizePlanner(req: Pick<PayloadRequest, 'user'>, approval = false) {
  if (!req.user || !(approval ? req.user.role === 'administrator' : ['administrator', 'baker'].includes(req.user.role))) throw new APIError('Brak dostępu do planów produkcji.', 403);
  return req.user;
}
export const appendContext = () => ({ planAppend: authority });
export const trustedAppend: Access = ({ req }) => req.context.planAppend === authority && !!req.transactionID && ['administrator', 'baker'].includes(req.user?.role ?? '');

// The stored body contains the original publication. Filter the whole record,
// not only populated relationships, before REST/Local API serialize that body.
export const revisionRead: Access = async ({ req }) => {
  if (!req.user || !['administrator', 'baker'].includes(req.user.role)) return false;
  const publications = await req.payload.find({ collection: 'publications', req, overrideAccess: false, depth: 0, pagination: false, limit: 0 });
  const allowed = new Set(publications.docs.map(doc => doc.id));
  const revisions = await req.payload.find({ collection: 'plan-revisions', req, overrideAccess: true, depth: 0, pagination: false, limit: 0,
    where: req.user.role === 'administrator' ? undefined : { creator: { equals: req.user.id } } });
  const deniedPlans = new Set(revisions.docs.filter(doc => !doc.publications.every(id => allowed.has(typeof id === 'number' ? id : id.id))).map(doc => doc.planKey));
  return { id: { in: revisions.docs.filter(doc => !deniedPlans.has(doc.planKey)).map(doc => doc.id) } };
};
export const approvalRead: Access = async ({ req }) => {
  if (!req.user || !['administrator', 'baker'].includes(req.user.role)) return false;
  const revisions = await req.payload.find({ collection: 'plan-revisions', req, overrideAccess: false, depth: 0, pagination: false, limit: 0 });
  return { revision: { in: revisions.docs.map(doc => doc.id) } };
};
