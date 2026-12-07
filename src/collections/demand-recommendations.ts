import { APIError, type CollectionConfig } from 'payload';
import { demandRecommendationAppend, demandRecommendationRead } from '@/features/demand-history/recommendation.service';

const immutable = () => { throw new APIError('Historia rekomendacji jest niezmienna.', 403); };

export const DemandRecommendations: CollectionConfig = {
  slug: 'demand-recommendations',
  lockDocuments: false,
  admin: { hidden: true },
  access: { admin: () => false, read: demandRecommendationRead, create: demandRecommendationAppend, update: () => false, delete: () => false },
  hooks: {
    beforeChange: [({ operation, data, req }) => {
      if (operation !== 'create' || demandRecommendationAppend({ req }) !== true || data.actor !== req.user?.id || data.schemaVersion !== 1) immutable();
      return data;
    }],
    beforeDelete: [immutable],
  },
  indexes: [
    { fields: ['recommendationKey', 'revision'], unique: true },
    { fields: ['actor', 'requestKey'], unique: true },
  ],
  fields: [
    { name: 'recommendationKey', type: 'text', required: true },
    { name: 'revision', type: 'number', required: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'requestKey', type: 'text', required: true },
    { name: 'fingerprint', type: 'text', required: true },
    { name: 'sourceRevision', type: 'text', index: true },
    { name: 'schemaVersion', type: 'number', required: true },
    { name: 'body', type: 'json', required: true },
  ],
};
