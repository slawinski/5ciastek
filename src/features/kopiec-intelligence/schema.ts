import { z } from 'zod';

const line = (max: number) => z.string().trim().min(1).max(max);
export const recordIdSchema = z.number().int().positive();

export const evidenceSchema = z.strictObject({
  kind: z.enum(['note', 'excerpt']),
  title: line(200),
  url: line(2048).refine(value => {
    if (!/^https?:\/\//i.test(value)) return false;
    try { return Boolean(new URL(value).hostname); } catch { return false; }
  }).optional(),
  text: z.string().max(8000).refine(value => value.trim().length > 0),
  locator: line(300),
  coverage: line(1000),
  rightsAttested: z.boolean().refine((value): value is true => value),
  claim: line(1000),
  limits: line(1000),
});

// Old records remain readable; reject credentials only at the capture boundary.
export const captureEvidenceSchema = evidenceSchema.refine(({ url }) => {
  if (!url) return true;
  // WHATWG URL normalizes away empty userinfo (e.g. https://@host).
  const authority = url.replace(/[\t\n\r]/g, '').replace(/^https?:[/\\]+/i, '').split(/[/\\?#]/, 1)[0];
  return !authority.includes('@');
}, { path: ['url'] });

const reason = line(500);
const review = z.strictObject({ action: z.enum(['approve', 'reject']), reason });
const withdrawal = z.strictObject({ action: z.literal('withdraw'), reason: reason.optional() });
export const lifecycleSchema = z.discriminatedUnion('action', [review, withdrawal]);
export const reviewEvidenceSchema = z.discriminatedUnion('action', [
  review.extend({ evidenceId: recordIdSchema }),
  withdrawal.extend({ evidenceId: recordIdSchema }),
]);

export const MAX_CITATIONS = 20;
export const runPinSchema = z.strictObject({ scenarioKey: line(120), revisionId: recordIdSchema, runId: recordIdSchema });
export const analysisSchema = z.strictObject({
  question: line(1000),
  runPin: runPinSchema.optional(),
});
export const draftSchema = analysisSchema.extend({
  citationIds: z.array(recordIdSchema).max(MAX_CITATIONS).refine(ids => new Set(ids).size === ids.length),
  hypothesis: line(2000),
  measurementPlan: line(2000),
});
export const storeDraftSchema = z.strictObject({ requestKey: z.string().uuid(), draft: draftSchema });

export type EvidenceContent = z.input<typeof evidenceSchema>;
export type ReviewEvidenceCommand = z.input<typeof reviewEvidenceSchema>;
export type StoreDraftCommand = z.input<typeof storeDraftSchema>;
export type AnalysisCommand = z.input<typeof analysisSchema>;
export type RunPin = z.infer<typeof runPinSchema>;
