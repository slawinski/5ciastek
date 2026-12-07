'use server';

import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import { z } from 'zod';
import config from '@/payload.config';
import { snapshotSchema } from '../recipes/schema';
import { observationDenied, withObservationRequest } from './access';
import { commandSchema, photoCommandSchema, type ObservationCommandInput, type PhotoCommandInput } from './schema';
import { listObservations, readObservation, saveObservation, saveObservationPhoto } from './service';

const key = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const messages = {
  denied: 'Brak dostępu do obserwacji fermentacji.',
  unavailable: 'Obserwacje fermentacji są niedostępne.',
  invalid: 'Sprawdź dane formularza i wybrany plik (JPEG lub PNG, do 6 MiB).',
  stale: 'Partia ma nowszą wersję. Sprawdź aktualne dane przed ponownym zapisem.',
  conflict: 'Zapis koliduje z historią partii. Sprawdź powiązane wpisy i popraw dane.',
  unconfirmed: 'Nie potwierdzono zapisu.',
};
function failure(code: keyof typeof messages, factId?: string) {
  return { ok: false as const, code, message: messages[code], factId };
}
async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers(), canSetHeaders: false });
  if (!user || (user.role !== 'baker' && user.role !== 'administrator')) throw observationDenied();
  return { payload, user };
}

type Query = string | string[];
type WorkspaceTarget = { batchId: string; revisionId?: Query; auditPage?: Query } | { after?: Query };

export async function loadObservationWorkspaceAction(target: WorkspaceTarget) {
  try {
    const { payload, user } = await session();
    if ('batchId' in target) {
      const { batchId, revisionId, auditPage } = target;
      if (!key.safeParse(batchId).success || (revisionId !== undefined && typeof revisionId !== 'string')
        || (auditPage !== undefined && (typeof auditPage !== 'string' || !/^\d+$/.test(auditPage) || !Number.isSafeInteger(Number(auditPage)) || Number(auditPage) < 1))) {
        return failure('unavailable');
      }
      const dossier = await readObservation(payload, user, batchId, { revisionId, auditPage: auditPage === undefined ? 1 : Number(auditPage) });
      return await withObservationRequest(payload, user, false, async (_req, fresh) => {
        if (fresh.role !== user.role) throw observationDenied();
        return { ok: true as const, kind: 'batch' as const, dossier, pinned: revisionId !== undefined,
          canWrite: revisionId === undefined && fresh.role === 'baker' && fresh.id === dossier.ownerId };
      });
    }
    const { after } = target;
    if (after !== undefined && typeof after !== 'string') return failure('unavailable');
    const list = await listObservations(payload, user, { after });
    return await withObservationRequest(payload, user, false, async (req, fresh) => {
      const canWrite = fresh.role === 'baker';
      if (fresh.role !== user.role) throw observationDenied();
      const rows = canWrite ? (await payload.find({ collection: 'publications', req, overrideAccess: false,
        depth: 0, pagination: false, sort: '-createdAt' })).docs : [];
      const publications = rows.flatMap(({ id, versionKey, snapshot }) => {
        const recipe = snapshotSchema.safeParse(snapshot);
        return recipe.success ? [{ id, versionKey, name: recipe.data.name }] : [];
      });
      return { ok: true as const, kind: 'list' as const, ...list, canWrite, publications };
    });
  } catch (error) {
    return failure(error instanceof APIError && error.status === 403 ? 'denied' : 'unavailable');
  }
}

type SaveInput = { batchId?: string; command: ObservationCommandInput | PhotoCommandInput };
const envelope = z.strictObject({ batchId: key.optional(), command: z.unknown() });
// Validate the transport but keep raw timestamps; the service canonicalizes them for the receipt fingerprint.
const isCommand = (input: SaveInput['command']): input is ObservationCommandInput => commandSchema.safeParse(input).success;
const isPhotoCommand = (input: SaveInput['command']): input is PhotoCommandInput => photoCommandSchema.safeParse(input).success;

export async function saveObservationAction(input: SaveInput, upload?: FormData) {
  try {
    const { payload, user } = await session();
    if (user.role !== 'baker') return failure('denied');
    if (!envelope.safeParse(input).success) return failure('invalid');
    const { batchId, command } = input;
    if (upload !== undefined) {
      if (!(upload instanceof FormData) || [...upload.keys()].length !== 1) return failure('invalid');
      const file = upload.get('photo');
      if (!batchId || !(file instanceof File) || !isPhotoCommand(command)) return failure('invalid');
      return { ok: true as const, receipt: await saveObservationPhoto(payload, user, { batchId, command, file }) };
    }
    if (!isCommand(command)) return failure('invalid');
    if (command.kind === 'create' && batchId === undefined) {
      return { ok: true as const, receipt: await saveObservation(payload, user, { command }) };
    }
    if (command.kind !== 'create' && batchId && (command.kind === 'append' ? command.fact.kind : command.after.kind) !== 'photo') {
      return { ok: true as const, receipt: await saveObservation(payload, user, { batchId, command }) };
    }
    return failure('invalid');
  } catch (error) {
    if (error instanceof APIError) {
      if (error.status === 403) return failure('denied');
      if (error.status === 404) return failure('unavailable');
      if (error.status === 400) return failure('invalid');
      if (error.status === 409) {
        if (error.message === 'Zapis jest zajęty. Ponów tę samą operację.') return failure('unconfirmed');
        if (error.message === 'Partia ma nowszą wersję.') return failure('stale');
        const data = z.object({ factId: key }).safeParse(error.data);
        return failure('conflict', data.success ? data.data.factId : undefined);
      }
    }
    return failure('unconfirmed');
  }
}
