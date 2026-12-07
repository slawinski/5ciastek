import { headers } from 'next/headers';
import { PageLayout } from '@/components/PageLayout';
import OwnerDashboard from '@/features/owner-dashboard/components/OwnerDashboard';
import { readDashboard, type DashboardQuery } from '@/features/owner-dashboard/read-dashboard';

export const dynamic = 'force-dynamic';

export default async function OwnerDashboardPage({ searchParams }: { searchParams: Promise<DashboardQuery> }) {
  const result = await readDashboard(await headers(), await searchParams);
  return <PageLayout title="Panel właściciela"><OwnerDashboard result={result} /></PageLayout>;
}
