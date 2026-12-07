import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import { authorizeOwner } from './access';
import { transaction, runScenario, runCommandSchema, readRevisionSources, parseRunBody, type ScenarioReadContext } from './service';
import { fingerprint } from './identity';
import { keySchema } from './values';
import { comparisonManifestSchema, type ComparisonRun, type ComparisonManifest } from './comparison';
import { runBodyGrowthSchema, runBodyV2Schema } from './versioned';
import { ENGINE_V3 } from './schema-growth';
import { compareGrowthObservation, growthObservationSchema, type GrowthObservation } from '../economics-investment/growth';

export const saveComparisonSchema = z.strictObject({ comparisonKey: z.string().uuid(), requestKey: z.string().uuid(), runIds: z.array(z.number().int().positive()).min(2) });
export type SaveComparisonCommand = z.infer<typeof saveComparisonSchema>;

/** Authorize every edge, even with depth zero; never trust relationship expansion. */
export async function readPinnedRun(payload: Payload, context: ScenarioReadContext, runId: number): Promise<ComparisonRun> {
  authorizeOwner({ user: context.user });
  const run = await payload.findByID({ collection: 'scenario-runs', id: runId, ...context });
  const revisionId = typeof run.revision === 'number' ? run.revision : run.revision.id;
  const revision = await payload.findByID({ collection: 'scenario-revisions', id: revisionId, ...context });
  await readRevisionSources(payload, context, revision);
  const body = parseRunBody(run, revision);
  const identity = { runId: run.id, revisionId, revisionNumber: revision.revision, scenarioKey: revision.scenarioKey, fingerprint: revision.fingerprint };
  if (body.output.engineVersion === ENGINE_V3) return { ...identity, engineVersion: ENGINE_V3, body: runBodyGrowthSchema.parse(body) };
  if (body.output.engineVersion === 'investment-scenario/2') return { ...identity, engineVersion: 'investment-scenario/2', body: runBodyV2Schema.parse(body) };
  throw new APIError('Przebieg nie jest dostępny do porównania.', 409);
}
export async function prepareComparisonRun(payload: Payload, actor: PayloadRequest['user'], raw: { revisionId: number; requestKey: string }) {
  authorizeOwner({ user: actor });
  const command = runCommandSchema.parse(raw);
  const revision = await payload.findByID({ collection: 'scenario-revisions', id: command.revisionId, user: actor, overrideAccess: false, depth: 0 });
  if (revision.schemaVersion !== 2 && revision.schemaVersion !== 3) throw new APIError('Porównanie wymaga wersji MVP-2 lub rozwoju.', 400);
  const run = await runScenario(payload, actor, command);
  return readPinnedRun(payload, { user: actor, overrideAccess: false, depth: 0 }, run.id);
}
const manifestFor = (runs: ComparisonRun[]) => ({ schemaVersion: runs[0]?.engineVersion === ENGINE_V3 ? 2 : 1, selections: runs.map(({ body: _body, ...identity }) => identity) });
export async function saveComparison(payload: Payload, actor: PayloadRequest['user'], raw: SaveComparisonCommand) {
  authorizeOwner({ user: actor }); const command = saveComparisonSchema.parse(raw);
  return transaction(payload, actor, async req => {
    const context = { req, user: actor, overrideAccess: false as const, depth: 0 as const };
    const runs = await Promise.all(command.runIds.map(id => readPinnedRun(payload, context, id)));
    const manifest = comparisonManifestSchema.parse(manifestFor(runs));
    const digest = fingerprint(manifest);
    const replay = (await payload.find({ collection: 'scenario-comparisons', ...context, where: { requestKey: { equals: command.requestKey } }, limit: 1 })).docs[0];
    if (replay) {
      if (replay.comparisonKey !== command.comparisonKey || replay.fingerprint !== digest) throw new APIError('Klucz ponowienia dotyczy innego porównania.', 409);
      assertStoredManifest(replay, runs);
      return replay;
    }
    return payload.create({ collection: 'scenario-comparisons', ...context, data: { owner: authorizeOwner(req).id, requestKey: command.requestKey, comparisonKey: command.comparisonKey, fingerprint: digest, schemaVersion: manifest.schemaVersion, runs: command.runIds, manifest } });
  });
}
export async function readComparison(payload: Payload, actor: PayloadRequest['user'], comparisonKey: string) {
  authorizeOwner({ user: actor }); keySchema.parse(comparisonKey);
  const context = { user: actor, overrideAccess: false as const, depth: 0 as const };
  const doc = (await payload.find({ collection: 'scenario-comparisons', ...context, where: { comparisonKey: { equals: comparisonKey } }, limit: 1 })).docs[0];
  if (!doc) throw new APIError('Brak dostępu.', 403);
  const manifest = parseManifest(doc);
  const runs = await Promise.all(manifest.selections.map(row => readPinnedRun(payload, context, row.runId)));
  assertManifestIdentity(manifest, runs, doc.fingerprint, (doc.runs ?? []).map(run => typeof run === 'number' ? run : run.id));
  if (manifest.schemaVersion === 2) {
    const growthRuns = runs.filter(row => row.engineVersion === ENGINE_V3);
    if (growthRuns.length !== runs.length) throw new APIError('Niezgodna tożsamość porównania.', 409);
    return { comparisonKey: doc.comparisonKey, fingerprint: doc.fingerprint, manifest, runs: growthRuns };
  }
  const openingRuns = runs.filter(row => row.engineVersion === 'investment-scenario/2');
  if (openingRuns.length !== runs.length) throw new APIError('Niezgodna tożsamość porównania.', 409);
  return { comparisonKey: doc.comparisonKey, fingerprint: doc.fingerprint, manifest, runs: openingRuns };
}
function parseManifest(doc: { schemaVersion: number; manifest: unknown }) {
  const result = comparisonManifestSchema.safeParse(doc.manifest);
  if (!result.success || result.data.schemaVersion !== doc.schemaVersion) throw new APIError('Niezgodna wersja porównania.', 409);
  return result.data;
}
function assertStoredManifest(doc: Parameters<typeof parseManifest>[0] & { fingerprint: string; runs: (number | { id: number })[] }, runs: ComparisonRun[]) {
  assertManifestIdentity(parseManifest(doc), runs, doc.fingerprint, doc.runs.map(run => typeof run === 'number' ? run : run.id));
}
export function assertManifestIdentity(manifest: ComparisonManifest, runs: ComparisonRun[], digest: string, references: number[]) {
  const actual = manifestFor(runs);
  if (fingerprint(manifest) !== digest || fingerprint(actual) !== digest || JSON.stringify(references) !== JSON.stringify(manifest.selections.map(row => row.runId))) throw new APIError('Niezgodna tożsamość porównania.', 409);
}

const observationCommandSchema = z.strictObject({ comparisonKey: keySchema, runId: z.number().int().positive(), observation: growthObservationSchema });
export async function observeComparison(payload: Payload, actor: PayloadRequest['user'], raw: { comparisonKey: string; runId: number; observation: GrowthObservation }) {
  authorizeOwner({ user: actor });
  const { comparisonKey, runId, observation } = observationCommandSchema.parse(raw);
  const comparison = await readComparison(payload, actor, comparisonKey);
  const run = comparison.runs.find(row => row.runId === runId);
  if (run?.engineVersion !== ENGINE_V3) throw new APIError('Brak dostępu do przypiętej prognozy rozwoju.', 403);
  return compareGrowthObservation(run.body.output.economics, observation);
}
