import { PageLayout } from '@/components/PageLayout';
import OrderWorkspace from '@/features/b2b-orders/components/OrderWorkspace';
import { loadOrderAction, loadOrderMetadataAction } from '@/features/b2b-orders/order.actions';

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ recentPage?: string }> }) {
  const query = await searchParams;
  await requireAppSession('/b2b-orders', query);
  const initial = await loadOrderAction(null, Number(query.recentPage ?? 1));
  const metadata = initial.ok ? await loadOrderMetadataAction() : initial;
  return <PageLayout title="Zamówienia B2B"><OrderWorkspace key={`new-${query.recentPage ?? 1}`} initial={initial} initialMetadata={metadata} /></PageLayout>;
}
import { requireAppSession } from '@/features/auth/session.server';
