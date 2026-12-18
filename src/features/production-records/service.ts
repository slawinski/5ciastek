import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { APIError, type PayloadRequest, type Where } from 'payload';
import { z } from 'zod';
import { snapshotSchema } from '../recipes/schema';
import { bakingProfileSchema } from '../recipes/baking-profile';
import { permitsBatch, permitsWrite, recorderDenied, recorderUnavailable, withRecorderRequest } from './access';
import { boardDay } from './board-date';
import { canonicalRecorderIntent, prepareRecorderCommand } from './commands';
import { isTerminal, projectRecorder, type BatchCard, type RecorderScope } from './projection';
import { committedGroupSchema, RECORDER_VERSION, recorderCommandSchema, recorderEventCount, recorderIdSchema, storedEventSchema,
  type CommittedGroup, type StoredEvent } from './schema';

const query = (req: PayloadRequest) => ({ req, overrideAccess: false, depth: 0 } as const);
const whereScope = ({ siteId, batchId }: RecorderScope): Where => ({ siteId: { equals: siteId },
  ...(batchId === undefined ? {} : { batchId: { equals: batchId } }) });
const inScope = (scope: RecorderScope, row: Required<RecorderScope>) => row.siteId === scope.siteId
  && (scope.batchId === undefined || row.batchId === scope.batchId);
const fingerprintPattern = new RegExp(`^${RECORDER_VERSION}:[a-f0-9]{64}$`);

async function loadBakingProfile(req: PayloadRequest, card: BatchCard) {
  if (card.status !== 'retarded' || card.plan.bakingProfileId === undefined) return undefined;
  // The recorder grant already scoped this card. Resolve only its frozen reference, not a client-supplied ID.
  const doc = await req.payload.findByID({ collection: 'baking-profiles', id: card.plan.bakingProfileId,
    req, overrideAccess: true, depth: 0, disableErrors: true });
  const profile = bakingProfileSchema.safeParse(doc);
  if (!profile.success) throw recorderUnavailable();
  return profile.data;
}

function receiptFor(requestKey: string, group: CommittedGroup) {
  const { schemaVersion, commandId, siteId, batchId, firstSequence, lastSequence, batchRevision, events } = group;
  return { schemaVersion, requestKey, commandId, siteId, batchId, firstSequence, lastSequence, batchRevision,
    recordedAt: events[0].recordedAt, eventIds: events.map(event => event.eventId) };
}
export type ProductionRecordReceipt = ReturnType<typeof receiptFor>;

async function loadHistory(req: PayloadRequest, scope: RecorderScope, asOf: string) {
  const opts = { ...query(req), where: whereScope(scope), pagination: false };
  // Sequential calls keep one request and one dedicated connection throughout the read.
  const { docs: groups } = await req.payload.find({ collection: 'production-record-groups', ...opts, sort: 'firstSequence' });
  const { docs: events } = await req.payload.find({ collection: 'production-record-events', ...opts, sort: 'sequence' });
  if (!groups.every(row => inScope(scope, row)) || !events.every(row => inScope(scope, row))) throw recorderUnavailable();
  const byGroup = new Map<number, StoredEvent[]>();
  for (const row of events) {
    const body = storedEventSchema.parse(row.body);
    if (typeof row.group !== 'number' || body.sequence !== row.sequence || body.eventId !== row.eventId
      || body.siteId !== row.siteId || body.batchId !== row.batchId) throw recorderUnavailable();
    const list = byGroup.get(row.group) ?? [];
    list.push(body);
    byGroup.set(row.group, list);
  }
  const receipts = new Map<number, ProductionRecordReceipt>();
  const complete = groups.map(row => {
    const { id, schemaVersion, commandId, kind, siteId, batchId, firstSequence, lastSequence, batchRevision } = row;
    const group = committedGroupSchema.parse({ schemaVersion, commandId, kind, siteId, batchId, firstSequence,
      lastSequence, batchRevision, events: byGroup.get(id) });
    byGroup.delete(id);
    if (group.events[0].actorId !== row.actorId || !fingerprintPattern.test(row.fingerprint)) throw recorderUnavailable();
    const expected = receiptFor(row.requestKey, group);
    // Validate the persisted receipt independently of JSON object key order.
    const receipt = z.record(z.string(), z.json()).parse(row.receipt);
    if (Object.keys(receipt).length !== Object.keys(expected).length || Object.entries(expected)
      .some(([key, value]) => JSON.stringify(receipt[key]) !== JSON.stringify(value))) throw recorderUnavailable();
    receipts.set(id, expected);
    return group;
  });
  if (byGroup.size) throw recorderUnavailable();
  return { projection: projectRecorder(scope, complete, asOf), receipts, complete };
}

