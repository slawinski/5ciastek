import BatchWorkspace from '@/features/fermentation-observations/components/BatchWorkspace';
import { loadObservationWorkspaceAction } from '@/features/fermentation-observations/observation.actions';

export const dynamic = 'force-dynamic';

export default async function ObservationsPage({ searchParams }: { searchParams: Promise<{ after?: string | string[] }> }) {
  const { after } = await searchParams;
  return <BatchWorkspace key={String(after)} initial={await loadObservationWorkspaceAction({ after })} />;
}
