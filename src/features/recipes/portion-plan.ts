import { z } from 'zod';
import { grams, ratio, roundGrams } from './precision';
import { MAX_RECIPE_FORMATS, recipeFormatSchema, snapshotSchema, type Snapshot } from './schema';

const count = z.number().int().nonnegative().safe();
const choiceSchema = z.object({
  formatId: recipeFormatSchema.shape.id,
  pieces: count.positive(),
  division: z.enum(['manual-remainder', 'extra-cycle']),
}).strict();
const uniqueFormats = (rows: { formatId: string }[]) => new Set(rows.map(row => row.formatId)).size === rows.length;
export const portionChoicesSchema = z.array(choiceSchema).min(1).max(MAX_RECIPE_FORMATS)
  .refine(uniqueFormats, 'Wybierz każdy format najwyżej raz.');
export type PortionChoices = z.infer<typeof portionChoicesSchema>;

// Derived masses can exceed the input length when multiplied by piece counts.
const planMass = z.string().max(64).regex(/^(0|[1-9]\d*)\.\d{3}$/);
const planRowSchema = choiceSchema.extend({
  ...recipeFormatSchema.omit({ id: true }).shape,
  cycles: count,
  manualPieces: count,
  excessPieces: count,
  excessGrams: planMass,
});

function divide({ pieces, division, dividerCapacity, doughGrams }: Pick<z.infer<typeof planRowSchema>, 'pieces' | 'division' | 'dividerCapacity' | 'doughGrams'>) {
  if (dividerCapacity === undefined) {
    if (division === 'extra-cycle') throw new Error('Ten format nie ma dzielarki.');
    return { cycles: 0, manualPieces: pieces, excessPieces: 0, excessGrams: '0.000' };
  }
  const capacity = BigInt(dividerCapacity);
  const ordered = BigInt(pieces);
  const remainder = ordered % capacity;
  const extraCycle = division === 'extra-cycle' && remainder > 0n;
  const excess = extraCycle ? capacity - remainder : 0n;
  if (ordered + excess > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Łączna liczba sztuk z nadmiarem jest za duża.');
  return {
    cycles: Number(ordered / capacity) + (extraCycle ? 1 : 0),
    manualPieces: extraCycle ? 0 : Number(remainder),
    excessPieces: Number(excess),
    excessGrams: roundGrams(ratio(grams(doughGrams) * excess)),
  };
}

function summarize(rows: z.infer<typeof planRowSchema>[]) {
  let ordered = 0n, mass = 0n;
  for (const row of rows) {
    ordered += BigInt(row.pieces);
    mass += grams(row.doughGrams) * (BigInt(row.pieces) + BigInt(row.excessPieces));
  }
  if (ordered > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Łączna zamówiona liczba sztuk jest za duża.');
  return { plannedPieces: Number(ordered), totalGrams: roundGrams(ratio(mass)) };
}

export const portionPlanSchema = z.object({
  rows: z.array(planRowSchema).min(1).max(MAX_RECIPE_FORMATS),
  plannedPieces: count.positive(),
  totalGrams: planMass,
}).strict().refine(plan => {
  try {
    const totals = summarize(plan.rows);
    return uniqueFormats(plan.rows) && plan.plannedPieces === totals.plannedPieces && plan.totalGrams === totals.totalGrams && plan.rows.every(row => {
      const { cycles, manualPieces, excessPieces, excessGrams } = divide(row);
      return row.cycles === cycles && row.manualPieces === manualPieces && row.excessPieces === excessPieces && row.excessGrams === excessGrams;
    });
  } catch { return false; }
}, 'Niespójny plan podziału ciasta.');
export type PortionPlan = z.infer<typeof portionPlanSchema>;

export function calculatePortionPlan(snapshot: Snapshot, choices: PortionChoices): PortionPlan {
  const formats = new Map(snapshotSchema.parse(snapshot).formats?.map(format => [format.id, format]));
  const rows = portionChoicesSchema.parse(choices).map(choice => {
    const format = formats.get(choice.formatId);
    if (!format) throw new Error('Wybrany format nie należy do tej publikacji.');
    const { name, doughGrams, dividerCapacity } = format;
    const row = { ...choice, name, doughGrams, ...(dividerCapacity === undefined ? {} : { dividerCapacity }) };
    return { ...row, ...divide(row) };
  });
  return { rows, ...summarize(rows) };
}
