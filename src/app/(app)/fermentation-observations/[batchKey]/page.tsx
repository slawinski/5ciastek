import { requireAppSession } from '@/features/auth/session.server';
import BatchWorkspace from '@/features/fermentation-observations/components/BatchWorkspace';
import { loadObservationWorkspaceAction } from '@/features/fermentation-observations/observation.actions';

export const dynamic = 'force-dynamic';

export default async function BatchPage({ params, searchParams }: { params: Promise<{ batchKey: string }>;
  searchParams: Promise<{ revision?: string | string[]; audit?: string | string[] }> }) {
  const { batchKey } = await params;
  const query = await searchParams;
  await requireAppSession(`/fermentation-observations/${encodeURIComponent(batchKey)}`, query);
  const { revision, audit } = query;
  const initial = await loadObservationWorkspaceAction({ batchId: batchKey, revisionId: revision, auditPage: audit });
  return <BatchWorkspace key={JSON.stringify([batchKey, revision, audit])} initial={initial} />;
}
