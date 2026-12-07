import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import { HistoryDashboard } from '@/features/history';

export default async function Page({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/bake-history', await searchParams);
  return <HistoryDashboard />;
}
