import { itemSchema, type PlanItemInput } from './schema';
import { snapshotSchema, type Snapshot } from '../recipes/schema';
import { scaleRecipe } from '../recipes/scaling';
import { z } from 'zod';

export function freezePlanItem(input: PlanItemInput, publication: { id: number; versionKey: string; snapshot: Snapshot }) {
  const item = itemSchema.parse(input);
  if (publication.id !== item.publicationId) throw new Error('Niezgodna publikacja.');
  const snapshot = snapshotSchema.parse(publication.snapshot);
  return { ...item, versionKey: publication.versionKey, snapshot, scaled: scaleRecipe(snapshot, item.quantity) };
}
export type FrozenPlanItem = ReturnType<typeof freezePlanItem>;
const decimal = z.string().regex(/^\d+(?:\.\d+)?$/);
export const planBodySchema = z.object({ schemaVersion: z.literal(1), items: z.array(z.object({
  id: z.string(), publicationId: z.number(), quantity: z.number(), sku: z.string().optional(), versionKey: z.string(), snapshot: snapshotSchema,
  deadline: z.object({ local: z.string(), zone: z.string(), offset: z.string(), instant: z.string().datetime() }),
  scaled: z.object({ target: z.number(), portionGrams: decimal, totalGrams: decimal, missing: z.array(z.string()), flourGrams: decimal.nullable(), hydration: decimal.nullable(),
    flours: z.array(z.object({ name: z.string(), grams: decimal, percent: decimal })),
    ingredients: z.array(snapshotSchema.shape.ingredients.element.extend({ grams: decimal, percent: decimal.nullable() })),
  }),
})) });
export type PlanBody = z.infer<typeof planBodySchema>;
