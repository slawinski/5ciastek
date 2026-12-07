import { APIError, type CollectionConfig } from 'payload';
import { intelligenceAppend, intelligenceDenied, intelligenceRead, isIntelligenceRequest } from '@/features/kopiec-intelligence/access';
import { draftSchema, evidenceSchema, lifecycleSchema, recordIdSchema } from '@/features/kopiec-intelligence/schema';

const deny = () => false;

export const KopiecIntelligence: CollectionConfig = {
  slug: 'kopiec-intelligence', lockDocuments: false, admin: { hidden: true },
  access: { admin: deny, read: intelligenceRead, create: intelligenceAppend, update: deny, delete: deny },
  indexes: [
    { fields: ['owner', 'key'], unique: true },
    { fields: ['owner', 'kind', 'evidenceId'] },
  ],
  hooks: {
    beforeOperation: [({ operation, args, req }) => {
      if (isIntelligenceRequest(req) && (operation === 'read' || operation === 'create')) return args;
      throw intelligenceDenied();
    }],
    beforeChange: [({ operation, req, data }) => {
      if (operation !== 'create' || intelligenceAppend({ req, data }) !== true) throw intelligenceDenied();
      const valid = data.kind === 'evidence' ? data.evidenceId == null && evidenceSchema.safeParse(data.body).success
        : data.kind === 'draft' ? data.evidenceId == null && draftSchema.safeParse(data.body).success
        : data.kind === 'lifecycle' && recordIdSchema.safeParse(data.evidenceId).success && lifecycleSchema.safeParse(data.body).success;
      if (!valid) throw new APIError('Niepoprawny zapis Kopiec Intelligence.', 400);
      return data;
    }],
  },
  fields: [
    { name: 'owner', type: 'relationship', relationTo: 'users', required: true },
    { name: 'key', type: 'text', required: true, maxLength: 96 },
    { name: 'kind', type: 'select', required: true, options: ['evidence', 'lifecycle', 'draft'] },
    { name: 'evidenceId', type: 'number' },
    { name: 'body', type: 'json', required: true },
  ],
};
