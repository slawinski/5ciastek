import { APIError, type CollectionConfig } from 'payload';
import { approvalRead, revisionRead, trustedAppend } from '@/features/production-plans/access';
import { planBodySchema } from '@/features/production-plans/snapshot';

const immutable: Pick<CollectionConfig, 'hooks'> = { hooks: {
  beforeChange: [async ({ operation, data, req, collection }) => {
    if (operation !== 'create' || await trustedAppend({ req }) !== true || (collection.slug === 'plan-approvals' && req.user?.role !== 'administrator')) throw new APIError('Historia planu jest niezmienna.', 403);
    if (collection.slug === 'plan-revisions') {
      const body = planBodySchema.parse(data.body);
      if (data.schemaVersion !== body.schemaVersion || JSON.stringify([...new Set(body.items.map(item => item.publicationId))]) !== JSON.stringify(data.publications)) throw new APIError('Niezgodna treść planu.', 400);
    }
    return data;
  }],
  beforeDelete: [() => { throw new APIError('Historia planu jest niezmienna.', 403); }],
} };
export const PlanRevisions: CollectionConfig = {
  slug: 'plan-revisions', ...immutable,
  access: { read: revisionRead, create: trustedAppend, update: () => false, delete: () => false },
  indexes: [{ fields: ['planKey', 'version'], unique: true }, { fields: ['author', 'requestKey'], unique: true }],
  fields: [
    { name: 'planKey', type: 'text', required: true, index: true }, { name: 'version', type: 'number', required: true },
    { name: 'creator', type: 'relationship', relationTo: 'users', required: true }, { name: 'author', type: 'relationship', relationTo: 'users', required: true },
    { name: 'previousRevision', type: 'relationship', relationTo: 'plan-revisions' },
    { name: 'requestKey', type: 'text', required: true }, { name: 'fingerprint', type: 'text', required: true },
    { name: 'schemaVersion', type: 'number', required: true }, { name: 'body', type: 'json', required: true },
    { name: 'publications', type: 'relationship', relationTo: 'publications', hasMany: true, required: true },
  ],
};
export const PlanApprovals: CollectionConfig = {
  slug: 'plan-approvals', ...immutable,
  access: { read: approvalRead, create: trustedAppend, update: () => false, delete: () => false },
  indexes: [{ fields: ['planKey', 'number'], unique: true }, { fields: ['approver', 'requestKey'], unique: true }],
  fields: [
    { name: 'planKey', type: 'text', required: true, index: true }, { name: 'number', type: 'number', required: true },
    { name: 'revision', type: 'relationship', relationTo: 'plan-revisions', required: true, unique: true },
    { name: 'previousApproval', type: 'relationship', relationTo: 'plan-approvals' },
    { name: 'approver', type: 'relationship', relationTo: 'users', required: true },
    { name: 'requestKey', type: 'text', required: true }, { name: 'fingerprint', type: 'text', required: true },
  ],
};
