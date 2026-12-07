import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import ScenarioWorkspace from '@/features/investment-scenarios/components/ScenarioWorkspace';
import { loadWorkspaceAction } from '@/features/investment-scenarios/scenario.actions';
export const dynamic = 'force-dynamic';
export default async function InvestmentScenariosPage({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/investment-scenarios', await searchParams);
  return <ScenarioWorkspace scenarioKey={null} initial={await loadWorkspaceAction(null)} />;
}
