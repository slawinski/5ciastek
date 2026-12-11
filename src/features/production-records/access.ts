import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { APIError, createLocalReq, getPayload, type Payload, type PayloadRequest } from 'payload';
import { z } from 'zod';
import { recorderIdSchema } from './schema';

const accountId = z.int().positive();
const grantSchema = z.strictObject({ accountId, role: z.enum(['operator', 'admin-operator', 'viewer']),
  batchIds: z.array(recorderIdSchema).min(1).optional() });
const siteSchema = z.strictObject({ id: z.string().regex(/^[a-z0-9-]{1,80}$/), label: z.string().trim().min(1).max(100),
  publicationIds: z.union([z.array(accountId), z.literal('catalog')]), grants: z.array(grantSchema).refine(grants =>
    new Set(grants.map(grant => grant.accountId)).size === grants.length) });
const sitesSchema = z.tuple([siteSchema, siteSchema]).refine(([a, b]) => a.id !== b.id);
type Site = z.infer<typeof siteSchema>;
export type RecorderSiteOption = Pick<Site, 'id' | 'label'>;
type Grant = z.infer<typeof grantSchema>;
type Actor = NonNullable<PayloadRequest['user']>;

async function sandboxSetup() {
  const { DATABASE_URI: target, CONFIRM_DATABASE_URI: confirmed, PRODUCTION_RECORDS_GRANTS: mapping } = process.env;
  const uid = process.getuid?.();
  if (!target?.startsWith('file:///') || target !== confirmed || !mapping || uid === undefined) return null;
  try {
    const sites = sitesSchema.parse(JSON.parse(mapping));
    const path = fileURLToPath(target);
    const directory = dirname(path);
    if (pathToFileURL(path).href !== target || basename(path) !== 'smoke.db'
      || !/^5ciastek-production-records-[A-Za-z0-9]+$/.test(basename(directory))
      || dirname(directory) !== await realpath(tmpdir())) return null;
    const parent = await lstat(directory);
    if (!parent.isDirectory() || parent.uid !== uid || (parent.mode & 0o777) !== 0o700) return null;
    const db = await lstat(path);
    if (!db.isFile() || db.uid !== uid || db.nlink !== 1 || (db.mode & 0o077) !== 0) return null;
    return { target, sites, dev: db.dev, ino: db.ino };
  } catch {
    return null;
  }
}

function actorGrant(actor: PayloadRequest['user'], site: Site) {
  if (actor?.collection !== 'users') return;
  return site.grants.find(grant => grant.accountId === actor.id &&
    actor.role === (grant.role === 'operator' ? 'baker' : 'administrator'));
}

export const permitsWrite = (grant: Grant) => grant.role !== 'viewer';

/** Navigation hints only; all batch reads and writes still use withRecorderRequest. */
export async function listRecorderSites(actor: PayloadRequest['user'], forCreation = false) {
  const setup = await sandboxSetup();
  return setup?.sites.filter(site => {
    const grant = actorGrant(actor, site);
    return grant && (!forCreation || (permitsWrite(grant) && !grant.batchIds));
  }).map(({ id, label }) => ({ id, label })) ?? [];
}

const adapterTarget = (payload: Payload) => (payload.db as Partial<Pick<SQLiteAdapter, 'clientConfig'>>).clientConfig?.url;
export const recorderDenied = () => new APIError('Brak dostępu do rejestru produkcji.', 403);
export const recorderUnavailable = () => new APIError('Nie można potwierdzić stanu rejestru. Spróbuj ponownie.', 503);
export const permitsBatch = (grant: Grant, batchId: string) => !grant.batchIds || grant.batchIds.includes(batchId);

type RequestGrant = { req: PayloadRequest; actor: Actor; site: Site; grant: Grant; write: boolean;
  transactionId: string | number; session: object };
