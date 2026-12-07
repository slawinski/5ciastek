import { dashboardTimeZone, type DashboardMetric, type Evidence, type MetricKey } from '../contracts';
import type { DashboardRead } from '../read-dashboard';
import styles from './OwnerDashboard.module.css';

const labels = {
  salesUnits: 'Sprzedaż — liczba sztuk', salesMoney: 'Sprzedaż — wartość',
  wasteUnits: 'Odpady — liczba sztuk', wasteMoney: 'Odpady — wartość', stockout: 'Niedostępność produktu',
  margin: 'Marża kontrybucyjna', work: 'Praca operacyjna', overtime: 'Nadgodziny',
  ovenObserved: 'Wykorzystanie pieca — wykonanie', ovenPlan: 'Wykorzystanie pieca — plan',
} satisfies Record<MetricKey, string>;
const observedKeys = ['salesUnits', 'salesMoney', 'wasteUnits', 'wasteMoney', 'stockout', 'margin', 'work', 'overtime', 'ovenObserved'] as const;
const time = new Intl.DateTimeFormat('pl-PL', { timeZone: dashboardTimeZone, dateStyle: 'short', timeStyle: 'short' });
const pln = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', currencyDisplay: 'code', useGrouping: true });
const number = new Intl.NumberFormat('pl-PL');

function valueText({ value, unit }: Extract<DashboardMetric, { status: 'available' }>) {
  switch (unit) {
    case 'PLN-minor': return pln.format(value / 100).replace(/[\u00a0\u202f]/g, ' ');
    case 'person-minute': return `${number.format(value / 60)} roboczogodzin`;
    case 'piece': return `${number.format(value)} szt.`;
    case 'minute': return `${number.format(value)} min`;
    case 'percent': return `${number.format(value)}%`;
  }
}

function Cutoff({ asOf }: { asOf: string }) {
  return <time dateTime={asOf}>{time.format(new Date(asOf))}</time>;
}

function DayForm({ day }: { day?: string }) {
  return <form className={styles.form} action="/owner-dashboard" method="get">
    <label htmlFor="owner-dashboard-date">Data raportu</label>
    <input key={day} id="owner-dashboard-date" name="date" type="date" defaultValue={day} required />
    <button type="submit">Pokaż dzień</button>
  </form>;
}

function Metric({ metric, name }: { metric: DashboardMetric; name: string }) {
  return <div className={styles.card}>
    <dt>{name}</dt>
    {metric.status === 'available' ? <dd>
      <strong className={styles.value}>{valueText(metric)}</strong>
      <a href={`#${metric.evidence.anchor}`}>Źródło: {name}</a>
    </dd> : <dd>
      <p>{metric.message}</p>
      {metric.status === 'unknown' && metric.context && <p>Koszty źródłowe obejmują okres do: <Cutoff asOf={metric.context.asOf} /></p>}
    </dd>}
  </div>;
}

function EvidenceCard({ evidence, name }: { evidence: Evidence; name: string }) {
  const { dimensions } = evidence;
  return <li className={styles.card}>
    <h4 id={evidence.anchor} tabIndex={-1}>{name}</h4>
    <p>{evidence.label} ({evidence.domain})</p>
    <p>Raport: {evidence.reportId} · Wersja: {evidence.revision}</p>
    <p>Lokalizacja: {dimensions.location}{dimensions.sku && ` · Produkt: ${dimensions.sku}`}
      {dimensions.channel && ` · Kanał: ${dimensions.channel}`}{dimensions.equipment && ` · Urządzenie: ${dimensions.equipment}`}</p>
    <p>Dzień: <time dateTime={evidence.day}>{evidence.day}</time> · {evidence.timeZone}</p>
    <p>{evidence.kind === 'planned' ? 'Plan' : 'Obserwacja w przykładzie'} · {evidence.coverage === 'partial' ? 'Częściowe pokrycie' : 'Pełne pokrycie'}</p>
    <p>Stan źródła na: <Cutoff asOf={evidence.asOf} /></p>
    <p>Podstawa: {evidence.basis}</p>
    <p>Ograniczenia: {evidence.limitations}</p>
  </li>;
}

/** Renders a request-local read result; the native form changes only the report date. */
export default function OwnerDashboard({ result }: { result: DashboardRead }) {
  const view = result.ok ? result.view : null;
  return <div className={styles.workspace}>
    <div className={styles.notice}>
      <strong>Dane syntetyczne</strong>
      <p>To przykład demonstracyjny, nie rzeczywiste wyniki piekarni.</p>
    </div>
    {!result.ok && <div className={styles.card}>
      {result.category === 'denied' && <><p role="alert">Brak dostępu do panelu demonstracyjnego.</p><a href="/recipes">Katalog i logowanie</a></>}
      {result.category === 'auth' && <><p role="alert">Nie można teraz sprawdzić uprawnień.</p><a href="/owner-dashboard">Ponów odczyt</a></>}
      {result.category === 'invalid-date' && <><p role="alert">Wybierz jedną poprawną datę.</p><DayForm /></>}
    </div>}
    {view && <>
      <div className={styles.card}>
        <p><strong>{view.location}</strong> · <time dateTime={view.day}>{view.day}</time> · {view.timeZone}</p>
        <DayForm day={view.day} />
      </div>
      {view.empty ? <p role="status">Brak raportów dla wybranej daty.</p> : <>
        <section aria-labelledby="owner-observed">
          <h3 id="owner-observed">Wykonanie w przykładzie</h3>
          <dl className={styles.cards}>{observedKeys.map(key => <Metric key={key} name={labels[key]} metric={view.metrics[key]} />)}</dl>
        </section>
        <section aria-labelledby="owner-plan">
          <h3 id="owner-plan">Plan</h3>
          <dl className={styles.cards}><Metric name={labels.ovenPlan} metric={view.metrics.ovenPlan} /></dl>
        </section>
        {Object.values(view.metrics).some(metric => metric.status === 'available') && <section aria-labelledby="owner-evidence">
          <h3 id="owner-evidence">Dowody i podstawy źródłowe</h3>
          <ul className={styles.cards}>
            {([...observedKeys, 'ovenPlan'] as const).map(key => {
              const metric = view.metrics[key];
              return metric.status === 'available' && <EvidenceCard key={key} evidence={metric.evidence} name={labels[key]} />;
            })}
          </ul>
        </section>}
      </>}
    </>}
  </div>;
}
