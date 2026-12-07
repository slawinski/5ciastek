import { createHash } from 'node:crypto';
import { APIError, createLocalReq, type Payload, type PayloadRequest, type Where } from 'payload';
import type { KopiecIntelligence } from '../../../payload-types';
import { authorizeOwner, intelligenceContext } from './access';
import { rankCitations, reviewPinnedRun, type AvailableCitation, type Citation } from './analysis';
import {
  analysisSchema, captureEvidenceSchema, draftSchema, evidenceSchema, lifecycleSchema, recordIdSchema, reviewEvidenceSchema, storeDraftSchema,
  type AnalysisCommand, type EvidenceContent, type ReviewEvidenceCommand, type StoreDraftCommand,
} from './schema';

type Actor = PayloadRequest['user'];
type Row = KopiecIntelligence;
type EvidenceStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn';
const notFound = () => new APIError('Zapis jest niedostępny.', 404);
const conflict = () => new APIError('Zapis został już rozpatrzony lub klucz ponowienia dotyczy innej treści.', 409);

function ownedRows(payload: Payload, actor: Actor, req?: PayloadRequest) {
  const user = authorizeOwner(actor);
  const options = { collection: 'kopiec-intelligence', user, req, context: intelligenceContext(), overrideAccess: false, depth: 0 } as const;
  async function find(where: Where) {
    return (await payload.find({ ...options, where, sort: 'id', pagination: false, limit: 0 })).docs;
  }
  async function byKey(key: string) {
    return (await payload.find({ ...options, where: { key: { equals: key } }, pagination: false, limit: 1 })).docs[0];
  }
  async function append(kind: Row['kind'], key: string, body: Row['body'], evidenceId?: number) {
    try {
      // A single atomic insert, with the owner/key constraint arbitrating duplicate writers.
      return await payload.create({ ...options, disableTransaction: true, data: { owner: user.id, kind, key, body, evidenceId } });
    } catch (error) {
      if (error instanceof APIError && error.status === 403) throw error;
      const existing = !req && await byKey(key);
      if (existing) return existing;
      // Storage errors may include SQL parameters containing private text.
      throw new APIError('Nie udało się zapisać danych Kopiec Intelligence.', 500);
    }
  }
  return { find, byKey, append };
}

type OwnedRows = ReturnType<typeof ownedRows>;

async function writeWithLock<T>(payload: Payload, actor: Actor, execute: (rows: OwnedRows) => Promise<T>) {
  const user = authorizeOwner(actor);
  const req = await createLocalReq({ user, context: intelligenceContext() }, payload);
  // The local adapter uses BEGIN IMMEDIATE. Approval, withdrawal and draft inserts
  // can't overtake citation checks made on this same connection.
  const busy = () => new APIError('Zapis jest zajęty. Ponów operację.', 409);
  let id;
  try { id = await payload.db.beginTransaction(); }
  catch { throw busy(); }
  if (id == null) throw new APIError('Transakcje są niedostępne.', 503);
  req.transactionID = id;
  try {
    const result = await execute(ownedRows(payload, user, req));
    await payload.db.commitTransaction(id);
    return result;
  } catch (error) {
    await payload.db.rollbackTransaction(id);
    throw error;
  }
}

type LifecycleEvent = ReturnType<typeof eventView>;
function eventView(row: Row) {
  return { ...lifecycleSchema.parse(row.body), id: row.id, actorId: typeof row.owner === 'number' ? row.owner : row.owner.id, at: row.createdAt };
}

function evidenceView(row: Row, history: LifecycleEvent[]) {
  const review = history.find(event => event.action !== 'withdraw');
  const status: EvidenceStatus = history.some(event => event.action === 'withdraw') ? 'withdrawn'
    : review?.action === 'approve' ? 'approved' : review?.action === 'reject' ? 'rejected' : 'pending';
  return { id: row.id, createdAt: row.createdAt, status, history, content: status === 'withdrawn' ? null : evidenceSchema.parse(row.body) };
}

async function evidenceViews(rows: OwnedRows, ids?: number[]) {
  const matching = await rows.find({ or: [
    { kind: { equals: 'evidence' }, ...(ids ? { id: { in: ids } } : {}) },
    { kind: { equals: 'lifecycle' }, ...(ids ? { evidenceId: { in: ids } } : {}) },
  ] });
  const history = new Map<number, LifecycleEvent[]>();
  for (const row of matching) {
    if (row.kind !== 'lifecycle' || row.evidenceId == null) continue;
    const events = history.get(row.evidenceId) ?? [];
    events.push(eventView(row));
    history.set(row.evidenceId, events);
  }
  return matching.flatMap(row => row.kind === 'evidence' ? [evidenceView(row, history.get(row.id) ?? [])] : []);
}

async function evidenceById(rows: OwnedRows, id: number) {
  const [evidence] = await evidenceViews(rows, [id]);
  if (!evidence) throw notFound();
  return evidence;
}

