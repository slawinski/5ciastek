import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { readAppSession, requireAppSession } from '@/features/auth/session.server';
import { listRecorderSites } from '@/features/production-records/access';
import BatchCard from '@/features/production-records/BatchCard';
import styles from '@/features/production-records/BatchCard.module.css';
import { loadProductionRecordsAction } from '@/features/production-records/record.actions';

export const dynamic = 'force-dynamic';

type Search = Partial<Record<'site' | 'publicationId' | 'plannedPieces', string | string[]>>;

export default async function ProductionRecordsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { site, publicationId, plannedPieces } = await searchParams;
  const pieces = typeof plannedPieces === 'string' && /^[1-9]\d*$/.test(plannedPieces) ? Number(plannedPieces) : NaN;
  const prefill = typeof publicationId === 'string' && /^[1-9]\d*$/.test(publicationId)
    && Number.isSafeInteger(Number(publicationId)) && Number.isSafeInteger(pieces)
    ? { publicationId, plannedPieces: pieces } : undefined;
  await requireAppSession('/production-records', { site, publicationId: prefill?.publicationId, plannedPieces: prefill ? String(pieces) : undefined });
  if (site !== undefined && (typeof site !== 'string' || !/^[a-z0-9-]{1,80}$/.test(site))) notFound();
  const sites = site ? [] : await listRecorderSites(await readAppSession());
  const selected = site ?? (sites.length === 1 ? sites[0].id : undefined);
  if (selected) return <BatchCard key={`${selected}:${prefill?.publicationId ?? ''}:${prefill?.plannedPieces ?? ''}`}
    siteId={selected} prefill={prefill} initial={await loadProductionRecordsAction(selected)} />;

  return <PageLayout title="Produkcja" className={styles.workspace}>
    <p className={styles.badge}>Dane syntetyczne</p>
    <section className={styles.panel} aria-labelledby="records-site-title">
      <h3 id="records-site-title">Wybierz zakład</h3>
      {sites.length === 0 ? <p>To konto nie ma dostępnych zakładów w rejestrze produkcji.</p> :
        <ul className={styles.cards}>{sites.map(option => <li className={styles.batchTile} key={option.id}>
          <Link href={`/production-records?${new URLSearchParams({ site: option.id, ...(prefill && {
            publicationId: prefill.publicationId, plannedPieces: String(prefill.plannedPieces),
          }) })}`} prefetch={false}>{option.label}</Link>
        </li>)}</ul>}
    </section>
  </PageLayout>;
}
