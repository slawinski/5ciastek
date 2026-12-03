import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { readSalesAdmissionAction } from '@/features/operational-balances/admission.actions';
import SalesAdmissionReceipt from '@/features/operational-balances/components/SalesAdmissionReceipt';

export default async function SalesAdmissionPage({ params }: { params: Promise<{ batchId: string }> }) {
  const result = await readSalesAdmissionAction(Number((await params).batchId));
  return <PageLayout title="Historia przyjęcia sprzedaży">{result.ok ? <SalesAdmissionReceipt receipt={result.receipt} /> : <section role="alert"><p>{result.message}</p><Link href="/operational-balances">Wróć do przyjęć</Link></section>}</PageLayout>;
}
