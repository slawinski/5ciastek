import { APIError, createLocalReq, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import { appendContext, authorizeOwner } from './access';
import { versionedScenarioSchema, versionedSavedInputSchema, versionedRunBodySchema } from './versioned';
import { savedGrowthInputSchema } from './schema-growth';
import { evaluateScenarioGrowth } from './evaluate-growth';
import type { ScenarioRevision, ScenarioRun } from '../../../payload-types';
import { keySchema } from './values';
import { fingerprint } from './identity';
import { snapshotSchema } from '../recipes/schema';
import { scaleRecipe } from '../recipes/scaling';
import { evaluateScenario } from './evaluate';
import { evaluateScenarioV2 } from './evaluate-v2';

export const saveCommandSchema = z.strictObject({ scenarioKey: keySchema, expectedRevision: z.number().int().nonnegative(), requestKey: z.string().uuid(), input: versionedScenarioSchema });
export type SaveCommand = z.input<typeof saveCommandSchema>;
export type ScenarioReadContext = { user: PayloadRequest['user']; overrideAccess: false; depth: 0; req?: PayloadRequest };
const inputFingerprint = (value: object) => fingerprint(JSON.parse(JSON.stringify(value)));

export function parseRevisionBody(revision: ScenarioRevision) {
  const saved = versionedSavedInputSchema.safeParse(revision.body);
  if (!saved.success || saved.data.input.schemaVersion !== revision.schemaVersion || inputFingerprint(saved.data) !== revision.fingerprint) throw new APIError('Niezgodna tożsamość wersji.', 409);
  return saved.data;
}

export function parseRunBody(run: ScenarioRun, revision: ScenarioRevision) {
  const body = versionedRunBodySchema.safeParse(run.body);
  const revisionId = typeof run.revision === 'number' ? run.revision : run.revision.id;
  if (!body.success || revisionId !== revision.id || run.engineVersion !== body.data.output.engineVersion ||
      body.data.input.input.schemaVersion !== revision.schemaVersion || run.fingerprint !== revision.fingerprint ||
      inputFingerprint(body.data.input) !== revision.fingerprint) throw new APIError('Niezgodna tożsamość przebiegu.', 409);
  return body.data;
}

export async function readRevisionSources(payload: Payload, context: ScenarioReadContext, revision: ScenarioRevision) {
  const saved = parseRevisionBody(revision);
  for (const publication of saved.publications) {
    const doc = await payload.findByID({ collection: 'publications', id: publication.publicationId, ...context });
    if (revision.schemaVersion === 3 && (doc.versionKey !== publication.versionKey || inputFingerprint(snapshotSchema.parse(doc.snapshot)) !== inputFingerprint(publication.snapshot))) throw new APIError('Niezgodna tożsamość publikacji.', 409);
  }
  return saved;
}
export async function transaction<T>(payload: Payload, actor: PayloadRequest['user'], operation: (req: PayloadRequest) => Promise<T>): Promise<T> {
  const req = await createLocalReq({ user: actor ?? undefined, context: appendContext() }, payload);
  authorizeOwner(req);
  const id = await payload.db.beginTransaction();
  if (id == null) throw new APIError('Transakcje są niedostępne.', 503);
  req.transactionID = id;
  try {
    const result = await operation(req);
    await payload.db.commitTransaction(id);
    return result;
  } catch (error) { await payload.db.rollbackTransaction(id); throw error; }
}
export async function listScenarios(payload: Payload, actor: PayloadRequest['user']) {
  authorizeOwner({ user: actor });
  return payload.find({ collection: 'scenario-revisions', user: actor, overrideAccess: false, depth: 0, sort: '-revision', pagination: false, limit: 0 });
}
export async function readScenario(payload: Payload, actor: PayloadRequest['user'], scenarioKey: string) {
  authorizeOwner({ user: actor }); keySchema.parse(scenarioKey);
  return payload.find({ collection: 'scenario-revisions', user: actor, overrideAccess: false, depth: 0, where: { scenarioKey: { equals: scenarioKey } }, sort: '-revision', pagination: false, limit: 0 });
}
export async function readRevision(payload: Payload, actor: PayloadRequest['user'], scenarioKey: string, revisionId: number) {
  authorizeOwner({ user: actor }); keySchema.parse(scenarioKey); z.number().int().positive().parse(revisionId);
  const context = { user: actor, overrideAccess: false, depth: 0 } as const;
  const revision = await payload.findByID({ collection: 'scenario-revisions', id: revisionId, ...context });
  if (revision.scenarioKey !== scenarioKey) throw new APIError('Brak dostępu.', 403);
  await readRevisionSources(payload, context, revision);
  return revision;
}
export async function saveScenario(payload: Payload, actor: PayloadRequest['user'], raw: SaveCommand) {
  authorizeOwner({ user: actor });
  const command = saveCommandSchema.parse(raw);
  const commandFingerprint = inputFingerprint(command.input);
  return transaction(payload, actor, async req => {
    const context = { req, user: actor, overrideAccess: false, depth: 0 } as const;
    const replay = (await payload.find({ collection: 'scenario-revisions', req, overrideAccess: false, depth: 0, where: { requestKey: { equals: command.requestKey } }, limit: 1 })).docs[0];
    if (replay) {
      const stored = await readRevisionSources(payload, context, replay);
      if (replay.scenarioKey !== command.scenarioKey || replay.revision !== command.expectedRevision + 1 || inputFingerprint(stored.input) !== commandFingerprint) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409);
      return replay;
    }
    const latest = (await payload.find({ collection: 'scenario-revisions', req, overrideAccess: false, depth: 0, where: { scenarioKey: { equals: command.scenarioKey } }, sort: '-revision', limit: 1 })).docs[0];
    if ((latest?.revision ?? 0) !== command.expectedRevision) throw new APIError('Wariant został zmieniony. Otwórz najnowszą wersję.', 409);
    if (latest && (latest.schemaVersion === 3) !== (command.input.schemaVersion === 3)) throw new APIError('Rozwój wymaga odrębnego wariantu.', 409);
    const operational = command.input.schemaVersion === 3 ? command.input.operational : command.input;
    const operationsPath = command.input.schemaVersion === 3 ? ['input', 'operational', 'operations'] : ['input', 'operations'];
    const publications = await Promise.all(operational.products.map(async product => {
      const publication = await payload.findByID({ collection: 'publications', id: product.publicationId, req, overrideAccess: false, depth: 0 });
      const snapshot = snapshotSchema.parse(publication.snapshot);
      const issues = operational.operations.flatMap((operation, index) => operation.productId === product.id && !snapshot.process[operation.step]
        ? [{ code: 'custom' as const, path: [...operationsPath, index, 'step'], message: 'Nieznany etap publikacji.' }] : []);
      if (issues.length) throw new z.ZodError(issues);
      const targets = operational.schemaVersion === 1 ? operational.products.filter(row => row.id === product.id).map(row => row.target) : operational.batches.filter(batch => batch.productId === product.id).map(batch => batch.target);
      for (const target of targets) scaleRecipe(snapshot, target);
      return { productId: product.id, publicationId: publication.id, versionKey: publication.versionKey, snapshot };
    }));
    const body = versionedSavedInputSchema.parse({ input: command.input, publications });
    return payload.create({ collection: 'scenario-revisions', req, overrideAccess: false, depth: 0, data: {
      owner: authorizeOwner(req).id, scenarioKey: command.scenarioKey, revision: command.expectedRevision + 1, previousRevision: latest?.id,
      requestKey: command.requestKey, fingerprint: inputFingerprint(body), schemaVersion: command.input.schemaVersion, body,
    } });
  });
}

