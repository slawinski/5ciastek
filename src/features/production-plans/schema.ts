import { z } from 'zod';
import { deadlineSchema } from './deadline';

export const planKeySchema = z.string().trim().min(1).max(120);
export const itemSchema = z.strictObject({
  id: planKeySchema, publicationId: z.number().int().positive().safe(),
  quantity: z.number().int('Podaj całkowitą liczbę sztuk.').positive('Podaj dodatnią liczbę sztuk.').safe(),
  deadline: deadlineSchema, sku: planKeySchema.optional(),
});
export const savePlanSchema = z.strictObject({
  planKey: planKeySchema, requestKey: z.string().uuid(), expectedVersion: z.number().int().nonnegative().safe(),
  items: z.array(itemSchema).min(1).max(200),
}).refine(value => new Set(value.items.map(item => item.id)).size === value.items.length, { path: ['items'], message: 'Pozycje muszą mieć różne identyfikatory.' });
export const approvePlanSchema = z.strictObject({
  planKey: planKeySchema, requestKey: z.string().uuid(), revisionId: z.number().int().positive().safe(),
  expectedApprovalId: z.number().int().positive().safe().nullable(),
});
export type PlanItemInput = z.input<typeof itemSchema>;
export type SavePlanCommand = z.input<typeof savePlanSchema>;
export type ApprovePlanCommand = z.input<typeof approvePlanSchema>;
