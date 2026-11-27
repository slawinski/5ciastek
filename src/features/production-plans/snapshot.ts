import { itemSchema, type PlanItemInput } from './schema';
import { snapshotSchema, type Snapshot } from '../recipes/schema';
import { scaleRecipe } from '../recipes/scaling';

export function freezePlanItem(input: PlanItemInput, publication: { id: number; versionKey: string; snapshot: Snapshot }) {
  const item = itemSchema.parse(input);
  if (publication.id !== item.publicationId) throw new Error('Niezgodna publikacja.');
  const snapshot = snapshotSchema.parse(publication.snapshot);
  return { ...item, versionKey: publication.versionKey, snapshot, scaled: scaleRecipe(snapshot, item.quantity) };
}
export type FrozenPlanItem = ReturnType<typeof freezePlanItem>;
export interface PlanBody { schemaVersion: 1; items: FrozenPlanItem[] }
