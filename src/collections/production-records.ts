import type { CollectionConfig, Field } from 'payload';
import { recorderAppend, recorderAppendScope, recorderDenied, recorderRead } from '@/features/production-records/access';

const deny = () => false;
const ledgerBoundary = {
  lockDocuments: false,
  admin: { hidden: true },
  access: { admin: deny, read: recorderRead, create: recorderAppend, update: deny, delete: deny },
  hooks: {
    beforeOperation: [({ operation, args, req }) => {
      if (operation === 'read' && recorderRead({ req })) return args;
      if (operation === 'create' && recorderAppend({ req })) return args;
      throw recorderDenied();
    }],
    beforeChange: [({ operation, data, req }) => {
      if (operation !== 'create' || !recorderAppendScope(req, data)) throw recorderDenied();
      return data;
    }],
    beforeDelete: [() => { throw recorderDenied(); }],
  },
} satisfies Partial<CollectionConfig>;

const text = (name: string): Field => ({ name, type: 'text', required: true });
const number = (name: string): Field => ({ name, type: 'number', required: true });

export const ProductionRecordGroups: CollectionConfig = {
  ...ledgerBoundary, slug: 'production-record-groups',
  indexes: [
    { fields: ['siteId', 'actorId', 'requestKey'], unique: true },
    { fields: ['siteId', 'firstSequence'], unique: true },
    { fields: ['siteId', 'lastSequence'], unique: true },
    { fields: ['siteId', 'batchId', 'firstSequence'] },
    { fields: ['siteId', 'batchId', 'batchRevision'], unique: true },
  ],
  fields: [
    text('siteId'), text('batchId'), text('actorId'), text('requestKey'), text('fingerprint'),
    { name: 'commandId', type: 'text', required: true, unique: true },
    number('firstSequence'), number('lastSequence'), number('batchRevision'), number('schemaVersion'), text('kind'),
    { name: 'receipt', type: 'json', required: true },
  ],
};

export const ProductionRecordEvents: CollectionConfig = {
  ...ledgerBoundary, slug: 'production-record-events',
  indexes: [
    { fields: ['siteId', 'sequence'], unique: true },
    { fields: ['siteId', 'batchId', 'sequence'] },
  ],
  fields: [
    text('siteId'), text('batchId'), number('sequence'),
    { name: 'eventId', type: 'text', required: true, unique: true },
    { name: 'group', type: 'relationship', relationTo: 'production-record-groups', required: true, index: true },
    { name: 'body', type: 'json', required: true },
  ],
};
