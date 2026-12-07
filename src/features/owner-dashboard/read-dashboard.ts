import 'server-only';
import { resolveDashboardAccess } from './access';
import { dashboardDaySchema, defaultDashboardDay, type DashboardView, type SourceFamily, type SourceResult } from './contracts';
import { projectDashboard } from './projection';
import { readSyntheticPacket } from './synthetic-sources';

export type DashboardQuery = Record<string, string | string[] | undefined>;
export type DashboardRead = { ok: true; view: DashboardView }
  | { ok: false; category: 'denied' | 'auth' | 'invalid-date' };

export async function readDashboard(headers: Headers, query: DashboardQuery = {}): Promise<DashboardRead> {
  const access = await resolveDashboardAccess(headers);
  if (!access.ok) return access;

  // Only date is accepted from the request; scope and source keys come from the server grant.
  const date = dashboardDaySchema.safeParse(query.date === undefined ? defaultDashboardDay : query.date);
  if (!date.success) return { ok: false, category: 'invalid-date' };
  const day = date.data;
  const { scope, families } = access.grant;
  const entries = await Promise.all(families.map(async (family): Promise<[SourceFamily, SourceResult]> => {
    try {
      return [family, { status: 'read', packet: await readSyntheticPacket({ scope, day, family }) }];
    } catch {
      return [family, { status: 'failed' }];
    }
  }));
  return { ok: true, view: projectDashboard(scope, day, new Map(entries)) };
}
