import { notFound } from 'next/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import BatchCard from '@/features/production-records/BatchCard';
import { loadProductionRecordsAction } from '@/features/production-records/record.actions';

export const dynamic = 'force-dynamic';

export default async function ProductionRecordPage({ params }: { params: Promise<{ siteId: string; batchId: string }> }) {
  const { siteId, batchId } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(siteId) || !/^[\w-]{1,200}$/.test(batchId)) notFound();
  await requireAppSession(`/production-records/${siteId}/${batchId}`);
  return <BatchCard key={`${siteId}/${batchId}`} siteId={siteId} batchId={batchId}
    initial={await loadProductionRecordsAction(siteId, batchId)} />;
}
