import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import WorkforceWorkspace from '@/features/workforce/components/WorkforceWorkspace';
import { loadWorkforceAction } from '@/features/workforce/workforce.actions';
export default async function SchedulePage({ params, searchParams }: { params: Promise<{ scheduleKey: string }>; searchParams: Promise<{ revision?: string; page?: string }> }) {
  const { scheduleKey: key } = await params;
  const query = await searchParams;
  await requireAppSession(`/workforce/${encodeURIComponent(key)}`, query);
  const revision = query.revision ? Number(query.revision) : null, page = Number(query.page ?? 1), result = await loadWorkforceAction(key, revision, page);
  return <PageLayout title="Grafik i historia">{result.ok ? <WorkforceWorkspace key={`${key}-${revision}-${page}`} initial={result} scheduleKey={key} pinned={revision !== null} /> : <section role="alert"><p>{result.message}</p><Link href="/workforce">Wróć do grafików</Link></section>}</PageLayout>;
}
