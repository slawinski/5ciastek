import { z } from 'zod';
import { COLUMNS, MAX_BYTES, MAX_ROWS } from './csv';
import { discountedSaleCents, saleSchema, validSaleInstant } from './schema';

const identifier = z.string().min(1).max(128).refine(value => value.trim().length > 0);
const natural = z.string().regex(/^(0|[1-9]\d*)$/).refine(value => value.length <= 16 && /^(0|[1-9]\d*)$/.test(value) && BigInt(value) <= BigInt(Number.MAX_SAFE_INTEGER));
const publicationSchema = z.object({ id: z.number().int().positive().safe(), versionKey: identifier, name: z.string() }).strict();
export const rawSaleSchema = z.object({ source: z.string(), lineId: z.string(), sourceSku: z.string(), location: z.string(), occurredAt: z.string(), quantity: z.string(), unit: z.string(), unitPricePLN: z.string(), discountPercent: z.string(), channel: z.string(), basis: z.string() }).strict();
export const admissionCommandSchema = z.object({
  requestKey: identifier,
  text: z.string().max(MAX_BYTES).refine(value => new TextEncoder().encode(value).length <= MAX_BYTES, 'CSV przekracza 1 MiB.'),
  zone: z.string().min(1).max(100).refine(value => { try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; } catch { return false; } }, 'Niepoprawna strefa IANA.'),
  mappings: z.array(z.object({ source: identifier, sourceSku: identifier, publicationId: z.number().int().positive().safe() }).strict()).max(MAX_ROWS)
    .refine(value => new TextEncoder().encode(JSON.stringify(value)).length <= MAX_BYTES, 'Mapowania przekraczają 1 MiB.'),
}).strict();
export type AdmissionCommand = z.infer<typeof admissionCommandSchema>;
export const totalsSchema = z.object({ quantity: natural, cents: natural }).strict();
export const admittedSaleSchema = z.object({
  schemaVersion: z.literal(1), source: rawSaleSchema, zone: z.string(), publication: publicationSchema,
  quantity: natural, cents: natural, occurredAt: z.iso.datetime(),
}).strict().superRefine((body, ctx) => {
  const parsed = saleSchema.safeParse(body.source);
  if (!parsed.success || !validSaleInstant(body.source.occurredAt, body.zone) || body.quantity !== body.source.quantity || body.occurredAt !== new Date(body.source.occurredAt).toISOString() || body.cents !== String(discountedSaleCents(parsed.data))) ctx.addIssue({ code: 'custom', message: 'Niespójna przyjęta pozycja.' });
});
export type AdmittedSale = z.infer<typeof admittedSaleSchema>;
export const receiptSummarySchema = z.object({ accepted: z.number().int().min(0), duplicate: z.number().int().min(0), conflict: z.number().int().min(0), error: z.number().int().min(0), total: totalsSchema }).strict();
export const receiptBodySchema = z.object({
  schemaVersion: z.literal(1), sourceKind: z.literal('kopiec-gross-v1'), zone: z.string(),
  rows: z.array(z.object({ record: z.number().int().min(2), source: rawSaleSchema, status: z.enum(['accepted', 'duplicate', 'conflict', 'error']), reasons: z.array(z.string()), cents: natural.nullable(), publication: publicationSchema.nullable() }).strict()).max(MAX_ROWS),
  groups: z.array(z.object({ location: z.string(), publicationId: z.number().int().positive(), channel: z.string(), quantity: natural, cents: natural, publication: publicationSchema }).strict()).max(MAX_ROWS),
  summary: receiptSummarySchema,
}).strict();
export type ReceiptBody = z.infer<typeof receiptBodySchema>;
export interface AdmissionReceipt { id: number; actor: number; createdAt: string; body: ReceiptBody }
export interface ReceiptSummary { id: number; actor: number; createdAt: string; summary: z.infer<typeof receiptSummarySchema> }
export const historyPageSchema = z.number().int().min(1).max(100000);

export const sourceIdentity = (source: { source: string; lineId: string }) => JSON.stringify(['kopiec-source-v1', source.source, source.lineId]);
export const saleEncoding = (body: Pick<AdmittedSale, 'source' | 'zone' | 'publication'>) => JSON.stringify(['kopiec-sale-v1', COLUMNS.map(key => body.source[key]), body.publication.id, body.publication.versionKey, body.zone]);
