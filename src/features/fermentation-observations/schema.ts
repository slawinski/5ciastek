import { z } from 'zod';
import { deadlineSchema } from '../production-plans/deadline';
import { grams, ratio, roundGrams } from '../recipes/precision';
import { massSchema, snapshotSchema } from '../recipes/schema';

const id = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);
const positiveInt = z.number().int().positive();
const text = z.string().min(1).max(2000).refine(value => value.trim().length > 0);
const source = z.strictObject({ kind: z.enum(['manual', 'instrument', 'paper', 'procedure']), reference: text });

const timeInput = deadlineSchema.refine(({ zone, offset }) => !/^[+-]/.test(zone) && offset !== '-00:00',
  'Podaj nazwaną strefę i jawny offset.');
const storedTime = z.strictObject({ local: z.string(), zone: z.string(), offset: z.string(), instant: z.iso.datetime() })
  .refine(({ instant, ...input }) => {
    const time = timeInput.safeParse(input);
    return time.success && time.data.instant === instant;
  }, 'Zapisana chwila nie odpowiada dacie, strefie i offsetowi.');

const decimal = z.string().max(64).regex(/^-?\d+(?:\.\d+)?$/, 'Podaj liczbę dziesiętną.');
function canonicalDecimal(value: string) {
  const [whole, fraction = ''] = value.replace(/^-/, '').split('.');
  const tail = fraction.replace(/0+$/, '');
  const magnitude = `${whole.replace(/^0+(?=\d)/, '')}${tail ? `.${tail}` : ''}`;
  return value.startsWith('-') && magnitude !== '0' ? `-${magnitude}` : magnitude;
}
const decimalInput = decimal.transform(canonicalDecimal);
const storedDecimal = decimal.refine(value => value === canonicalDecimal(value));
// grams() rejects finer input precision before roundGrams() formats the exact integer.
const massInput = massSchema.transform(value => roundGrams(ratio(grams(value))));
const storedMass = massSchema.regex(/^(?:0|[1-9]\d*)\.\d{3}$/);

// Share the shapes; commands normalize leaves while history must already be canonical.
function facts(time: typeof timeInput | typeof storedTime, number: typeof decimalInput | typeof storedDecimal,
  mass: typeof massInput | typeof storedMass) {
  const provenance = { occurredAt: time, source };
  const nonNegative = number.refine(value => !value.startsWith('-'));
  const positive = nonNegative.refine(value => value !== '0');
  const percent = z.strictObject({ value: nonNegative, unit: z.literal('%'), basis: text.optional(), source });
  const context = z.strictObject({ kind: z.literal('context'), ...provenance,
    flour: z.array(z.strictObject({ value: text, source })).min(1).max(100).optional(),
    hydration: percent.optional(), inoculum: percent.optional(),
    salt: z.union([percent, z.strictObject({ value: mass, unit: z.literal('g'), source })]).optional(),
  });
  const measurement = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('temperature'), value: number, unit: z.literal('°C').optional(),
      location: z.enum(['dough', 'ambient', 'equipment']) }),
    z.strictObject({ kind: z.literal('pH'), value: number, method: text.optional() }),
    z.strictObject({ kind: z.literal('humidity'), value: number, unit: z.literal('%'), method: text.optional() }),
    z.strictObject({ kind: z.literal('acidity'), value: number, method: text.optional(), unit: text.optional() }),
  ]);
  const volume = z.strictObject({ value: positive, unit: text });
  const photo = z.strictObject({ kind: z.literal('photo'), ...provenance, resultId: id, photoId: id });
  const append = [
    z.strictObject({ kind: z.literal('stage'), ...provenance, stageKind: z.enum(['bulk', 'proof', 'retard']), start: time.optional() }),
    z.strictObject({ kind: z.literal('stage-end'), ...provenance, stageId: id }),
    z.strictObject({ kind: z.literal('point'), ...provenance, stageId: id.optional(), measurement }),
    z.strictObject({ kind: z.literal('gap'), ...provenance, stageId: id, until: time }),
    z.strictObject({ kind: z.literal('starter'), ...provenance, event: z.literal('feeding'), note: text }),
    z.strictObject({ kind: z.literal('starter'), ...provenance, event: z.literal('activity'),
      value: number, method: text.optional(), unit: text.optional() }),
    z.strictObject({ kind: z.literal('result'), ...provenance, stageId: id.optional(), elapsedMinutes: nonNegative.optional(),
      expansion: z.strictObject({ value: number, unit: text, basis: text.optional() }).optional(),
      volumes: z.strictObject({ before: volume.optional(), after: volume.optional() }).optional(),
    }),
    z.strictObject({ kind: z.literal('assessment'), ...provenance, resultId: id,
      judgment: z.discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('description'), text }),
        z.strictObject({ kind: z.literal('scale'), value: text, definition: text.optional() }),
      ]),
    }),
    photo,
  ] as const;
  return { context, photo, append: z.union(append), any: z.union([context, ...append]) };
}

