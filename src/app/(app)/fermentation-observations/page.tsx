import { requireAppSession } from '@/features/auth/session.server';
import BatchWorkspace from '@/features/fermentation-observations/components/BatchWorkspace';
import { loadObservationWorkspaceAction } from '@/features/fermentation-observations/observation.actions';

export const dynamic = 'force-dynamic';

export default async function ObservationsPage({ searchParams }: { searchParams: Promise<{ after?: string | string[] }> }) {
  const query = await searchParams;
  await requireAppSession('/fermentation-observations', query);
  const { after } = query;
  return <BatchWorkspace key={String(after)} initial={await loadObservationWorkspaceAction({ after })} />;
}
