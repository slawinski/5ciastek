import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import { checkDemandAccess } from '@/features/demand-history/access';
import DemandHistoryWorkspace from '@/features/demand-history/components/DemandHistoryWorkspace';
import DemandBaselinePanel from '@/features/demand-history/components/DemandBaselinePanel';
import { listDemandRecommendationsAction, readDemandRecommendationAction } from '@/features/demand-history/recommendation.actions';

type DemandQuery = { historia?: string | string[]; rekomendacja?: string | string[]; korekta?: string | string[];
  strona?: string | string[]; przelicz?: string | string[] };

export default async function DemandHistoryPage({ searchParams }: { searchParams: Promise<DemandQuery> }) {
  const query = await searchParams;
  await requireAppSession('/demand-history', query);
  const access = await checkDemandAccess();
  if (!access.ok) return <PageLayout title="Historia sprzedaży i dostępności">
      <p role="alert">{access.message}</p>
      <p><Link href="/recipes">Katalog i logowanie</Link></p>
      {access.category === 'auth' && <p><a href="/demand-history">Ponów sprawdzenie uprawnień</a></p>}
  </PageLayout>;

  const { historia, rekomendacja, korekta, strona, przelicz } = query;
  if (historia === undefined && rekomendacja === undefined) {
    return <PageLayout title="Historia sprzedaży i dostępności"><DemandHistoryWorkspace /></PageLayout>;
  }
  // Pass malformed pins through as invalid, never silently reopen a different version.
  const integer = (value: string | string[]) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  const page = strona === undefined ? 1 : integer(strona);
  const result = rekomendacja === undefined ? await listDemandRecommendationsAction(page)
    : await readDemandRecommendationAction(typeof rekomendacja === 'string' ? rekomendacja : '', korekta === undefined ? undefined : integer(korekta), page);
  return <PageLayout title="Dzienne rekomendacje sprzedaży">
    {!result.ok ? <DemandBaselinePanel error={result.message} /> : 'original' in result.result
      ? <DemandBaselinePanel key={`${result.result.original.id}:${result.result.selected?.id ?? ''}:${przelicz === '1'}:${page}`}
          detail={result.result} recalculate={przelicz === '1'} />
      : <DemandBaselinePanel key={`list:${page}`} list={result.result} />}
  </PageLayout>;
}
