import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import WorkforceWorkspace from '@/features/workforce/components/WorkforceWorkspace';
import { loadWorkforceAction } from '@/features/workforce/workforce.actions';
export default async function WorkforcePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page ?? 1), result = await loadWorkforceAction(null, null, page);
  return <PageLayout title="Grafiki pracy">{result.ok ? <WorkforceWorkspace key={`new-${page}`} initial={result} scheduleKey={null} /> : <section role="alert"><p>{result.message}</p><Link href="/recipes">Katalog i logowanie</Link></section>}</PageLayout>;
}
