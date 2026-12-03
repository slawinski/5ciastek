import { createHash } from 'node:crypto';
import { APIError, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import type { SalesAdmissionBatch } from '../../../payload-types';
import { admissionRequest, requireSalesAdministrator } from './access';
import { analyzeSales, type PublicationOption } from './analyze';
import { parseSalesCsv } from './csv';
import { admittedSaleSchema, admissionCommandSchema, historyPageSchema, receiptBodySchema, receiptSummarySchema, saleEncoding, sourceIdentity, type AdmissionCommand, type AdmissionReceipt, type ReceiptBody } from './admission.schema';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const actorId = (actor: number | { id: number }) => typeof actor === 'number' ? actor : actor.id;
const toReceipt = (doc: SalesAdmissionBatch): AdmissionReceipt => ({ id: doc.id, actor: actorId(doc.actor), createdAt: doc.createdAt, body: receiptBodySchema.parse(doc.body) });

export async function admitSales(payload: Payload, actor: PayloadRequest['user'], raw: AdmissionCommand): Promise<AdmissionReceipt> {
  const user = requireSalesAdministrator(actor), command = admissionCommandSchema.parse(raw);
  let input;
  try { input = parseSalesCsv(command.text); } catch { throw new APIError('Niepoprawna struktura lub rozmiar CSV. Popraw plik przed przyjęciem.', 400); }
  const fingerprint = digest(JSON.stringify(['sales-admission-command-v1', command]));
  const req = await admissionRequest(payload, actor);
  let transactionID;
  try { transactionID = await payload.db.beginTransaction(); }
  catch { throw new APIError('Przyjęcie jest zajęte. Ponów tę samą operację.', 409); }
  if (transactionID == null) throw new APIError('Nie potwierdzono zapisu: brak transakcji.', 503);
  req.transactionID = transactionID;
  try {
    if (!Object.hasOwn(payload.db.sessions ?? {}, String(transactionID))) throw new APIError('Nie potwierdzono aktywnej transakcji.', 503);
    const replay = (await payload.find({ collection: 'sales-admission-batches', req, overrideAccess: false, depth: 0, where: { requestKey: { equals: command.requestKey } }, limit: 1 })).docs[0];
    let result: AdmissionReceipt;
    if (replay) {
      if (actorId(replay.actor) !== user.id || replay.fingerprint !== fingerprint) throw new APIError('Klucz ponowienia dotyczy innego autora lub treści.', 409);
      result = toReceipt(replay);
    } else {
      const publications: PublicationOption[] = [];
      const publicationIds = [...new Set(command.mappings.map(mapping => mapping.publicationId))];
      for (let offset = 0; offset < publicationIds.length; offset += 200) {
        const found = await payload.find({ collection: 'publications', req, overrideAccess: false, depth: 0, pagination: false, limit: 0, where: { id: { in: publicationIds.slice(offset, offset + 200) } } });
        publications.push(...found.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, name: z.object({ name: z.string() }).parse(doc.snapshot).name })));
      }
      const keys = [...new Set(input.filter(row => row.source && row.lineId).map(row => digest(sourceIdentity(row))))];
      const previous = [];
      for (let offset = 0; offset < keys.length; offset += 200) {
        const stored = await payload.find({ collection: 'sales-admission-rows', req, overrideAccess: false, depth: 0, pagination: false, limit: 0, where: { identityKey: { in: keys.slice(offset, offset + 200) } } });
        for (const doc of stored.docs) {
          const body = admittedSaleSchema.parse(doc.body);
          if (doc.identityKey !== digest(sourceIdentity(body.source)) || doc.source !== body.source.source || doc.lineId !== body.source.lineId || doc.fingerprint !== digest(saleEncoding(body))) throw new APIError('Nie potwierdzono integralności źródła.', 503);
          previous.push(body);
        }
      }
      let preview;
      try { preview = analyzeSales(command.text, command.zone, command.mappings, publications, previous); }
      catch { throw new APIError('Nie można przyjąć CSV: błędny plik lub przekroczony zakres sum.', 400); }
      const mappedPublication = (source: { source: string; sourceSku: string }) => {
        const mapping = command.mappings.filter(row => row.source === source.source && row.sourceSku === source.sourceSku);
        return mapping.length === 1 ? publications.find(publication => publication.id === mapping[0].publicationId) ?? null : null;
      };
      const counts = { accepted: 0, duplicate: 0, conflict: 0, error: 0 };
      const receiptRows: ReceiptBody['rows'] = [];
      for (const row of preview.rows) {
        counts[row.status]++;
        const publication = mappedPublication(row.source);
        if (row.status === 'accepted') {
          if (!publication || row.cents === null) throw new APIError('Nie potwierdzono kwalifikacji pozycji.', 503);
          const body = admittedSaleSchema.parse({ schemaVersion: 1, source: row.source, publication, zone: command.zone, quantity: row.source.quantity, cents: row.cents, occurredAt: new Date(row.source.occurredAt).toISOString() });
          await payload.create({ collection: 'sales-admission-rows', req, overrideAccess: false, depth: 0, data: {
            actor: user.id, identityKey: digest(sourceIdentity(row.source)), source: row.source.source, lineId: row.source.lineId,
            publication: publication.id, fingerprint: digest(saleEncoding(body)), body,
          } });
        }
        receiptRows.push({ ...row, publication });
      }
      const summary = { ...counts, total: preview.total };
      const body = receiptBodySchema.parse({ schemaVersion: 1, sourceKind: 'kopiec-gross-v1', zone: command.zone, rows: receiptRows, groups: preview.groups.map(group => ({ ...group, publication: publications.find(publication => publication.id === group.publicationId)! })), summary });
      result = toReceipt(await payload.create({ collection: 'sales-admission-batches', req, overrideAccess: false, depth: 0, data: { actor: user.id, requestKey: command.requestKey, fingerprint, summary, body } }));
    }
    try { await payload.db.commitTransaction(transactionID); }
    catch { throw new APIError('Nie potwierdzono zapisu przyjęcia. Sprawdź historię lub ponów tę samą operację.', 503); }
    return result;
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID);
    if (error instanceof APIError) throw error;
    throw new APIError('Nie potwierdzono odczytu źródła lub zapisu przyjęcia. Ponów tę samą operację.', 503);
  }
}

export async function readSalesAdmission(payload: Payload, actor: PayloadRequest['user'], id: number) {
  requireSalesAdministrator(actor); z.number().int().positive().safe().parse(id);
  return toReceipt(await payload.findByID({ collection: 'sales-admission-batches', id, user: actor, overrideAccess: false, depth: 0 }));
}
export async function listSalesAdmissions(payload: Payload, actor: PayloadRequest['user'], page: number) {
  requireSalesAdministrator(actor); historyPageSchema.parse(page);
  const result = await payload.find({ collection: 'sales-admission-batches', user: actor, overrideAccess: false, depth: 0, page, limit: 20, sort: '-id', select: { actor: true, createdAt: true, summary: true } });
  return { page: result.page ?? page, totalPages: result.totalPages, docs: result.docs.map(doc => ({ id: doc.id, actor: actorId(doc.actor), createdAt: doc.createdAt, summary: receiptSummarySchema.parse(doc.summary) })) };
}