// Payload can initialize its hooks from a different route bundle than the action.
// Share only the registry; each grant still requires the live request and transaction.
const registryKey = Symbol.for('5ciastek.productionRecords.requestAuthority');
const registryOwner = globalThis as typeof globalThis & { [registryKey]?: WeakMap<object, RequestGrant> };
const authority = registryOwner[registryKey] ??= new WeakMap<object, RequestGrant>();
function liveGrant(req: PayloadRequest) {
  const entry = authority.get(req.context?.productionRecords as object);
  if (!entry || req.user?.collection !== 'users' || req.user.id !== entry.actor.id || req.user.role !== entry.actor.role) return;
  if (req.transactionID !== entry.transactionId || req.payload.db.sessions?.[entry.transactionId] !== entry.session) {
    throw recorderUnavailable();
  }
  return entry;
}

export function recorderRead({ req }: { req: PayloadRequest }) {
  const entry = liveGrant(req);
  // The service narrows batch reads; receipt-key and head lookups need site metadata.
  return entry ? { siteId: { equals: entry.site.id } } : false;
}

export function recorderAppend({ req }: { req: PayloadRequest }) {
  const entry = liveGrant(req);
  return Boolean(entry?.req === req && entry.write && permitsWrite(entry.grant));
}

export function recorderAppendScope(req: PayloadRequest, data: { siteId?: string; batchId?: string }) {
  const entry = liveGrant(req);
  return entry && entry.req === req && entry.write && permitsWrite(entry.grant)
    && entry.site.id === data.siteId && data.batchId !== undefined
    && permitsBatch(entry.grant, data.batchId);
}

export async function withRecorderRequest<T>(headers: Headers, siteId: string, write: boolean,
  operation: (entry: RequestGrant) => Promise<T>): Promise<T> {
  const setup = await sandboxSetup();
  const selected = setup?.sites.find(site => site.id === siteId);
  if (!setup || !selected) throw recorderDenied();
  const payload = await import('@/payload.config').then(({ default: config }) => getPayload({ config }))
    .catch(() => { throw recorderUnavailable(); });
  if (adapterTarget(payload) !== setup.target) throw recorderDenied();
  const { user } = await payload.auth({ headers, canSetHeaders: false }).catch(() => { throw recorderUnavailable(); });
  const initial = actorGrant(user, selected);
  if (!user || !initial || (write && !permitsWrite(initial))) throw recorderDenied();

  const token = {};
  const req = await createLocalReq({ user, context: { productionRecords: token } }, payload);
  let transactionId: string | number | null;
  try { transactionId = await payload.db.beginTransaction(); }
  catch { throw recorderUnavailable(); }
  if (transactionId == null) throw recorderUnavailable();
  req.transactionID = transactionId;
  const session = payload.db.sessions?.[transactionId];
  try {
    if (!session) throw recorderUnavailable();
    const current = await sandboxSetup();
    const site = current?.sites.find(site => site.id === siteId);
    if (!current || !site || current.target !== setup.target || adapterTarget(payload) !== current.target
      || current.dev !== setup.dev || current.ino !== setup.ino) throw recorderDenied();
    if (payload.db.sessions?.[transactionId] !== session) throw recorderUnavailable();
    const fresh = await payload.findByID({ collection: 'users', id: user.id, req, overrideAccess: false, depth: 0, disableErrors: true });
    if (!fresh) throw recorderDenied();
    const actor = { ...fresh, collection: 'users' } as const;
    const grant = actorGrant(actor, site);
    if (!grant || grant.role !== initial.role) throw recorderDenied();
    req.user = actor;
    const entry = { req, actor, site, grant, write, transactionId, session };
    authority.set(token, entry);
    const result = await operation(entry);
    if (!liveGrant(req)) throw recorderUnavailable();
    await payload.db.commitTransaction(transactionId);
    return result;
  } catch (error) {
    if (payload.db.sessions?.[transactionId]) {
      try { await payload.db.rollbackTransaction(transactionId); }
      catch { throw recorderUnavailable(); }
    }
    if (error instanceof APIError && [400, 403, 409].includes(error.status)) throw error;
    throw recorderUnavailable();
  } finally {
    authority.delete(token);
  }
}
