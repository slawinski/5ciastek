import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import ScenarioWorkspace from '@/features/investment-scenarios/components/ScenarioWorkspace';
import { loadWorkspaceAction } from '@/features/investment-scenarios/scenario.actions';
export const dynamic = 'force-dynamic';
export default async function InvestmentScenarioPage({ params, searchParams }: { params: Promise<{ scenarioKey: string }>; searchParams: Promise<AppSearchParams> }) {
  const { scenarioKey } = await params;
  await requireAppSession(`/investment-scenarios/${encodeURIComponent(scenarioKey)}`, await searchParams);
  return <ScenarioWorkspace key={scenarioKey} scenarioKey={scenarioKey} initial={await loadWorkspaceAction(scenarioKey)} />;
}
