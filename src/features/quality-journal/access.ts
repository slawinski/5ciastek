import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { APIError, createLocalReq, getPayload, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';

const id = z.int().positive();
const accountIds = z.strictObject({ operator: id, viewer: id }).refine(ids => ids.operator !== ids.viewer);
type Grant = 'operator' | 'viewer';
type Actor = NonNullable<PayloadRequest['user']>;

async function sandboxSetup() {
  const { DATABASE_URI: target, CONFIRM_DATABASE_URI: confirmed, QUALITY_JOURNAL_GRANTS: mapping } = process.env;
  const uid = process.getuid?.();
  if (!target?.startsWith('file:///') || target !== confirmed || !mapping || uid === undefined) return null;
  try {
    const accounts = accountIds.safeParse(JSON.parse(mapping));
    if (!accounts.success) return null;
    const path = fileURLToPath(target);
    const directory = dirname(path);
    if (pathToFileURL(path).href !== target || basename(path) !== 'smoke.db'
      || !/^5ciastek-quality-journal-[A-Za-z0-9]+$/.test(basename(directory))
      || dirname(directory) !== await realpath(tmpdir())) return null;
    const parent = await lstat(directory);
    if (!parent.isDirectory() || parent.uid !== uid || (parent.mode & 0o777) !== 0o700) return null;
    const db = await lstat(path);
    if (!db.isFile() || db.uid !== uid || db.nlink !== 1) return null;
    return { target, accounts: accounts.data };
  } catch {
    return null;
  }
}

function actorGrant(actor: PayloadRequest['user'], accounts: z.infer<typeof accountIds>): Grant | undefined {
  if (actor?.collection !== 'users') return;
  if (actor.id === accounts.operator && actor.role === 'baker') return 'operator';
  if (actor.id === accounts.viewer && actor.role === 'administrator') return 'viewer';
}

const adapterTarget = (payload: Payload) => (payload.db as Partial<Pick<SQLiteAdapter, 'clientConfig'>>).clientConfig?.url;
export const journalDenied = () => new APIError('Brak dostępu do dziennika urządzenia.', 403);
const unconfirmed = () => new APIError('Nie potwierdzono zapisu.', 503);

type RequestGrant = { req: PayloadRequest; actor: Actor; grant: Grant; transactionId?: string | number };
const authority = new WeakMap<object, RequestGrant>();
// Payload wraps the read request during access checks. The opaque token survives the wrapper.
const grantFor = (req: PayloadRequest) => authority.get(req.context?.qualityJournal as object);

export function journalRead({ req }: { req: PayloadRequest }) {
  const grant = grantFor(req);
  return Boolean(grant && req.user?.collection === 'users' && req.user.id === grant.actor.id && req.user.role === grant.actor.role);
}

export function journalAppend({ req }: { req: PayloadRequest }) {
  const grant = grantFor(req);
  const id = grant?.transactionId;
  return grant?.req === req && grant.grant === 'operator' && journalRead({ req })
    && id !== undefined && req.transactionID === id && Object.hasOwn(req.payload.db.sessions ?? {}, String(id));
}

export async function withJournalRequest<T>(headers: Headers, write: boolean,
  operation: (req: PayloadRequest, actor: Actor, grant: Grant) => Promise<T>): Promise<T> {
  const setup = await sandboxSetup();
  if (!setup) throw journalDenied();
  const { default: config } = await import('@/payload.config');
  const payload = await getPayload({ config });
  if (adapterTarget(payload) !== setup.target) throw journalDenied();
  const { user } = await payload.auth({ headers, canSetHeaders: false });
  const grant = actorGrant(user, setup.accounts);
  if (!user || !grant || (write && grant !== 'operator')) throw journalDenied();

  const token = {};
  const req = await createLocalReq({ user, context: { qualityJournal: token } }, payload);
  let transactionId: string | number | undefined;
  if (write) {
    try { transactionId = (await payload.db.beginTransaction()) ?? undefined; }
    catch { throw unconfirmed(); }
    if (transactionId === undefined) throw unconfirmed();
    req.transactionID = transactionId;
  }

  try {
    if (transactionId !== undefined && !Object.hasOwn(payload.db.sessions ?? {}, String(transactionId))) throw unconfirmed();
    const current = await sandboxSetup();
    if (!current || current.target !== setup.target || adapterTarget(payload) !== current.target) throw journalDenied();
    const fresh = await payload.findByID({ collection: 'users', id: user.id, req, overrideAccess: false, depth: 0, disableErrors: true });
    if (!fresh) throw journalDenied();
    const actor = { ...fresh, collection: 'users' } as const;
    if (actorGrant(actor, current.accounts) !== grant) throw journalDenied();
    req.user = actor;
    authority.set(token, { req, actor, grant, transactionId });
    const result = await operation(req, actor, grant);
    if (transactionId !== undefined) {
      if (!journalAppend({ req })) throw unconfirmed();
      await payload.db.commitTransaction(transactionId);
    }
    return result;
  } catch (error) {
    if (transactionId !== undefined) {
      try { await payload.db.rollbackTransaction(transactionId); }
      catch { throw unconfirmed(); }
      if (!(error instanceof APIError) || error.status >= 500) throw unconfirmed();
    }
    throw error;
  } finally {
    authority.delete(token);
  }
}