const input = facts(timeInput, decimalInput, massInput);
const stored = facts(storedTime, storedDecimal, storedMass);

export const commandSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('create'), requestKey: id, publicationId: positiveInt, context: input.context }),
  z.strictObject({ kind: z.literal('append'), requestKey: id, expectedRevision: positiveInt, fact: input.append }),
  z.strictObject({ kind: z.literal('correct'), requestKey: id, expectedRevision: positiveInt, factId: id, reason: text, after: input.any }),
]);
export type AppendFactInput = z.input<typeof input.append>;
export type ObservationCommandInput = z.input<typeof commandSchema>;
const photoInput = input.photo.omit({ photoId: true });
export const photoCommandSchema = z.discriminatedUnion('kind', [
  commandSchema.options[1].extend({ fact: photoInput }),
  commandSchema.options[2].extend({ after: photoInput }),
]);
export type PhotoCommandInput = z.input<typeof photoCommandSchema>;
export type Fact = z.infer<typeof stored.any>;

const publicationExtractSchema = z.strictObject({
  id: positiveInt, versionKey: text, name: text,
  ingredients: z.array(z.strictObject({
    ingredientId: positiveInt, name: text, kind: z.enum(['flour', 'water', 'salt', 'starter', 'unknown']),
    flourType: text.optional(), grams: storedMass,
    composition: z.strictObject({ waterGrams: storedMass,
      flours: z.array(z.strictObject({ flourType: text, grams: storedMass })).min(1).max(100),
    }).optional(),
  })),
});

export interface RecipePublicationInput { id: number; versionKey: string; snapshot: unknown }

/** Use only the authorized, immutable REC publication supplied by the caller. */
export function extractPublication({ id, versionKey, snapshot }: RecipePublicationInput) {
  const recipe = snapshotSchema.parse(snapshot);
  const ingredients = recipe.ingredients.flatMap(ingredient => {
    const { ingredientId, name, kind, flourType, mass } = ingredient;
    if (kind === 'other') return [];
    const composition = kind === 'starter' ? ingredient.composition : undefined;
    return [{ ingredientId, name, kind, flourType: flourType ?? undefined, grams: massInput.parse(mass),
      composition: composition && {
        waterGrams: massInput.parse(composition.waterGrams),
        flours: composition.flours.map(flour => ({ flourType: flour.flourType, grams: massInput.parse(flour.grams) })),
      },
    }];
  });
  return publicationExtractSchema.parse({ id, versionKey, name: recipe.name, ingredients });
}

export const revisionMetadataSchema = z.strictObject({ batchId: id, revisionId: id, actorId: positiveInt, recordedAt: z.iso.datetime() });
export type RevisionMetadata = z.infer<typeof revisionMetadataSchema>;

const envelope = { ...revisionMetadataSchema.shape, schemaVersion: z.literal(1), factId: id };
const successor = { ...envelope, revision: positiveInt.min(2), previousRevisionId: id, expectedRevision: positiveInt };
export const storedRevisionSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('create'), ...envelope, revision: z.literal(1), publication: publicationExtractSchema, fact: stored.context }),
  z.strictObject({ kind: z.literal('append'), ...successor, fact: stored.append }),
  z.strictObject({ kind: z.literal('correct'), ...successor, reason: text, before: stored.any, after: stored.any }),
]);
export type StoredRevision = z.infer<typeof storedRevisionSchema>;
