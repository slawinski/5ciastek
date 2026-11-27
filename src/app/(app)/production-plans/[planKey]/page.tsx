import PlanWorkspace from '@/features/production-plans/components/PlanWorkspace';
export default async function ProductionPlanPage({ params, searchParams }: { params: Promise<{ planKey: string }>; searchParams: Promise<{ revision?: string }> }) {
  const { planKey } = await params; const { revision } = await searchParams;
  return <PlanWorkspace planKey={planKey} revisionId={revision === undefined ? null : Number(revision)} />;
}
