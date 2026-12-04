import { createHash } from 'node:crypto';
import { z } from 'zod';
import { rawDraftSchema, rawDraftShapeSchema, withinCommandBound } from './schema';
import { capacityResultSchema, type CapacityResult } from './capacity';
import { verificationSnapshotSchema } from './snapshot';

export const orderKeySchema = z.string().trim().min(1).max(128);
const recordId = z.number().int().positive().safe();
const bases = { expectedRevisionId: recordId.nullable(), expectedVerificationId: recordId.nullable(), expectedConfirmationId: recordId.nullable() };
const common = { orderKey: orderKeySchema, requestKey: orderKeySchema, ...bases };
const bounded = (command: object) => withinCommandBound(JSON.stringify(command));
export const saveOrderSchema = z.strictObject({ ...common, input: rawDraftSchema }).refine(bounded, 'Polecenie przekracza 256 KiB UTF-8.');
export const verifyOrderSchema = z.strictObject({ ...common, revisionId: recordId, checks: rawDraftShapeSchema.shape.checks, note: z.string().trim().max(2000) }).refine(bounded, 'Polecenie przekracza 256 KiB UTF-8.');
export const decisionSchema = z.strictObject({ intent: z.literal('confirm'), reason: z.string().trim().min(1).max(2000), acknowledgments: z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(3) });
export const confirmOrderSchema = z.strictObject({ ...common, revisionId: recordId, verificationId: recordId, decision: decisionSchema }).refine(bounded, 'Polecenie przekracza 256 KiB UTF-8.');
export type SaveOrderCommand = z.infer<typeof saveOrderSchema>;
export type VerifyOrderCommand = z.infer<typeof verifyOrderSchema>;
export type ConfirmOrderCommand = z.infer<typeof confirmOrderSchema>;

/** Versioned canonical object encoding; array order remains part of the command. */
export const canonical = (value: object): string => JSON.stringify(value, (_key, item) => item !== null && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item);
export const digest = (value: object): string => createHash('sha256').update(canonical(value)).digest('hex');
export const revisionBodySchema = z.strictObject({ schemaVersion: z.literal(1), input: rawDraftSchema });
const hash = z.string().regex(/^[a-f0-9]{64}$/);
export const verificationBodySchema = z.strictObject({ schemaVersion: z.literal(1), revisionDigest: hash, checks: rawDraftShapeSchema.shape.checks, note: z.string().max(2000), snapshot: verificationSnapshotSchema });
export const confirmationBodySchema = z.strictObject({ schemaVersion: z.literal(1), revisionDigest: hash, verificationDigest: hash, decision: decisionSchema, capacity: capacityResultSchema });
/** Fixed-size references to exact displayed qualifications, excluding only the evaluation clock. */
export const requiredAcknowledgments = (capacity: CapacityResult): string[] => capacity.checks
  .filter(check => check.state !== 'supported' || !check.fullMix)
  .map(check => digest({ schemaVersion: 1, ...check, bounds: capacity.bounds.filter(bound => bound.sources.includes(check.kind)) }));
