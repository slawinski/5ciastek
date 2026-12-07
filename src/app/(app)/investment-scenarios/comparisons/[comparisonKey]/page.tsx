import { PageLayout } from '@/components/PageLayout';
import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import { ScenarioComparison } from '@/features/investment-scenarios/components/ScenarioComparison';
import { loadComparisonAction } from '@/features/investment-scenarios/comparison.actions';
import styles from '@/features/investment-scenarios/components/ScenarioWorkspace.module.css';
export const dynamic = 'force-dynamic';
export default async function ComparisonPage({ params, searchParams }: { params: Promise<{ comparisonKey: string }>; searchParams: Promise<AppSearchParams> }) {
  const { comparisonKey } = await params;
  await requireAppSession(`/investment-scenarios/comparisons/${encodeURIComponent(comparisonKey)}`, await searchParams);
  return <PageLayout title="Zapisane porównanie"><div className={styles.workspace}><ScenarioComparison key={comparisonKey} comparisonKey={comparisonKey} initial={await loadComparisonAction(comparisonKey)} /></div></PageLayout>;
}
