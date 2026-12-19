import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import Link from 'next/link';
import { APIError } from 'payload';
import { PageLayout } from '@/components/PageLayout';
import { readAppSession, requireAppSession } from '@/features/auth/session.server';
import { listRecorderSites } from '@/features/production-records/access';
import { boardDay } from '@/features/production-records/board-date';
import ProductionBoard from '@/features/production-records/ProductionBoard';
import styles from '@/features/production-records/BatchCard.module.css';
import { readProductionBoard } from '@/features/production-records/service';
import { batchStartSearch, readBatchStartSearch } from '@/features/production-records/start-handoff';

export const dynamic = 'force-dynamic';

type Search = Partial<Record<'site' | 'date' | 'publicationId' | 'plannedPieces' | 'portions', string | string[]>>;

export default async function ProductionRecordsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const { site, date } = search;
  // A date selection is board navigation, not a recipe start handoff.
  const prefill = date === undefined ? readBatchStartSearch(search) : undefined;
  const handoff = prefill ? batchStartSearch(prefill) : undefined;
  await requireAppSession('/production-records', { site, date, ...handoff });
  if (site !== undefined && (typeof site !== 'string' || !/^[a-z0-9-]{1,80}$/.test(site))) notFound();
  const sites = site ? [] : await listRecorderSites(await readAppSession());
  const selected = site ?? (sites.length === 1 ? sites[0].id : undefined);
  const now = new Date().toISOString();
  if (selected) {
    try {
      const { view } = await readProductionBoard(await headers(), selected, date);
      return <ProductionBoard key={new URLSearchParams({ site: selected, ...(typeof date === 'string' ? { date } : {}), ...handoff }).toString()}
        view={view} prefill={prefill} />;
    } catch (error) {
      const day = boardDay(date, now) ?? boardDay(undefined, now)!;
      const message = error instanceof APIError && (error.status === 403 || error.status === 400) ? error.message
        : day.historical ? 'Nie udało się odtworzyć tablicy dla wybranego dnia.' : 'Nie udało się odczytać rejestru.';
      return <ProductionBoard siteId={selected} date={day.date} today={day.today} message={message} prefill={prefill} />;
    }
  }

  const day = boardDay(date, now);
  const dayQuery = date !== undefined && day ? { date: day.date } : undefined;

  return <PageLayout title="Produkcja" className={styles.workspace}>
    <p className={styles.badge}>Dane syntetyczne</p>
    {!day && <p role="alert">Wybierz poprawną datę, nie późniejszą niż dzisiaj.</p>}
    <section className={styles.panel} aria-labelledby="records-site-title">
      <h3 id="records-site-title">Wybierz zakład</h3>
      {sites.length === 0 ? <p>To konto nie ma dostępnych zakładów w rejestrze produkcji.</p> :
        <ul className={styles.cards}>{sites.map(option => <li className={styles.batchTile} key={option.id}>
          <Link href={`/production-records?${new URLSearchParams({ site: option.id, ...dayQuery, ...handoff })}`} prefetch={false}>{option.label}</Link>
        </li>)}</ul>}
    </section>
  </PageLayout>;
}
