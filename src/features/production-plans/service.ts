import { createHash } from 'node:crypto';
import { APIError, createLocalReq, type Payload, type PayloadRequest } from 'payload';
import { appendContext, authorizePlanner } from './access';
import { approvePlanSchema, planKeySchema, savePlanSchema, type ApprovePlanCommand, type SavePlanCommand } from './schema';
import { freezePlanItem, planBodySchema, type PlanBody } from './snapshot';
import { snapshotSchema } from '../recipes/schema';
import type { PlanRevision as StoredRevision, PlanApproval as StoredApproval } from '../../../payload-types';

const fingerprint = (value: object) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export interface PlanRevision { id: number; planKey: string; version: number; creator: number; author: number; body: PlanBody; createdAt: string }
export interface PlanApproval { id: number; planKey: string; number: number; revisionId: number; approver: number; createdAt: string }
export interface PlanRead { revisions: PlanRevision[]; approvals: PlanApproval[]; current: PlanApproval | null }
const relationId = (value: number | { id: number }) => typeof value === 'number' ? value : value.id;
const revisionDTO = (doc: StoredRevision): PlanRevision => ({ id: doc.id, planKey: doc.planKey, version: doc.version, creator: relationId(doc.creator), author: relationId(doc.author), body: planBodySchema.parse(doc.body), createdAt: doc.createdAt });

