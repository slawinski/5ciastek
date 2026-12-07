import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import IntelligenceWorkspace from '@/features/kopiec-intelligence/IntelligenceWorkspace';
import { checkIntelligenceAccessAction } from '@/features/kopiec-intelligence/intelligence.actions';
import { runPinSchema } from '@/features/kopiec-intelligence/schema';

export const dynamic = 'force-dynamic';

export default async function KopiecIntelligencePage({ searchParams }: { searchParams: Promise<{ scenario?: string | string[]; revision?: string | string[]; run?: string | string[] }> }) {
  const { scenario, revision, run } = await searchParams;
  await requireAppSession('/kopiec-intelligence', { scenario, revision, run });
  const access = await checkIntelligenceAccessAction();
  const hasPin = [scenario, revision, run].some(value => value !== undefined);
  const pin = runPinSchema.safeParse({
    scenarioKey: scenario,
    revisionId: typeof revision === 'string' && /^\d+$/.test(revision) ? Number(revision) : null,
    runId: typeof run === 'string' && /^\d+$/.test(run) ? Number(run) : null,
  });
  return <PageLayout title="Kopiec Intelligence">
    {access.ok ? <IntelligenceWorkspace key={JSON.stringify([access.data, pin.data, hasPin])} binding={access.data} pin={pin.data} invalidPin={hasPin && !pin.success} />
      : access.category === 'denied' ? <p>Brak dostępu. Ta strona wymaga konta administratora.</p>
        : <p role="alert">Nie można teraz sprawdzić dostępu. Odśwież stronę, aby ponowić próbę.</p>}
  </PageLayout>;
}