async function sitePosition(req: PayloadRequest, siteId: string) {
  const { docs } = await req.payload.find({ collection: 'production-record-groups', ...query(req),
    where: whereScope({ siteId }), limit: 1, pagination: false, sort: '-lastSequence', select: { lastSequence: true } });
  return docs.length ? z.int().positive().parse(docs[0].lastSequence) : 0;
}

function cardView({ history, ...card }: BatchCard) {
  return { ...card, history: history.map(({ sequence: _sequence, actorId: _actorId, ...event }) => event) };
}

async function loadScopedHistory({ req, site, grant, actor }: Parameters<Parameters<typeof withRecorderRequest>[3]>[0],
  asOf: string, batchId?: string) {
  const siteId = site.id;
  const lastCompletePosition = await sitePosition(req, siteId);
  const scopes = batchId === undefined && grant.batchIds
    ? [...new Set(grant.batchIds)].map(id => ({ siteId, batchId: id })) : [{ siteId, batchId }];
  const histories = [];
  for (const scope of scopes) {
    const history = await loadHistory(req, scope, asOf);
    if (history.projection.lastSequence > lastCompletePosition ||
      (scope.batchId === undefined && history.projection.lastSequence !== lastCompletePosition)) throw recorderUnavailable();
    histories.push(history);
  }
  return { histories, readPoint: { schemaVersion: RECORDER_VERSION, siteId, batchId: batchId ?? null,
    accountId: actor.id, role: grant.role, batchIds: grant.batchIds ?? null, lastCompletePosition } };
}

function replayDay(siteId: string, groups: CommittedGroup[], end: number, asOf: string) {
  const byBatch = new Map<string, CommittedGroup[]>();
  const excluded = new Set<string>();
  // The group schema guarantees a common occurredAt for all events in a command.
  for (const group of groups) {
    if (Date.parse(group.events[0].occurredAt) >= end) {
      excluded.add(group.batchId);
      continue;
    }
    if (excluded.has(group.batchId)) throw recorderUnavailable();
    const prefix = byBatch.get(group.batchId) ?? [];
    prefix.push(group);
    byBatch.set(group.batchId, prefix);
  }
  // Each prefix retains its original site sequences, including gaps for other batches.
  return [...byBatch].flatMap(([batchId, prefix]) => projectRecorder({ siteId, batchId }, prefix, asOf).batches);
}

export async function readProductionBoard(headers: Headers, siteId: string, date?: unknown) {
  return withRecorderRequest(headers, siteId, false, async entry => {
    const now = new Date().toISOString();
    const day = boardDay(date, now);
    if (!day) throw new APIError('Wybierz poprawną datę, nie późniejszą niż dzisiaj.', 400);
    const { histories, readPoint } = await loadScopedHistory(entry, now);
    const asOf = day.historical ? new Date(day.end - 1).toISOString() : now;
    const cards = histories.flatMap(({ projection, complete }) => day.historical
      ? replayDay(siteId, complete, day.end, asOf) : projection.batches);
    const open = [], closed = [];
    for (const card of cards) {
      const last = card.history.at(-1);
      const closedAt = last && isTerminal(last) ? last.occurredAt : null;
      if (closedAt && (Date.parse(closedAt) < day.start || Date.parse(closedAt) >= day.end)) continue;
      const running = card.activities.filter(activity => activity.status === 'active');
      const current = running.find(activity => activity.kind === 'phase') ?? running[0];
      const tile = { batchId: card.batchId, status: card.status, label: card.plan.publication.label,
        plannedPieces: card.plan.plannedPieces, closedAt, current: current ? { name: current.name,
          startedAt: current.startedAt, segmentStartedAt: current.segments.at(-1)!.startedAt } : null };
      if (closedAt) closed.push({ ...tile, closedAt });
      else open.push(tile);
    }
    closed.sort((a, b) => Date.parse(b.closedAt) - Date.parse(a.closedAt));
    return { view: { date: day.date, today: day.today, historical: day.historical, asOf,
      site: { id: entry.site.id, label: entry.site.label },
      canWrite: !day.historical && permitsWrite(entry.grant) && !entry.grant.batchIds,
      batches: [...open, ...closed] }, readPoint };
  });
}

export type ProductionBoardView = Awaited<ReturnType<typeof readProductionBoard>>['view'];

