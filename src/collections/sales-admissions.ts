import { createHash } from 'node:crypto';
import { APIError, type CollectionConfig } from 'payload';
import { salesAppend, salesRead } from '@/features/operational-balances/access';
import { admittedSaleSchema, receiptBodySchema, receiptSummarySchema, saleEncoding, sourceIdentity } from '@/features/operational-balances/admission.schema';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const immutable: Pick<CollectionConfig, 'access' | 'hooks' | 'lockDocuments'> = {
  lockDocuments: false,
  access: { read: salesRead, create: salesAppend, update: () => false, delete: () => false },
  hooks: {
    beforeChange: [({ operation, data, req, collection }) => {
      if (operation !== 'create' || salesAppend({ req }) !== true || data.actor !== req.user?.id) throw new APIError('Historia przyjęć sprzedaży jest niezmienna.', 403);
      if (collection.slug === 'sales-admission-rows') {
        const body = admittedSaleSchema.parse(data.body);
        if (data.identityKey !== digest(sourceIdentity(body.source)) || data.source !== body.source.source || data.lineId !== body.source.lineId || data.publication !== body.publication.id || data.fingerprint !== digest(saleEncoding(body))) throw new APIError('Niespójna tożsamość przyjęcia.', 400);
      } else {
        const body = receiptBodySchema.parse(data.body), summary = receiptSummarySchema.parse(data.summary);
        const counts = { accepted: 0, duplicate: 0, conflict: 0, error: 0 };
        let cents = 0n, quantity = 0n;
        for (const row of body.rows) {
          counts[row.status]++;
          if (row.status === 'accepted') { cents += BigInt(row.cents!); quantity += BigInt(row.source.quantity); }
        }
        const actual = { ...counts, total: { quantity: String(quantity), cents: String(cents) } };
        if (JSON.stringify(summary) !== JSON.stringify(actual) || JSON.stringify(body.summary) !== JSON.stringify(actual)) throw new APIError('Niespójne rozliczenie przyjęcia.', 400);
      }
      return data;
    }],
    beforeDelete: [() => { throw new APIError('Historia przyjęć sprzedaży jest niezmienna.', 403); }],
  },
};
export const SalesAdmissionRows: CollectionConfig = {
  slug: 'sales-admission-rows', ...immutable,
  fields: [
    { name: 'identityKey', type: 'text', required: true, unique: true },
    { name: 'source', type: 'text', required: true }, { name: 'lineId', type: 'text', required: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'publication', type: 'relationship', relationTo: 'publications', required: true },
    { name: 'fingerprint', type: 'text', required: true }, { name: 'body', type: 'json', required: true },
  ],
};
export const SalesAdmissionBatches: CollectionConfig = {
  slug: 'sales-admission-batches', ...immutable,
  fields: [
    { name: 'requestKey', type: 'text', required: true, unique: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'fingerprint', type: 'text', required: true },
    { name: 'summary', type: 'json', required: true }, { name: 'body', type: 'json', required: true },
  ],
};
