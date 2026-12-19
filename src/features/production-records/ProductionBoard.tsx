import Link from 'next/link';
import Button from '@/components/Button';
import { PageLayout } from '@/components/PageLayout';
import ElapsedTime from './ElapsedTime';
import GuidedStart, { RefreshProductionBoard } from './GuidedStart';
import type { ProductionBoardView } from './service';
import { batchStartHref, type BatchStart } from './start-handoff';
import styles from './BatchCard.module.css';

const root = '/production-records';
const clock = new Intl.DateTimeFormat('pl-PL', { timeStyle: 'medium', timeZone: 'Europe/Warsaw' });
const pieces = new Intl.NumberFormat('pl-PL');
const labels = { active: 'Aktywności trwają', retarded: 'W retarderze', idle: 'Brak trwających aktywności',
  unstarted: 'Nierozpoczęta', finished: 'Rozliczona', discarded: 'Odrzucona' };

type BoardProps = { view: ProductionBoardView; prefill?: BatchStart }
  | { view?: never; siteId: string; date: string; today: string; message: string; prefill?: BatchStart };

export default function ProductionBoard(props: BoardProps) {
  const { view, prefill } = props;
  const siteId = view ? view.site.id : props.siteId;
  const date = view ? view.date : props.date;
  const today = view ? view.today : props.today;
  const historical = date < today;
  const selection = date !== today ? { date } : undefined;
  const currentHref = `${root}?${new URLSearchParams({ site: siteId })}`;
  const sitesHref = (prefill && !historical && batchStartHref(prefill)) || (selection ? `${root}?${new URLSearchParams(selection)}` : root);
  const batches = view?.batches ?? [];
  const groups = [
    { key: 'active', title: 'Trwające partie', batches: batches.filter(batch => batch.status === 'active'), empty: 'Żadna partia nie jest teraz w toku.' },
    { key: 'cold', title: 'W retarderze', batches: batches.filter(batch => batch.status === 'retarded'), empty: 'Żadna partia nie jest w retarderze.' },
    { key: 'waiting', title: 'Do rozpoczęcia lub wznowienia', batches: batches.filter(batch => batch.status === 'unstarted' || batch.status === 'idle'), empty: 'Brak partii do rozpoczęcia lub wznowienia.' },
    { key: 'history', title: historical ? 'Zamknięte tego dnia' : 'Zamknięte dzisiaj', batches: batches.filter(batch => batch.closedAt), empty: 'Brak zakończonych lub odrzuconych partii.' },
  ];

  return <PageLayout title="Produkcja" className={styles.workspace}>
    <nav className={styles.links} aria-label="Nawigacja rejestru">
      <Link href={sitesHref} prefetch={false}>Wszystkie dostępne zakłady</Link>
    </nav>
    <header className={styles.heading}>
      <p className={styles.badge}>Dane syntetyczne</p>
      <p>Zakład: <strong>{view ? `${view.site.label} (${siteId})` : siteId}</strong></p>
      {historical && <p>Stan na koniec wybranego dnia · Tylko odczyt</p>}
    </header>
    {(historical || !prefill) && <section className={styles.panel} aria-label="Kalendarz produkcji">
      <form className={`${styles.form} ${styles.calendarForm}`} action={root} method="get" key={date}>
        <input type="hidden" name="site" value={siteId} />
        <label>Data tablicy<input type="date" name="date" defaultValue={date} max={today} required /></label>
        <Button type="submit">Pokaż dzień</Button>
        {historical && <Link href={currentHref} prefetch={false}>Wróć do dzisiaj</Link>}
      </form>
      <p>Dni według czasu w strefie Europe/Warsaw.</p>
    </section>}
    {!view ? <p className={styles.panel} role="alert">{props.message}</p> : <>
      {!historical && <div className={`${styles.panel} ${styles.listActions}`}>
        {prefill ? <RefreshProductionBoard /> : <a href={currentHref}>Odśwież potwierdzoną historię</a>}
        {view.canWrite && (prefill
          ? <GuidedStart siteId={siteId} payload={prefill} className={styles.guidedPrimary} />
          : <Link className={styles.newBatchLink} href="/recipes" prefetch={false}>Wybierz recepturę na nową partię <span aria-hidden="true">→</span></Link>)}
      </div>}
      <div className={styles.batchOverview}>
        {groups.map(group => <section className={styles.lane} data-lane={group.key} key={group.key} aria-labelledby={`batches-${group.key}`}>
          <h3 className={styles.laneHeading} id={`batches-${group.key}`}>{group.title} <span className={styles.count}>{group.batches.length}</span></h3>
          {group.batches.length ? <ul className={styles.tickets}>{group.batches.map(batch => {
            const linkLabel = historical ? 'Otwórz bieżącą kartę' : batch.closedAt ? 'Zobacz partię' : 'Wróć do partii';
            return <li className={styles.ticket} key={batch.batchId}>
              <h4>{batch.label}</h4>
              <p>{batch.current?.name ?? labels[batch.status]}{batch.closedAt && <> · <time dateTime={batch.closedAt}>{clock.format(new Date(batch.closedAt))}</time></>}</p>
              <p className={styles.ticketMetrics}><strong>{pieces.format(batch.plannedPieces)} szt.</strong> w planie
                {batch.current && <> · <ElapsedTime key={view.asOf} startedAt={batch.current.startedAt} asOf={Date.parse(view.asOf)}
                  minimum={Date.parse(batch.current.segmentStartedAt)} frozen={historical} /></>}</p>
              <Link className={styles.tileLink} href={`${root}/${encodeURIComponent(siteId)}/${encodeURIComponent(batch.batchId)}`}
                prefetch={false} aria-label={`${linkLabel}: ${batch.label} (${batch.batchId})`}>
                {linkLabel} <span aria-hidden="true">→</span>
              </Link>
            </li>;
          })}</ul> : <p className={styles.emptyLane}>{historical && group.key === 'active' ? 'Żadna partia nie była w toku na koniec dnia.' : group.empty}</p>}
        </section>)}
      </div>
    </>}
  </PageLayout>;
}
