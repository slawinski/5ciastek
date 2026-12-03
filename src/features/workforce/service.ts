import { createHash } from 'node:crypto';
import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import type { WorkforcePlanVersion, WorkforcePublication } from '../../../payload-types';
import { manager, workforceRequest } from './access';
import { idSchema, saveScheduleSchema, publicationCommandSchema, type SaveScheduleCommand, type PublicationCommand } from './schema';
import { freezeSchedule, snapshotSchema } from './snapshot';
const hash = (value: object) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const ref = (value: number | { id: number }) => typeof value === 'number' ? value : value.id;
const revisionDTO = (doc: WorkforcePlanVersion) => ({ id: doc.id, scheduleKey: doc.scheduleKey, version: doc.version, actor: ref(doc.actor), createdAt: doc.createdAt, body: snapshotSchema.parse(doc.body) });
const receiptDTO = (doc: WorkforcePublication) => ({ id: doc.id, scheduleKey: doc.scheduleKey, sequence: doc.sequence, kind: doc.kind, revisionId: ref(doc.revision), actor: ref(doc.actor), createdAt: doc.createdAt, reason: doc.reason ?? '' });
export type ScheduleVersion = ReturnType<typeof revisionDTO>;
async function transaction<T>(payload: Payload, actor: PayloadRequest['user'], operation: (req: PayloadRequest) => Promise<T>) {
  const req = await workforceRequest(payload, actor);
  let id;
  try { id = await payload.db.beginTransaction(); } catch { throw new APIError('Grafik jest zajęty. Ponów tę samą operację.', 409); }
  if (id == null) throw new APIError('Nie potwierdzono transakcji grafiku.', 503);
  req.transactionID = id;
  try {
    const result = await operation(req);
    try { await payload.db.commitTransaction(id); } catch { throw new APIError('Nie potwierdzono zapisu grafiku. Sprawdź historię lub ponów tę samą operację.', 503); }
    return result;
  } catch (error) { await payload.db.rollbackTransaction(id); throw error; }
}
async function state(payload: Payload, req: PayloadRequest, scheduleKey: string) {
  const head = (await payload.find({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, where: { scheduleKey: { equals: scheduleKey } }, sort: '-version', limit: 1 })).docs[0];
  const current = (await payload.find({ collection: 'workforce-publications', req, overrideAccess: false, depth: 0, where: { scheduleKey: { equals: scheduleKey } }, sort: '-sequence', limit: 1 })).docs[0];
  return { head, current };
}
export async function saveWorkforce(payload: Payload, actor: PayloadRequest['user'], raw: SaveScheduleCommand) {
  const user = manager(actor), command = saveScheduleSchema.parse(raw), fingerprint = hash(command);
  return transaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, where: { and: [{ actor: { equals: user.id } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) { if (replay.fingerprint !== fingerprint) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409); return revisionDTO(replay); }
    const { head, current } = await state(payload, req, command.scheduleKey);
    if ((head?.version ?? 0) !== command.expectedVersion || (current?.id ?? null) !== command.expectedReceiptId) throw new APIError('Grafik lub publikacja zostały zmienione. Otwórz aktualny stan.', 409);
    return revisionDTO(await payload.create({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, data: { scheduleKey: command.scheduleKey, actor: user.id, requestKey: command.requestKey, fingerprint, version: command.expectedVersion + 1, previousVersion: head?.id, body: freezeSchedule(command.input) } }));
  });
}
export async function publishWorkforce(payload: Payload, actor: PayloadRequest['user'], raw: PublicationCommand) {
  const user = manager(actor), command = publicationCommandSchema.parse(raw), fingerprint = hash(command);
  return transaction(payload, actor, async req => {
    const replay = (await payload.find({ collection: 'workforce-publications', req, overrideAccess: false, depth: 0, where: { and: [{ actor: { equals: user.id } }, { kind: { equals: command.kind } }, { requestKey: { equals: command.requestKey } }] }, limit: 1 })).docs[0];
    if (replay) { if (replay.fingerprint !== fingerprint) throw new APIError('Klucz ponowienia dotyczy innej treści.', 409); return receiptDTO(replay); }
    const target = await payload.findByID({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, id: command.revisionId });
    if (target.scheduleKey !== command.scheduleKey) throw new APIError('Nieprawidłowa wersja grafiku.', 403);
    const original = (await payload.find({ collection: 'workforce-publications', req, overrideAccess: false, depth: 0, where: command.kind === 'publish' ? { publishedVersion: { equals: target.id } } : { cancelledPublication: { equals: command.expectedReceiptId ?? -1 } }, limit: 1 })).docs[0];
    if (original) { if (command.kind === 'cancel' && (ref(original.revision) !== target.id || original.reason !== command.reason)) throw new APIError('Anulowanie ma już inną zapisaną treść.', 409); return receiptDTO(original); }
    const { head, current } = await state(payload, req, command.scheduleKey);
    if (head?.version !== command.expectedVersion || (current?.id ?? null) !== command.expectedReceiptId || (command.kind === 'publish' ? head?.id !== target.id : current?.kind !== 'publish' || ref(current.revision) !== target.id)) throw new APIError('Grafik lub publikacja zostały zmienione. Otwórz aktualny stan.', 409);
    return receiptDTO(await payload.create({ collection: 'workforce-publications', req, overrideAccess: false, depth: 0, data: { scheduleKey: command.scheduleKey, actor: user.id, requestKey: command.requestKey, fingerprint, sequence: (current?.sequence ?? 0) + 1, kind: command.kind, revision: target.id, publishedVersion: command.kind === 'publish' ? target.id : undefined, cancelledPublication: command.kind === 'cancel' ? current?.id : undefined, previousReceipt: current?.id, reason: command.reason } }));
  });
}
export async function readWorkforce(payload: Payload, actor: PayloadRequest['user'], scheduleKey: string, selectedId: number | null = null, page = 1) {
  manager(actor); idSchema.parse(scheduleKey); z.number().int().min(1).max(100000).parse(page); if (selectedId !== null) z.number().int().positive().safe().parse(selectedId);
  return transaction(payload, actor, async req => {
    const { head, current } = await state(payload, req, scheduleKey);
    if (!head) throw new APIError('Nie znaleziono grafiku.', 404);
    const selected = selectedId === null ? null : await payload.findByID({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, id: selectedId });
    if (selected && selected.scheduleKey !== scheduleKey) throw new APIError('Wersja należy do innego grafiku.', 404);
    const official = current?.kind === 'publish' ? await payload.findByID({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, id: ref(current.revision) }) : null;
    const history = await payload.find({ collection: 'workforce-plan-versions', req, overrideAccess: false, depth: 0, where: { scheduleKey: { equals: scheduleKey } }, sort: '-version', page, limit: 20, select: { version: true, actor: true, createdAt: true } });
    const receipts = await payload.find({ collection: 'workforce-publications', req, overrideAccess: false, depth: 0, where: { scheduleKey: { equals: scheduleKey } }, sort: '-sequence', page, limit: 20 });
    const headPublished = await payload.count({ collection: 'workforce-publications', req, overrideAccess: false, where: { publishedVersion: { equals: head.id } } });
    return { head: revisionDTO(head), official: official ? revisionDTO(official) : null, selected: selected ? revisionDTO(selected) : null, current: current ? receiptDTO(current) : null, headPublished: headPublished.totalDocs > 0,
      history: { page, totalPages: history.totalPages, docs: history.docs.map(doc => ({ id: doc.id, version: doc.version, actor: ref(doc.actor), createdAt: doc.createdAt })) }, receipts: { page, totalPages: receipts.totalPages, docs: receipts.docs.map(receiptDTO) } };
  });
}
export async function listWorkforce(payload: Payload, actor: PayloadRequest['user'], page = 1) {
  manager(actor); z.number().int().min(1).max(100000).parse(page);
  const result = await payload.find({ collection: 'workforce-plan-versions', user: actor, overrideAccess: false, depth: 0, page, limit: 20, sort: '-id', select: { scheduleKey: true, version: true, createdAt: true } });
  return { page, totalPages: result.totalPages, docs: result.docs.map(doc => ({ id: doc.id, scheduleKey: doc.scheduleKey, version: doc.version, createdAt: doc.createdAt })) };
}
