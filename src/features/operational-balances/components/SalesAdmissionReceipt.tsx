import Link from 'next/link';
import type { AdmissionReceipt } from '../admission.schema';
import { formatPLN } from '../analyze';
import styles from './SalesCsvPreview.module.css';

const statuses = { accepted: 'Przyjęta', duplicate: 'Powtórzona', conflict: 'Konflikt', error: 'Błąd' };
/** Frozen server receipt; never reconstructed from the current preview or names. */
export default function SalesAdmissionReceipt({ receipt }: { receipt: AdmissionReceipt }) {
  const { summary } = receipt.body;
  return <section className={styles.section} aria-labelledby={`saved-receipt-${receipt.id}`}>
    <h2 id={`saved-receipt-${receipt.id}`}>Zapisane rozliczenie #{receipt.id}</h2>
    <p>Potwierdzony zapis {receipt.createdAt}, autor #{receipt.actor}. Źródło: KoPieC gross v1; strefa {receipt.body.zone}.</p>
    <p role="status">Przyjęte: {summary.accepted}; powtórzone: {summary.duplicate}; konflikty: {summary.conflict}; błędy: {summary.error}. Nowe wydania brutto: {summary.total.quantity} szt. / {formatPLN(summary.total.cents)}.</p>
    {(summary.error > 0 || summary.conflict > 0) && <p className={styles.notice}>Rozliczenie częściowe — nie wszystkie pozycje zostały przyjęte.</p>}
    {summary.accepted === 0 && <p>Nie dodano żadnej nowej pozycji. Zapisano rozliczenie i przyczyny poniżej.</p>}
    <nav className={styles.receiptLinks} aria-label={`Nawigacja rozliczenia ${receipt.id}`}><Link href={`/operational-balances/${receipt.id}`}>Otwórz niezmienną historię #{receipt.id}</Link><a href="/operational-balances">Lista rozliczeń i nowy podgląd</a></nav>
    <p>Przyjęcie sprzedaży nie jest ruchem magazynowym, refundem ani raportem kompletności tygodnia.</p>
    <div className={styles.tableScroll} role="region" tabIndex={0} aria-label={`Zapisane pozycje rozliczenia ${receipt.id}`}><table>
      <caption>Historyczne pozycje i kwalifikacja z chwili przyjęcia</caption><thead><tr><th>Rekord / źródło / ID</th><th>Publikacja i czas</th><th>Status i powody</th><th>Nowa kwota brutto</th></tr></thead>
      <tbody>{receipt.body.rows.map(row => <tr key={row.record}><td>{row.record} / {row.source.source} / {row.source.lineId}<br />SKU {row.source.sourceSku}, {row.source.location}</td><td>{row.publication ? `${row.publication.name} · ${row.publication.versionKey}` : 'Brak mapowania'}<br />{row.source.occurredAt}</td><td><strong>{statuses[row.status]}</strong><ul>{row.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></td><td>{row.cents === null ? 'Nie doliczono' : formatPLN(row.cents)}</td></tr>)}</tbody>
    </table></div>
  </section>;
}
