import { headers } from 'next/headers';
import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import OwnerDashboard from '@/features/owner-dashboard/components/OwnerDashboard';
import { readDashboard, type DashboardQuery } from '@/features/owner-dashboard/read-dashboard';

export const dynamic = 'force-dynamic';

export default async function OwnerDashboardPage({ searchParams }: { searchParams: Promise<DashboardQuery> }) {
  const query = await searchParams;
  await requireAppSession('/owner-dashboard', query);
  const result = await readDashboard(await headers(), query);
  return <PageLayout title="Panel właściciela"><OwnerDashboard result={result} /></PageLayout>;
}
