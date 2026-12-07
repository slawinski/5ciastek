'use server';

import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import { z } from 'zod';
import config from '@/payload.config';
import { BaselineSelectionError } from './baseline';
import { HourlySourceError, MAX_HOURLY_BYTES } from './schema';
import {
  correctDemandRecommendation, correctDemandRecommendationSchema, listDemandRecommendations,
  readDemandRecommendation, saveDemandBaseline, saveDemandBaselineSchema, type CorrectDemandRecommendationCommand,
} from './recommendation.service';

const MAX_PLANNING_BYTES = 64 * 1024;

const messages = {
  auth: 'Nie udało się sprawdzić uprawnień. Spróbuj ponownie.',
  denied: 'Historia rekomendacji wymaga konta administratora.',
  validation: 'Sprawdź plik źródłowy, zakres i dane planowania.',
  'not-found': 'Nie znaleziono rekomendacji lub wersji.',
  conflict: 'Historia jest zajęta, zmieniona lub dane kolidują z wcześniejszym zapisem. Otwórz historię lub ponów tę samą operację.',
  unconfirmed: 'Nie potwierdzono operacji. Otwórz historię lub ponów zapis z tym samym kluczem.',
} as const;
type Category = keyof typeof messages;
const failure = (category: Category) => ({ ok: false as const, category, message: messages[category] });

async function authenticate() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  return { payload, user };
}
async function run<T>(work: (session: Awaited<ReturnType<typeof authenticate>>) => Promise<T>) {
  let session;
  try { session = await authenticate(); } catch { return failure('auth'); }
  if (session.user?.role !== 'administrator') return failure('denied');
  try { return { ok: true as const, result: await work(session) }; }
  catch (error) {
    if (error instanceof BaselineSelectionError || error instanceof HourlySourceError) {
      return { ...failure('validation'), message: error.message };
    }
    if (error instanceof z.ZodError || error instanceof SyntaxError) return failure('validation');
    if (error instanceof APIError) {
      if (error.status === 403) return failure('denied');
      if (error.status === 404) return failure('not-found');
      if (error.status === 409) return failure('conflict');
    }
    return failure('unconfirmed');
  }
}

/** Multipart: one `source` File and one `command` JSON string. */
export async function saveDemandBaselineAction(form: FormData) {
  return run(async ({ payload, user }) => {
    if (!(form instanceof FormData) || [...form.keys()].length !== 2) throw new SyntaxError();
    const source = form.get('source'), json = form.get('command');
    if (!(source instanceof File) || source.size === 0 || source.size > MAX_HOURLY_BYTES
      || typeof json !== 'string' || Buffer.byteLength(json) > MAX_PLANNING_BYTES) throw new SyntaxError();
    const command = saveDemandBaselineSchema.parse(JSON.parse(json));
    return saveDemandBaseline(payload, user, command, new Uint8Array(await source.arrayBuffer()));
  });
}

export async function correctDemandRecommendationAction(command: CorrectDemandRecommendationCommand) {
  return run(({ payload, user }) => correctDemandRecommendation(payload, user, correctDemandRecommendationSchema.parse(command)));
}

export async function listDemandRecommendationsAction(page = 1) {
  return run(({ payload, user }) => listDemandRecommendations(payload, user, page));
}

export async function readDemandRecommendationAction(recommendationKey: string, selectedCorrectionId?: number, page = 1) {
  return run(({ payload, user }) => readDemandRecommendation(payload, user, recommendationKey, selectedCorrectionId, page));
}
