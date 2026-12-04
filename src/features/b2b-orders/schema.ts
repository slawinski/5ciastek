import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const id = text(128), name = text(200), note = text(2000), numeric = text(26);
export const unitSchema = z.enum(['piece', 'g', 'kg']);
const editableUnit = z.enum(['', 'piece', 'g', 'kg']);
const basis = z.enum(['', 'net', 'gross']);
export const instantSchema = z.iso.datetime({ offset: true });
export const publicationSchema = z.strictObject({ id: z.number().int().positive().safe(), versionKey: id.min(1), name: name.min(1), code: id.optional() });
/** Server-selected accessible publication metadata, not client claims or recipe mass. */
export const publicationEvidenceSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('read'), publications: z.array(publicationSchema).max(100) }),
  z.strictObject({ status: z.literal('failed') }),
]);
export type Publication = z.infer<typeof publicationSchema>;
export type PublicationEvidence = z.infer<typeof publicationEvidenceSchema>;

const residual = z.strictObject({ lineId: id, quantity: numeric, unit: editableUnit });
const sourcedCheck = { basis: note, sourceReference: id, sourceVersion: id, checkedAt: text(40), validUntil: text(40), deadline: text(40), lineIds: z.array(id).max(100), fullMix: z.boolean(), accountedCommitments: note, residuals: z.array(residual).max(100) };
export const manualCheckSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('missing'), basis: note }),
  z.strictObject({ state: z.literal('unverified'), basis: note }),
  z.strictObject({ state: z.literal('failed'), basis: note }),
  z.strictObject({ state: z.literal('supported'), ...sourcedCheck }),
  z.strictObject({ state: z.literal('limited'), ...sourcedCheck }),
]);
export type ManualCheck = z.infer<typeof manualCheckSchema>;
export const saleableMassSchema = z.strictObject({ grams: numeric, sourceReference: id, sourceVersion: id });
export type SaleableMass = z.infer<typeof saleableMassSchema>;
export const rawItemSchema = z.strictObject({ id, contractRowId: id, sku: id, quantity: numeric, unit: editableUnit, unitPricePLN: numeric, currency: id, basis });
export const rawAgreementRowSchema = z.strictObject({ id, sku: id, publicationId: z.number().int().positive().safe().nullable(), unit: editableUnit, unitPricePLN: numeric, currency: id, basis, moq: numeric, moqUnit: editableUnit, aggregation: id, gramsPerPiece: saleableMassSchema.nullable() });
export const rawDraftShapeSchema = z.strictObject({
  source: z.strictObject({ kind: z.enum(['form', 'email', 'manual-source']), namespace: id, customerReference: id, orderReference: id, documentReference: id, documentVersion: id, occurredAt: text(40), excerpt: z.string().max(16384) }),
  customer: z.strictObject({ reference: id, name, contactName: name, contactRole: name, email: text(254), phone: text(64) }),
  fulfillment: z.strictObject({ mode: z.enum(['', 'pickup', 'delivery']), instructions: note }),
  deadline: z.strictObject({ local: text(19), zone: text(100), offset: text(6) }),
  items: z.array(rawItemSchema).max(100),
  agreement: z.strictObject({ reference: id, version: id, customerReference: id, attestation: note, validFrom: text(40), validUntil: text(40), boundary: id, applicability: id, rows: z.array(rawAgreementRowSchema).max(100) }),
  checks: z.strictObject({ WRK: manualCheckSchema, OPT: manualCheckSchema, STK: manualCheckSchema }),
});
export const MAX_COMMAND_BYTES = 256 * 1024;
export const utf8Bytes = (value: string): number => new TextEncoder().encode(value).length;
/** Apply this to the complete command envelope as well as the nested draft. */
export const withinCommandBound = (json: string): boolean => utf8Bytes(json) <= MAX_COMMAND_BYTES;
export const rawDraftSchema = rawDraftShapeSchema.superRefine((draft, ctx) => {
  if (utf8Bytes(draft.source.excerpt) > 16 * 1024) ctx.addIssue({ code: 'custom', path: ['source', 'excerpt'], message: 'Wybrany fragment przekracza 16 KiB UTF-8.' });
  if (!withinCommandBound(JSON.stringify(draft))) ctx.addIssue({ code: 'custom', path: [], message: 'Dane przekraczają 256 KiB UTF-8.' });
});
export type RawDraft = z.infer<typeof rawDraftSchema>;
export type RawItem = z.infer<typeof rawItemSchema>;
export type RawAgreementRow = z.infer<typeof rawAgreementRowSchema>;
