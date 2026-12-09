import { type AppSearchParams } from '@/features/auth/navigation';
import { readAppSession, requireAppSession } from '@/features/auth/session.server';
import { listRecorderSites } from '@/features/production-records/access';
import Catalog from '@/features/recipes/components/Catalog';

export default async function Page({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/recipes', await searchParams);
  const sites = await listRecorderSites(await readAppSession(), true);
  return <Catalog quickStartSite={sites.length === 1 ? sites[0].id : undefined} />;
}
