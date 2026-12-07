import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { checkDemandAccess } from '@/features/demand-history/access';
import DemandHistoryWorkspace from '@/features/demand-history/components/DemandHistoryWorkspace';

export default async function DemandHistoryPage() {
  const access = await checkDemandAccess();
  return <PageLayout title="Historia sprzedaży i dostępności">
    {access.ok ? <DemandHistoryWorkspace /> : <>
      <p role="alert">{access.message}</p>
      <p><Link href="/recipes">Katalog i logowanie</Link></p>
      {access.category === 'auth' && <p><a href="/demand-history">Ponów sprawdzenie uprawnień</a></p>}
    </>}
  </PageLayout>;
}
