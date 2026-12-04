import { APIError, type CollectionConfig } from 'payload';
import { orderAppend, orderRead } from '@/features/b2b-orders/access';
import { revisionBodySchema, verificationBodySchema, confirmationBodySchema } from '@/features/b2b-orders/commands';

const immutable: Pick<CollectionConfig, 'access' | 'hooks' | 'lockDocuments' | 'admin'> = {
  lockDocuments: false,
  admin: { hidden: true },
  access: { admin: () => false, read: orderRead, create: orderAppend, update: () => false, delete: () => false },
  hooks: {
    beforeChange: [({ operation, data, req, collection }) => {
      if (operation !== 'create' || orderAppend({ req }) !== true || data.actor !== req.user?.id || data.schemaVersion !== 1) throw new APIError('Historia zamówienia jest niezmienna.', 403);
      if (collection.slug === 'b2b-order-revisions') revisionBodySchema.parse(data.body);
      else if (collection.slug === 'b2b-order-verifications') verificationBodySchema.parse(data.body);
      else confirmationBodySchema.parse(data.body);
      return data;
    }],
    beforeDelete: [() => { throw new APIError('Historia zamówienia jest niezmienna.', 403); }],
  },
};
const common = [
  { name: 'orderKey', type: 'text', required: true, index: true },
  { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
  { name: 'requestKey', type: 'text', required: true },
  { name: 'fingerprint', type: 'text', required: true },
  { name: 'schemaVersion', type: 'number', required: true },
  { name: 'body', type: 'json', required: true },
] satisfies CollectionConfig['fields'];
export const B2BOrderRevisions: CollectionConfig = {
  slug: 'b2b-order-revisions', ...immutable,
  indexes: [{ fields: ['orderKey', 'version'], unique: true }, { fields: ['actor', 'requestKey'], unique: true }],
  fields: [...common, { name: 'version', type: 'number', required: true },
    { name: 'knownIntakeIdentity', type: 'text', unique: true },
    { name: 'previousRevision', type: 'relationship', relationTo: 'b2b-order-revisions' }],
};
export const B2BOrderVerifications: CollectionConfig = {
  slug: 'b2b-order-verifications', ...immutable,
  indexes: [{ fields: ['orderKey', 'sequence'], unique: true }, { fields: ['actor', 'requestKey'], unique: true }],
  fields: [...common, { name: 'sequence', type: 'number', required: true },
    { name: 'revision', type: 'relationship', relationTo: 'b2b-order-revisions', required: true },
    { name: 'previousVerification', type: 'relationship', relationTo: 'b2b-order-verifications' }],
};
export const B2BOrderConfirmations: CollectionConfig = {
  slug: 'b2b-order-confirmations', ...immutable,
  indexes: [{ fields: ['actor', 'requestKey'], unique: true }],
  fields: [...common.map(field => field.name === 'orderKey' ? { ...field, unique: true } : field),
    { name: 'revision', type: 'relationship', relationTo: 'b2b-order-revisions', required: true },
    { name: 'verification', type: 'relationship', relationTo: 'b2b-order-verifications', required: true }],
};
