import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { requireAppSession } from '@/features/auth/session.server';
import { loadSalesMetadataAction } from '@/features/operational-balances/metadata.actions';
import SalesCsvPreview from '@/features/operational-balances/components/SalesCsvPreview';
import { listSalesAdmissionsAction } from '@/features/operational-balances/admission.actions';
import { formatPLN } from '@/features/operational-balances/analyze';
import styles from '@/features/operational-balances/components/SalesCsvPreview.module.css';

export default async function OperationalBalancesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  await requireAppSession('/operational-balances', query);
  const page = Number(query.page ?? 1);
  const [result, saved] = await Promise.all([loadSalesMetadataAction(), listSalesAdmissionsAction(page)]);
  return <PageLayout title="Sprzedaż CSV — podgląd i przyjęcia">
    {result.ok ? <SalesCsvPreview publications={result.publications} /> : <section role="alert"><p>{result.message}</p><Link href="/recipes">Katalog i logowanie</Link><p><a href="/operational-balances">Ponów odczyt publikacji</a></p></section>}
    {saved.ok ? <section className={styles.section} aria-labelledby="sales-history"><h2 id="sales-history">Zapisane rozliczenia</h2>{saved.history.docs.length === 0 ? <p>Brak zapisanych rozliczeń na tej stronie.</p> : <ul className={styles.historyList}>{saved.history.docs.map(receipt => <li key={receipt.id}><Link href={`/operational-balances/${receipt.id}`}>Rozliczenie #{receipt.id}</Link> · {receipt.createdAt} · przyjęte {receipt.summary.accepted} · {formatPLN(receipt.summary.total.cents)}</li>)}</ul>}
      <nav className={styles.receiptLinks} aria-label="Strony historii przyjęć">{page > 1 && <Link href={`/operational-balances?page=${page - 1}`}>Poprzednie rozliczenia</Link>} <span>Strona {saved.history.page} z {Math.max(1, saved.history.totalPages)}</span> {page < saved.history.totalPages && <Link href={`/operational-balances?page=${page + 1}`}>Następne rozliczenia</Link>}</nav>
    </section> : <p role="alert">{saved.message}</p>}
  </PageLayout>;
}
