import { APIError, type CollectionConfig } from 'payload';
import { observationAppend, observationDenied, observationRead } from '@/features/fermentation-observations/access';
import { maxPhotoBase64Length, maxPhotoSide, storedPhotoBytes } from '@/features/fermentation-observations/photo';
import { storedRevisionSchema, type StoredRevision } from '@/features/fermentation-observations/schema';

const deny = () => false;
const immutable = () => { throw new APIError('Historia fermentacji jest niezmienna.', 403); };
const hidden = { lockDocuments: false, admin: { hidden: true } } as const;
const batch = { name: 'batchId', type: 'text', required: true } as const;

export function introducedPhoto(row: StoredRevision) {
  const fact = row.kind === 'correct' ? row.after : row.fact;
  return fact.kind === 'photo' ? fact.photoId : undefined;
}

/** Index columns are authorization metadata; reject disagreement with the body. */
export function matchingRevision(row: { batchId: string; revisionId: string; actor: unknown; revision: number;
  schemaVersion: number; publication: unknown; requestKey: string; fingerprint: string }, body: StoredRevision) {
  return row.batchId === body.batchId && row.revisionId === body.revisionId && row.revision === body.revision
    && row.actor === body.actorId && row.schemaVersion === body.schemaVersion && typeof row.publication === 'number'
    && Number.isSafeInteger(row.publication) && row.publication > 0
    && (body.kind !== 'create' || row.publication === body.publication.id)
    && /^[A-Za-z0-9_-]{1,128}$/.test(row.requestKey) && /^[a-f0-9]{64}$/.test(row.fingerprint);
}

export const FermentationObservations: CollectionConfig = {
  slug: 'fermentation-observations', ...hidden,
  access: { admin: deny, read: observationRead, create: observationAppend, update: deny, delete: deny },
  indexes: [{ fields: ['batchId', 'revision'], unique: true }, { fields: ['actor', 'requestKey'], unique: true }],
  hooks: {
    beforeOperation: [({ operation, args, req }) => {
      if ((operation === 'read' || operation === 'readDistinct') && !observationRead({ req })) throw observationDenied();
      if (operation === 'update' || operation === 'delete' || (operation === 'create' && !observationAppend({ req }))) immutable();
      return args;
    }],
    beforeChange: [({ operation, data, req }) => {
      if (operation !== 'create' || !observationAppend({ req }) || data.actor !== req.user?.id) immutable();
      const body = storedRevisionSchema.safeParse(data.body);
      if (!body.success || !matchingRevision(data as Parameters<typeof matchingRevision>[0], body.data)) {
        throw new APIError('Niepoprawny zapis historii fermentacji.', 400);
      }
      return data;
    }],
    beforeDelete: [immutable],
  },
  fields: [batch,
    { name: 'revisionId', type: 'text', required: true, unique: true },
    { name: 'revision', type: 'number', required: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'publication', type: 'relationship', relationTo: 'publications', required: true },
    { name: 'requestKey', type: 'text', required: true },
    { name: 'fingerprint', type: 'text', required: true },
    { name: 'schemaVersion', type: 'number', required: true },
    { name: 'body', type: 'json', required: true },
  ],
};

export const FermentationPhotos: CollectionConfig = {
  slug: 'fermentation-photos', ...hidden,
  access: { admin: deny, read: observationRead, create: observationAppend, update: deny, delete: deny },
  hooks: {
    beforeOperation: [({ operation, args, req }) => {
      if ((operation === 'read' || operation === 'readDistinct') && !observationRead({ req })) throw observationDenied();
      if (operation === 'update' || operation === 'delete' || (operation === 'create' && !observationAppend({ req }))) immutable();
      return args;
    }],
    beforeChange: [async ({ operation, data, req }) => {
      if (operation !== 'create' || !observationAppend({ req })) immutable();
      const { introducedBy, photoId, batchId } = data;
      if (typeof introducedBy !== 'number' || typeof photoId !== 'string' || !storedPhotoBytes(data)) {
        throw new APIError('Niepoprawny zapis zdjęcia.', 400);
      }
      const row = await req.payload.findByID({ collection: 'fermentation-observations', id: introducedBy, req,
        depth: 0, overrideAccess: false, disableErrors: true });
      const body = storedRevisionSchema.safeParse(row?.body);
      if (!row || !body.success || !matchingRevision(row, body.data) || row.actor !== req.user?.id
        || row.batchId !== batchId || introducedPhoto(body.data) !== photoId) throw new APIError('Niepoprawny zapis zdjęcia.', 400);
      return data;
    }],
    beforeDelete: [immutable],
  },
  fields: [batch,
    { name: 'photoId', type: 'text', required: true, unique: true },
    { name: 'introducedBy', type: 'relationship', relationTo: 'fermentation-observations', required: true, unique: true },
    { name: 'digest', type: 'text', required: true, maxLength: 64 },
    { name: 'width', type: 'number', required: true, min: 1, max: maxPhotoSide },
    { name: 'height', type: 'number', required: true, min: 1, max: maxPhotoSide },
    { name: 'jpegBase64', type: 'textarea', required: true, maxLength: maxPhotoBase64Length },
  ],
};