async function transaction<T>(payload: Payload, actor: PayloadRequest['user'], operation: (req: PayloadRequest) => Promise<T>) {
  authorizePlanner({ user: actor });
  const req = await createLocalReq({ user: actor ?? undefined, context: appendContext() }, payload);
  let id;
  try { id = await payload.db.beginTransaction(); }
  catch { throw new APIError('Plan jest zajęty. Ponów tę samą operację.', 409); }
  if (id == null) throw new APIError('Nie potwierdzono zapisu. Transakcje są niedostępne.', 503);
  req.transactionID = id;
  try {
    const result = await operation(req);
    try { await payload.db.commitTransaction(id); }
    catch { throw new APIError('Nie potwierdzono zapisu. Sprawdź stan i ponów tę samą operację.', 503); }
    return result;
  } catch (error) { await payload.db.rollbackTransaction(id); throw error; }
}
async function sources(payload: Payload, req: PayloadRequest, body: PlanBody) {
  for (const item of body.items) await payload.findByID({ collection: 'publications', id: item.publicationId, req, overrideAccess: false, depth: 0 });
}
async function revisions(payload: Payload, req: PayloadRequest, planKey: string) {
  return (await payload.find({ collection: 'plan-revisions', req, overrideAccess: false, depth: 0, where: { planKey: { equals: planKey } }, sort: '-version', pagination: false, limit: 0 })).docs;
}
async function approvals(payload: Payload, req: PayloadRequest, planKey: string) {
  return (await payload.find({ collection: 'plan-approvals', req, overrideAccess: false, depth: 0, where: { planKey: { equals: planKey } }, sort: '-number', pagination: false, limit: 0 })).docs;
}
export async function savePlan(payload: Payload, actor: PayloadRequest['user'], raw: SavePlanCommand): Promise<PlanRevision> {
  const user = authorizePlanner({ user: actor }); const command = savePlanSchema.parse(raw);
  // Fingerprint normalized command input, not computed masses or a current recipe.
  const hash = fingerprint(command);
  return transaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'plan-revisions', req, overrideAccess: false, depth: 0, where: { and: [{ author: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) {
      if (replay.fingerprint !== hash) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409);
      await sources(payload, req, planBodySchema.parse(replay.body)); return revisionDTO(replay);
    }
    const latest = (await revisions(payload, req, command.planKey))[0];
    // A hidden head must not be mistaken for an available new plan identity.
    const exists = await payload.count({ collection: 'plan-revisions', req, overrideAccess: true, where: { planKey: { equals: command.planKey } } });
    if (exists.totalDocs && !latest) throw new APIError('Brak dostępu do planu.', 403);
    if ((latest?.version ?? 0) !== command.expectedVersion) throw new APIError('Plan został zmieniony. Otwórz najnowszą wersję.', 409);
    const items = [];
    for (const item of command.items) {
      const publication = await payload.findByID({ collection: 'publications', id: item.publicationId, req, overrideAccess: false, depth: 0 });
      // deadline was transformed by validation; freeze takes only browser fields.
      const deadline = { local: item.deadline.local, offset: item.deadline.offset, zone: item.deadline.zone };
      items.push(freezePlanItem({ ...item, deadline }, { id: publication.id, versionKey: publication.versionKey, snapshot: snapshotSchema.parse(publication.snapshot) }));
    }
    return revisionDTO(await payload.create({ collection: 'plan-revisions', req, overrideAccess: false, depth: 0, data: {
      planKey: command.planKey, version: command.expectedVersion + 1, creator: latest?.creator ?? user.id, author: user.id,
      previousRevision: latest?.id, requestKey: command.requestKey, fingerprint: hash, schemaVersion: 1,
      body: { schemaVersion: 1, items }, publications: [...new Set(items.map(item => item.publicationId))],
    } }));
  });
}
const approvalDTO = (doc: StoredApproval): PlanApproval => ({ id: doc.id, planKey: doc.planKey, number: doc.number, revisionId: relationId(doc.revision), approver: relationId(doc.approver), createdAt: doc.createdAt });
export async function approvePlan(payload: Payload, actor: PayloadRequest['user'], raw: ApprovePlanCommand): Promise<PlanApproval> {
  const user = authorizePlanner({ user: actor }, true); const command = approvePlanSchema.parse(raw); const hash = fingerprint(command);
  return transaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'plan-approvals', req, overrideAccess: false, depth: 0, where: { and: [{ approver: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay && replay.fingerprint !== hash) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409);
    const target = await payload.findByID({ collection: 'plan-revisions', id: command.revisionId, req, overrideAccess: false, depth: 0 });
    if (target.planKey !== command.planKey) throw new APIError('Brak dostępu do wskazanej wersji.', 403);
    await sources(payload, req, planBodySchema.parse(target.body));
    if (replay) return approvalDTO(replay);
    const history = await approvals(payload, req, command.planKey);
    const original = history.find(row => row.revision === target.id);
    if (original) return approvalDTO(original);
    const latest = (await revisions(payload, req, command.planKey))[0]; const current = history[0];
    if (latest?.id !== target.id || (current?.id ?? null) !== command.expectedApprovalId) throw new APIError('Plan lub zatwierdzenie został zmieniony. Otwórz aktualny stan.', 409);
    return approvalDTO(await payload.create({ collection: 'plan-approvals', req, overrideAccess: false, depth: 0, data: {
      planKey: command.planKey, number: (current?.number ?? 0) + 1, revision: target.id, previousApproval: current?.id,
      approver: user.id, requestKey: command.requestKey, fingerprint: hash,
    } }));
  });
}
export async function readPlan(payload: Payload, actor: PayloadRequest['user'], planKey: string): Promise<PlanRead> {
  authorizePlanner({ user: actor }); planKeySchema.parse(planKey);
  // Reuse the local adapter's serialized boundary for a consistent recipient
  // projection. This appends nothing, including when opening pinned history.
  return transaction(payload, actor, async req => {
    const saved = await revisions(payload, req, planKey);
    if (!saved.length) throw new APIError('Nie znaleziono planu lub brak dostępu.', 404);
    const history = (await approvals(payload, req, planKey)).map(approvalDTO);
    return { revisions: saved.map(revisionDTO), approvals: history, current: history[0] ?? null };
  });
}
export async function listPlans(payload: Payload, actor: PayloadRequest['user']) {
  authorizePlanner({ user: actor });
  const result = await payload.find({ collection: 'plan-revisions', user: actor, overrideAccess: false, depth: 0, sort: '-version', pagination: false, limit: 0 });
  const seen = new Set<string>();
  return result.docs.filter(doc => !seen.has(doc.planKey) && !!seen.add(doc.planKey)).map(doc => ({ planKey: String(doc.planKey), version: Number(doc.version) }));
}
