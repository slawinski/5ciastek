import { APIError, type CollectionConfig } from 'payload';
import { workforceAppend, workforceRead } from '@/features/workforce/access';
import { freezeSchedule, snapshotSchema } from '@/features/workforce/snapshot';

const immutable: Pick<CollectionConfig, 'access' | 'hooks' | 'lockDocuments'> = {
  lockDocuments: false, access: { read: workforceRead, create: workforceAppend, update: () => false, delete: () => false },
  hooks: { beforeChange: [({ operation, data, req, collection }) => {
    if (operation !== 'create' || workforceAppend({ req }) !== true || data.actor !== req.user?.id) throw new APIError('Historia grafiku jest niezmienna.', 403);
    if (collection.slug === 'workforce-plan-versions') {
      const body = snapshotSchema.parse(data.body);
      if (JSON.stringify(body) !== JSON.stringify(freezeSchedule(body.input))) throw new APIError('Niespójne obliczenia grafiku.', 400);
    } else if (data.kind === 'publish' ? data.publishedVersion !== data.revision || data.cancelledPublication != null : data.kind !== 'cancel' || data.publishedVersion != null || !data.cancelledPublication || !data.reason?.trim()) throw new APIError('Niespójna publikacja lub anulowanie.', 400);
    return data;
  }], beforeDelete: [() => { throw new APIError('Historia grafiku jest niezmienna.', 403); }] },
};
const common = [{ name: 'scheduleKey', type: 'text', required: true, index: true }, { name: 'actor', type: 'relationship', relationTo: 'users', required: true }, { name: 'requestKey', type: 'text', required: true }, { name: 'fingerprint', type: 'text', required: true }] satisfies CollectionConfig['fields'];
export const WorkforceVersions: CollectionConfig = { slug: 'workforce-plan-versions', ...immutable,
  indexes: [{ fields: ['scheduleKey', 'version'], unique: true }, { fields: ['actor', 'requestKey'], unique: true }],
  fields: [...common, { name: 'version', type: 'number', required: true }, { name: 'previousVersion', type: 'relationship', relationTo: 'workforce-plan-versions' }, { name: 'body', type: 'json', required: true }],
};
export const WorkforcePublications: CollectionConfig = { slug: 'workforce-publications', ...immutable,
  indexes: [{ fields: ['scheduleKey', 'sequence'], unique: true }, { fields: ['actor', 'kind', 'requestKey'], unique: true }],
  fields: [...common, { name: 'sequence', type: 'number', required: true }, { name: 'kind', type: 'select', required: true, options: ['publish', 'cancel'] },
    { name: 'revision', type: 'relationship', relationTo: 'workforce-plan-versions', required: true },
    { name: 'publishedVersion', type: 'relationship', relationTo: 'workforce-plan-versions', unique: true },
    { name: 'previousReceipt', type: 'relationship', relationTo: 'workforce-publications' },
    { name: 'cancelledPublication', type: 'relationship', relationTo: 'workforce-publications', unique: true }, { name: 'reason', type: 'text' }],
};
