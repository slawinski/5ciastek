import { createHash } from 'node:crypto';
import { z } from 'zod';
import { capacityResultSchema, evaluateCapacity } from './capacity';
import { commercialResultSchema, evaluateCommercial } from './commercial';
import { instantSchema, publicationEvidenceSchema, rawDraftSchema, type PublicationEvidence, type RawDraft } from './schema';

export const verificationSnapshotSchema = z.strictObject({
  schemaVersion: z.literal(1), inputDigest: z.string().regex(/^[a-f0-9]{64}$/), evaluatedAt: instantSchema,
  input: rawDraftSchema, publicationEvidence: publicationEvidenceSchema,
  commercial: commercialResultSchema, capacity: capacityResultSchema,
});
export type VerificationSnapshot = z.infer<typeof verificationSnapshotSchema>;

/** Sort object keys only. Ordered lines and source evidence retain their order. */
function canonicalJSON(value: VerificationSnapshot | { schemaVersion: 1; input: RawDraft; publicationEvidence: PublicationEvidence }): string {
  return JSON.stringify(value, (_key, item) => item !== null && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item);
}
/** Server boundary supplies the time and accessible immutable publication DTOs. */
export function freezeVerification(raw: RawDraft, sources: PublicationEvidence, evaluatedAt: string): VerificationSnapshot {
  const input = rawDraftSchema.parse(raw), publicationEvidence = publicationEvidenceSchema.parse(sources);
  instantSchema.parse(evaluatedAt);
  const inputDigest = createHash('sha256').update(canonicalJSON({ schemaVersion: 1, input, publicationEvidence })).digest('hex');
  return verificationSnapshotSchema.parse({ schemaVersion: 1, inputDigest, evaluatedAt, input, publicationEvidence, commercial: evaluateCommercial(input, publicationEvidence), capacity: evaluateCapacity(input, evaluatedAt) });
}
export function encodeSnapshot(snapshot: VerificationSnapshot): string {
  return canonicalJSON(verificationSnapshotSchema.parse(snapshot));
}