async function eligibleCitations(rows: OwnedRows, ids?: number[]): Promise<AvailableCitation[]> {
  if (ids?.length === 0) return [];
  return (await evidenceViews(rows, ids)).flatMap(({ id, status, content }) =>
    status === 'approved' && content ? [{ id, status: 'available', content }] : []);
}

async function rankEligibleCitations(rows: OwnedRows, question: string) {
  return rankCitations(question, await eligibleCitations(rows));
}

export async function analyzeDecision(payload: Payload, actor: Actor, input: AnalysisCommand) {
  const rows = ownedRows(payload, actor);
  const { question, runPin } = analysisSchema.parse(input);
  const run = await reviewPinnedRun(payload, actor, runPin);
  const citations = await rankEligibleCitations(rows, question);
  return { question, evidenceStatus: citations.length ? 'matches' as const : 'no-matches' as const, citations, run };
}

export async function captureEvidence(payload: Payload, actor: Actor, input: EvidenceContent) {
  const rows = ownedRows(payload, actor);
  const content = captureEvidenceSchema.parse(input);
  // The parsed schema's fixed field order makes the digest independent of input key order.
  const digest = createHash('sha256').update(JSON.stringify(content)).digest('hex');
  const key = `evidence:v1:${digest}`;
  const row = await rows.byKey(key) ?? await rows.append('evidence', key, content);
  return evidenceById(rows, row.id);
}

export async function reviewEvidence(payload: Payload, actor: Actor, input: ReviewEvidenceCommand) {
  const rows = ownedRows(payload, actor);
  const { evidenceId, ...body } = reviewEvidenceSchema.parse(input);
  const withdrawal = body.action === 'withdraw';
  async function review(target: OwnedRows) {
    const current = await evidenceById(target, evidenceId);
    if (!withdrawal && current.status === 'withdrawn') throw conflict();
    const key = `${withdrawal ? 'withdraw' : 'review'}:${evidenceId}`;
    const event = await target.byKey(key) ?? await target.append('lifecycle', key, body, evidenceId);
    const saved = lifecycleSchema.parse(event.body);
    if (!withdrawal && (saved.action !== body.action || saved.reason !== body.reason)) throw conflict();
    // Separate keys let withdrawal append even if approval wins its write race.
    return evidenceById(target, evidenceId);
  }
  return withdrawal ? writeWithLock(payload, actor, review) : review(rows);
}

export async function listEvidence(payload: Payload, actor: Actor, filter: { status?: EvidenceStatus } = {}) {
  const evidence = await evidenceViews(ownedRows(payload, actor));
  return filter.status ? evidence.filter(row => row.status === filter.status) : evidence;
}

function draftView(row: Row) {
  return { id: row.id, createdAt: row.createdAt, content: draftSchema.parse(row.body) };
}

export async function storeDraft(payload: Payload, actor: Actor, input: StoreDraftCommand) {
  authorizeOwner(actor);
  const { requestKey, draft } = storeDraftSchema.parse(input);
  const key = `draft:${requestKey.toLowerCase()}`;
  return writeWithLock(payload, actor, async rows => {
    let row = await rows.byKey(key);
    if (!row) {
      if ((await reviewPinnedRun(payload, actor, draft.runPin)).status === 'unavailable') throw notFound();
      const citationIds = (await rankEligibleCitations(rows, draft.question)).map(({ id }) => id);
      if (citationIds.length !== draft.citationIds.length || citationIds.some((id, i) => id !== draft.citationIds[i])) {
        throw new APIError('Cytowania się zmieniły. Uruchom analizę ponownie przed zapisem.', 409);
      }
      row = await rows.append('draft', key, { ...draft, citationIds });
    }
    const result = draftView(row);
    if (JSON.stringify(result.content) !== JSON.stringify(draft)) throw conflict();
    return result;
  });
}

// Persistence reads return reference IDs only; use reopenAnalysisDraft for the review.
export async function readDraft(payload: Payload, actor: Actor, id: number) {
  const rows = ownedRows(payload, actor);
  const [row] = await rows.find({ id: { equals: recordIdSchema.parse(id) }, kind: { equals: 'draft' } });
  if (!row) throw notFound();
  return draftView(row);
}

export async function listDrafts(payload: Payload, actor: Actor) {
  return (await ownedRows(payload, actor).find({ kind: { equals: 'draft' } })).map(draftView);
}

export async function reopenAnalysisDraft(payload: Payload, actor: Actor, id: number) {
  const draft = await readDraft(payload, actor, id);
  const run = await reviewPinnedRun(payload, actor, draft.content.runPin);
  const available = await eligibleCitations(ownedRows(payload, actor), draft.content.citationIds);
  const citations = draft.content.citationIds.map<Citation>(id => available.find(citation => citation.id === id) ?? { id, status: 'unavailable' });
  return { ...draft, citations, run };
}
