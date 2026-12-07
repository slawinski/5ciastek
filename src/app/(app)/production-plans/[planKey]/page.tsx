import { requireAppSession } from '@/features/auth/session.server';
import PlanWorkspace from '@/features/production-plans/components/PlanWorkspace';
export default async function ProductionPlanPage({ params, searchParams }: { params: Promise<{ planKey: string }>; searchParams: Promise<{ revision?: string }> }) {
  const { planKey } = await params;
  const query = await searchParams;
  await requireAppSession(`/production-plans/${encodeURIComponent(planKey)}`, query);
  const { revision } = query;
  return <PlanWorkspace planKey={planKey} revisionId={revision === undefined ? null : Number(revision)} />;
}
