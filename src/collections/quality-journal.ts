import { APIError, type CollectionConfig } from 'payload';
import { journalAppend, journalDenied, journalRead } from '@/features/quality-journal/access';
import { journalFactSchema, type JournalFact } from '@/features/quality-journal/schema';

const deny = () => false;
export const journalRequestKey = /^[A-Za-z0-9_-]{1,128}$/;
const fingerprintPattern = /^[a-f0-9]{64}$/;

export function matchingJournalFact(row: {
  fixtureRevision: string; deviceId: string; sequence: number; requestKey: string; fingerprint: string; acknowledgmentFor?: string | null;
}, fact: JournalFact) {
  return row.fixtureRevision === fact.revision && row.deviceId === fact.deviceId && row.sequence === fact.sequence
    && journalRequestKey.test(row.requestKey) && fingerprintPattern.test(row.fingerprint)
    && (row.acknowledgmentFor ?? null) === (fact.kind === 'acknowledgment' ? fact.alarmId : null);
}

export const QualityJournal: CollectionConfig = {
  slug: 'quality-journal', lockDocuments: false, admin: { hidden: true },
  access: { admin: deny, read: journalRead, create: journalAppend, update: deny, delete: deny },
  indexes: [
    { fields: ['fixtureRevision', 'deviceId', 'sequence'], unique: true },
    { fields: ['actor', 'requestKey'], unique: true },
    { fields: ['fixtureRevision', 'deviceId', 'acknowledgmentFor'], unique: true },
  ],
  hooks: {
    beforeOperation: [({ operation, args, req }) => {
      if (operation === 'read' && journalRead({ req })) return args;
      if (operation === 'create' && journalAppend({ req })) return args;
      throw journalDenied();
    }],
    beforeChange: [({ operation, data, req }) => {
      if (operation !== 'create' || !journalAppend({ req }) || data.actor !== req.user?.id) throw journalDenied();
      const body = journalFactSchema.safeParse(data.body);
      if (!body.success || !matchingJournalFact(data as Parameters<typeof matchingJournalFact>[0], body.data)) {
        throw new APIError('Niepoprawny zapis dziennika urządzenia.', 400);
      }
      return data;
    }],
    beforeDelete: [() => { throw journalDenied(); }],
  },
  fields: [
    { name: 'fixtureRevision', type: 'text', required: true },
    { name: 'deviceId', type: 'text', required: true },
    { name: 'sequence', type: 'number', required: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', required: true },
    { name: 'requestKey', type: 'text', required: true },
    { name: 'fingerprint', type: 'text', required: true },
    { name: 'acknowledgmentFor', type: 'text' },
    { name: 'body', type: 'json', required: true },
  ],
};