/** Server read model. Pass only `view` across the client boundary; readPoint is not an input. */
export async function readProductionRecords(headers: Headers, siteId: string, batchId?: string) {
  return withRecorderRequest(headers, siteId, false, async entry => {
    const { req, site, grant } = entry;
    if (batchId !== undefined && (!recorderIdSchema.safeParse(batchId).success || !permitsBatch(grant, batchId))) throw recorderDenied();
    const asOf = new Date().toISOString();
    const { histories, readPoint } = await loadScopedHistory(entry, asOf, batchId);
    const cards = histories.flatMap(({ projection }) => projection.batches);
    if (batchId !== undefined && !cards.length) throw recorderDenied();
    const bakingProfilePreview = batchId === undefined ? undefined : await loadBakingProfile(req, cards[0]);
    return {
      view: { schemaVersion: RECORDER_VERSION, asOf, synthetic: true as const,
        site: { id: site.id, label: site.label }, canWrite: permitsWrite(grant), batches: cards.map(cardView),
        ...(bakingProfilePreview ? { bakingProfilePreview } : {}) },
      readPoint,
    };
  });
}

export async function saveProductionRecord(headers: Headers, siteId: string, input: unknown): Promise<ProductionRecordReceipt> {
  return withRecorderRequest(headers, siteId, true, async ({ req, site, grant, actor }) => {
    const parsed = recorderCommandSchema.safeParse(input);
    if (!parsed.success) throw new APIError('Niepoprawne polecenie.', 400);
    const command = parsed.data;
    const { batchId, requestKey, kind } = command;
    if (!permitsBatch(grant, batchId)) throw recorderDenied();
    const asOf = new Date().toISOString();
    const actorId = String(actor.id);
    const where = { ...whereScope({ siteId }), actorId: { equals: actorId }, requestKey: { equals: requestKey } };
    const { docs: [prior] } = await req.payload.find({ collection: 'production-record-groups', ...query(req),
      where, limit: 1, pagination: false, select: { batchId: true, fingerprint: true } });
    if (prior && !permitsBatch(grant, prior.batchId)) throw recorderDenied();

    const { projection, receipts } = await loadHistory(req, { siteId, batchId }, asOf);
    const batch = projection.batches[0] ?? null;
    if (kind !== 'create_batch' && kind !== 'start_guided_batch' && !batch) throw recorderDenied();
    const fingerprint = `${RECORDER_VERSION}:${createHash('sha256').update(canonicalRecorderIntent(command)).digest('hex')}`;
    if (prior) {
      if (!fingerprintPattern.test(prior.fingerprint)) throw recorderUnavailable();
      if (prior.batchId !== batchId || prior.fingerprint !== fingerprint) throw new APIError('Klucz polecenia został już użyty.', 409);
      const receipt = receipts.get(prior.id);
      if (!receipt) throw recorderUnavailable();
      return receipt;
    }

    let publication;
    if (kind === 'create_batch' || kind === 'start_guided_batch') {
      const id = Number(command.payload.publicationId);
      const catalog = site.publicationIds === 'catalog';
      if (String(id) !== command.payload.publicationId || (site.publicationIds !== 'catalog' && !site.publicationIds.includes(id))) throw recorderDenied();
      const doc = await req.payload.findByID({ collection: 'publications', id, ...query(req), disableErrors: true });
      if (!doc || doc.audience !== 'bakers') throw recorderDenied();
      if (catalog) {
        const recipeId = typeof doc.recipe === 'number' ? doc.recipe : doc.recipe.id;
        const recipe = await req.payload.findByID({ collection: 'recipes', id: recipeId, req, overrideAccess: true,
          depth: 0, select: { archived: true }, disableErrors: true });
        if (!recipe || recipe.archived) throw recorderDenied();
      }
      publication = { id: String(doc.id), versionKey: doc.versionKey, snapshot: snapshotSchema.parse(doc.snapshot) };
    }

    const head = await sitePosition(req, siteId);
    if (projection.lastSequence > head) throw recorderUnavailable();
    const candidate = prepareRecorderCommand(command, { siteId, actorId, commandId: randomUUID(), batch,
      firstSequence: head + 1, recordedAt: asOf, publication,
      bakingProfile: kind === 'resume_guided_batch' && batch ? await loadBakingProfile(req, batch) : undefined,
      eventIds: Array.from({ length: recorderEventCount(kind) }, () => randomUUID()) });
    if (candidate.status !== 'prepared') throw new APIError(candidate.reason, candidate.status === 'conflict' ? 409 : 400);
    const { events, ...group } = candidate.group;
    const receipt = receiptFor(requestKey, candidate.group);
    const row = await req.payload.create({ collection: 'production-record-groups', ...query(req),
      data: { ...group, actorId, requestKey, fingerprint, receipt } });
    for (const event of events) {
      await req.payload.create({ collection: 'production-record-events', ...query(req), data: {
        siteId, batchId, group: row.id, sequence: event.sequence, eventId: event.eventId, body: event,
      } });
    }
    return receipt;
  });
}
