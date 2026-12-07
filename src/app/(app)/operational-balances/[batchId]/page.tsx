import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import { readSalesAdmissionAction } from '@/features/operational-balances/admission.actions';
import SalesAdmissionReceipt from '@/features/operational-balances/components/SalesAdmissionReceipt';

export default async function SalesAdmissionPage({ params, searchParams }: { params: Promise<{ batchId: string }>; searchParams: Promise<AppSearchParams> }) {
  const { batchId } = await params;
  await requireAppSession(`/operational-balances/${encodeURIComponent(batchId)}`, await searchParams);
  const result = await readSalesAdmissionAction(Number(batchId));
  return <PageLayout title="Historia przyjęcia sprzedaży">{result.ok ? <SalesAdmissionReceipt receipt={result.receipt} /> : <section role="alert"><p>{result.message}</p><Link href="/operational-balances">Wróć do przyjęć</Link></section>}</PageLayout>;
}
