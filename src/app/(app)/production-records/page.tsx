import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/PageLayout';
import Button from '@/components/Button';
import { requireAppSession } from '@/features/auth/session.server';
import BatchCard from '@/features/production-records/BatchCard';
import styles from '@/features/production-records/BatchCard.module.css';
import { loadProductionRecordsAction } from '@/features/production-records/record.actions';

export const dynamic = 'force-dynamic';

export default async function ProductionRecordsPage({ searchParams }: { searchParams: Promise<{ site?: string | string[] }> }) {
  const { site } = await searchParams;
  await requireAppSession('/production-records', { site });
  if (site !== undefined && (typeof site !== 'string' || !/^[a-z0-9-]{1,80}$/.test(site))) notFound();
  if (site) return <BatchCard key={site} siteId={site} initial={await loadProductionRecordsAction(site)} />;

  return <PageLayout title="Rejestr produkcji" className={styles.workspace}>
    <p className={styles.badge}>Dane syntetyczne</p>
    <section className={styles.panel} aria-labelledby="records-site-title">
      <h3 id="records-site-title">Otwórz listę partii</h3>
      <p>Wpisz kod zakładu z zestawu demonstracyjnego. Dostęp jest sprawdzany dla wybranego zakładu.</p>
      <form className={styles.form} action="/production-records" method="get">
        <label htmlFor="records-site">Kod zakładu</label>
        <input id="records-site" name="site" pattern="[a-z0-9\-]{1,80}" autoComplete="off" required />
        <Button type="submit">Otwórz zakład</Button>
      </form>
    </section>
  </PageLayout>;
}
