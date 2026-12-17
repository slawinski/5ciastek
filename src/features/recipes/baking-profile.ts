import { z } from 'zod';

const optionalText = z.string().trim().max(200).nullish();
export const bakingSettingsSchema = z.object({
  name: z.string().trim().min(1).max(200),
  oven: optionalText,
  program: optionalText,
  steps: z.array(z.object({
    temperatureC: z.number().int().min(1).max(500),
    minutes: z.number().int().min(1).max(1440).nullish(),
    instruction: z.string().trim().max(1000).nullish(),
  })).min(1).max(20),
});

export const bakingProfileSchema = bakingSettingsSchema.extend({ id: z.int().positive(), revision: z.int().positive() });
export type BakingProfile = z.infer<typeof bakingProfileSchema>;
