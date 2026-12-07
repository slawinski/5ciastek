import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import OrderWorkspace from '@/features/b2b-orders/components/OrderWorkspace';
import { loadOrderAction, loadOrderMetadataAction } from '@/features/b2b-orders/order.actions';

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ orderKey: string }>;
  searchParams: Promise<{ revision?: string; verification?: string; revisionPage?: string; verificationPage?: string; recentPage?: string }>;
}) {
  const { orderKey } = await params, query = await searchParams;
  await requireAppSession(`/b2b-orders/${encodeURIComponent(orderKey)}`, query);
  const selection = { orderKey, revisionId: query.revision === undefined ? null : Number(query.revision), verificationId: query.verification === undefined ? null : Number(query.verification), revisionPage: Number(query.revisionPage ?? 1), verificationPage: Number(query.verificationPage ?? 1) };
  const initial = await loadOrderAction(selection, Number(query.recentPage ?? 1));
  const metadata = initial.ok && !initial.order?.readOnly ? await loadOrderMetadataAction() : { ok: true as const, metadata: { options: [], page: 1, totalDocs: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false, emptyMessage: 'Publikacje nie są potrzebne do odczytu historii.' } };
  return <PageLayout title="Zamówienie B2B i historia"><OrderWorkspace key={`${orderKey}-${JSON.stringify(query)}`} initial={initial} initialMetadata={metadata} selection={selection} /></PageLayout>;
}
