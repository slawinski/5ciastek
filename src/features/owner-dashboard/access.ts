import 'server-only';
import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { getPayload } from 'payload';
import { z } from 'zod';
import { sourceFamilies, type Scope, type SourceFamily } from './contracts';

const id = z.int().positive();
const accountIds = z.strictObject({ full: id, restricted: id, other: id.optional() }).refine(
  ({ full, restricted, other }) => full !== restricted && other !== full && other !== restricted,
);
const grants = {
  full: { scope: 'demo-main', families: sourceFamilies },
  restricted: { scope: 'demo-main', families: ['sales', 'stockout'] },
  other: { scope: 'demo-other', families: ['sales'] },
} as const satisfies Record<keyof z.infer<typeof accountIds>, { scope: Scope; families: readonly SourceFamily[] }>;

async function sandboxSetup() {
  const { DATABASE_URI: target, CONFIRM_DATABASE_URI: confirmed, OWNER_DASHBOARD_GRANTS: mapping } = process.env;
  const uid = process.getuid?.();
  if (!target?.startsWith('file:///') || target !== confirmed || !mapping || uid === undefined) return null;
  try {
    const accounts = accountIds.safeParse(JSON.parse(mapping));
    if (!accounts.success) return null;
    const path = fileURLToPath(target);
    const directory = dirname(path);
    if (pathToFileURL(path).href !== target || basename(path) !== 'smoke.db'
      || !/^5ciastek-owner-dashboard-[A-Za-z0-9]+$/.test(basename(directory))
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

const denied = { ok: false, category: 'denied' } as const;

export async function resolveDashboardAccess(headers: Headers) {
  const setup = await sandboxSetup();
  if (!setup) return denied;

  try {
    const { default: config } = await import('@/payload.config');
    const payload = await getPayload({ config });
    // Payload may already have been initialized by another request in this process.
    if ((payload.db as Partial<Pick<SQLiteAdapter, 'clientConfig'>>).clientConfig?.url !== setup.target) return denied;
    const { user } = await payload.auth({ headers });
    if (user?.collection !== 'users' || user.role !== 'administrator') return denied;
    for (const role of ['full', 'restricted', 'other'] as const) {
      const account = setup.accounts[role];
      if (account !== undefined && account === user.id) return { ok: true, grant: grants[role] } as const;
    }
    return denied;
  } catch {
    return { ok: false, category: 'auth' } as const;
  }
}
