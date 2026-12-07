'use server';
import { headers } from 'next/headers';
import { getPayload } from 'payload';
import { z, ZodError } from 'zod';
import config from '@/payload.config';
import { authorizeOwner } from './access';
import { listScenarios, parseRevisionBody } from './service';
import { prepareComparisonRun, readComparison, saveComparison, observeComparison, type SaveComparisonCommand } from './comparison-service';

async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  authorizeOwner({ user }); return { payload, user };
}
function failure(error: Error | ZodError) {
  const status = 'status' in error && typeof error.status === 'number' ? error.status : 500;
  if (error instanceof ZodError) return { ok: false as const, category: 'validation', message: 'Niepoprawne dane. Porównuj różne zapisane warianty tego samego trybu.' };
  if (status === 403 || status === 404) return { ok: false as const, category: 'denied', message: 'Brak dostępu. Zaloguj się kontem właściciela.' };
  if (status === 409) return { ok: false as const, category: 'conflict', message: 'Konflikt treści lub klucza ponowienia porównania.' };
  return { ok: false as const, category: 'persistence', message: 'Nie potwierdzono operacji. Zachowano wybór; ponów z tym samym kluczem.' };
}
export async function listComparisonOptionsAction(inputVersion: 2 | 3 = 2) {
  try {
    const { payload, user } = await session();
    const version = z.union([z.literal(2), z.literal(3)]).parse(inputVersion);
    const revisions = await listScenarios(payload, user);
    const comparisons = await payload.find({ collection: 'scenario-comparisons', user, overrideAccess: false, depth: 0, pagination: false, limit: 0, sort: '-createdAt' });
    return { ok: true as const, revisions: revisions.docs.filter(doc => doc.schemaVersion === version).map(doc => ({ id: doc.id, number: doc.revision, scenarioKey: doc.scenarioKey, name: parseRevisionBody(doc).input.name, schemaVersion: version })), comparisons: comparisons.docs.filter(doc => doc.schemaVersion === version - 1).map(doc => ({ key: doc.comparisonKey, createdAt: doc.createdAt, schemaVersion: doc.schemaVersion })) };
  } catch (error) { return failure(error instanceof ZodError || error instanceof Error ? error : new Error('Read failure')); }
}
export async function prepareComparisonAction(command: { revisionId: number; requestKey: string }) {
  try { const { payload, user } = await session(); return { ok: true as const, run: await prepareComparisonRun(payload, user, command) }; }
  catch (error) { return failure(error instanceof ZodError || error instanceof Error ? error : new Error('Run failure')); }
}
export async function saveComparisonAction(command: SaveComparisonCommand) {
  try { const { payload, user } = await session(); const doc = await saveComparison(payload, user, command); return { ok: true as const, comparisonKey: doc.comparisonKey }; }
  catch (error) { return failure(error instanceof ZodError || error instanceof Error ? error : new Error('Save failure')); }
}
export async function loadComparisonAction(comparisonKey: string) {
  try { const { payload, user } = await session(); return { ok: true as const, comparison: await readComparison(payload, user, comparisonKey) }; }
  catch (error) { return failure(error instanceof ZodError || error instanceof Error ? error : new Error('Read failure')); }
}
export async function observeComparisonAction(command: Parameters<typeof observeComparison>[2]) {
  try { const { payload, user } = await session(); return { ok: true as const, result: await observeComparison(payload, user, command) }; }
  catch (error) { return failure(error instanceof Error ? error : new Error('Observation failure')); }
}
