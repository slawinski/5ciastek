import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { loadSalesMetadataAction } from '@/features/operational-balances/metadata.actions';
import SalesCsvPreview from '@/features/operational-balances/components/SalesCsvPreview';

export default async function OperationalBalancesPage() {
  const result = await loadSalesMetadataAction();
  return <PageLayout title="Podgląd sprzedaży CSV">{result.ok ? <SalesCsvPreview publications={result.publications} /> : <section role="alert"><p>{result.message}</p><Link href="/recipes">Katalog i logowanie</Link><p><a href="/operational-balances">Ponów odczyt publikacji</a></p></section>}</PageLayout>;
}
