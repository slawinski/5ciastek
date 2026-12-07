import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import PlanWorkspace from '@/features/production-plans/components/PlanWorkspace';

export default async function ProductionPlansPage({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/production-plans', await searchParams);
  return <PlanWorkspace />;
}