export const runCommandSchema = z.strictObject({ revisionId: z.number().int().positive(), requestKey: z.string().uuid() });
export async function runScenario(payload: Payload, actor: PayloadRequest['user'], raw: z.input<typeof runCommandSchema>) {
  authorizeOwner({ user: actor }); const command = runCommandSchema.parse(raw);
  return transaction(payload, actor, async req => {
    const context = { req, user: actor, overrideAccess: false, depth: 0 } as const;
    const revision = await payload.findByID({ collection: 'scenario-revisions', id: command.revisionId, ...context });
    const saved = await readRevisionSources(payload, context, revision);
    const replay = (await payload.find({ collection: 'scenario-runs', req, overrideAccess: false, depth: 0, where: { requestKey: { equals: command.requestKey } }, limit: 1 })).docs[0];
    if (replay) {
      if (replay.revision !== command.revisionId || replay.fingerprint !== revision.fingerprint) throw new APIError('Klucz ponowienia dotyczy innego przebiegu.', 409);
      parseRunBody(replay, revision);
      return replay;
    }
    const output = saved.input.schemaVersion === 3 ? evaluateScenarioGrowth(savedGrowthInputSchema.parse(saved))
      : saved.input.schemaVersion === 2 ? evaluateScenarioV2({ input: saved.input, publications: saved.publications }) : evaluateScenario({ input: saved.input, publications: saved.publications });
    return payload.create({ collection: 'scenario-runs', req, overrideAccess: false, depth: 0, data: {
      owner: authorizeOwner(req).id, revision: revision.id, requestKey: command.requestKey, fingerprint: revision.fingerprint,
      engineVersion: output.engineVersion, body: { input: saved, output },
    } });
  });
}
export async function readRuns(payload: Payload, actor: PayloadRequest['user'], revisionId: number) {
  authorizeOwner({ user: actor });
  const context = { user: actor, overrideAccess: false, depth: 0 } as const;
  const revision = await payload.findByID({ collection: 'scenario-revisions', id: revisionId, ...context });
  await readRevisionSources(payload, context, revision);
  const runs = await payload.find({ collection: 'scenario-runs', ...context, where: { revision: { equals: revisionId } }, sort: '-createdAt', limit: 100 });
  for (const run of runs.docs) parseRunBody(run, revision);
  return runs;
}
