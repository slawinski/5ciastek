'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { authorizeDemandProcessingAction } from '../processing.actions';
import { FEATURE_KEYS, HOURLY_ZONES, HourlySourceError, MAX_HOURLY_BYTES, parseHourlySource } from '../schema';
import { buildHourlySeries, HourlySelectionError, type HourlySelection, type HourlySeries } from '../series';
import styles from './DemandHistoryWorkspace.module.css';

const initialSelection: HourlySelection = { sku: '', startDate: '', endDate: '', zone: 'Europe/Warsaw' };
type Run = { phase: 'idle' | 'authorizing' | 'reading' }
  | { phase: 'error'; message: string; denied?: boolean }
  | { phase: 'done'; series: HourlySeries };

const qualification = {
  censored: 'Ocenzurowana', uncensored: 'Nieocenzurowana', unqualified: 'Brak danych do kwalifikacji',
};
const metrics = [
  { key: 'soldPieces', label: 'Zaobserwowana sprzedaż brutto', unit: 'szt.' },
  { key: 'stockoutMinutes', label: 'Potwierdzona niedostępność', unit: 'min' },
  { key: 'wastePieces', label: 'Zaobserwowane odpady', unit: 'szt.' },
] as const;
const featureLabels: Record<typeof FEATURE_KEYS[number], string> = {
  weekday: 'Dzień tygodnia', season: 'Sezon', holiday: 'Święto', weather: 'Pogoda',
  promotion: 'Promocja', localEvent: 'Wydarzenie lokalne',
};
const quantity = (value: number | null, unit: string) => value === null ? 'Brak obserwacji' : `${value} ${unit}`;

function HourlyAudit({ series }: { series: HourlySeries }) {
  const { selection, source } = series;
  return <>
    <section className={styles.panel} aria-labelledby="demand-scope">
      <h2 id="demand-scope">Sprawdzony zakres</h2>
      <dl className={styles.facts}>
        <div><dt>SKU</dt><dd>{selection.sku}</dd></div>
        <div><dt>Okres (włącznie)</dt><dd>{selection.startDate} – {selection.endDate}</dd></div>
        <div><dt>Strefa czasu</dt><dd>{selection.zone}</dd></div>
        <div><dt>Źródło</dt><dd>{source.sourceId}</dd></div>
        <div><dt>Wersja źródła</dt><dd>{source.sourceVersion}</dd></div>
        <div><dt>Lokalizacja</dt><dd>{source.locationId}</dd></div>
        <div><dt>Format</dt><dd>{source.schemaVersion}</dd></div>
      </dl>
    </section>
    {series.kind === 'empty' ? <p role="status">Brak danych dla wybranego SKU i okresu</p> : <section className={styles.panel} aria-labelledby="demand-totals">
      <h2 id="demand-totals">Sumy z obserwacji</h2>
      <p role="status">Szereg gotowy: {series.buckets.length} godz. w wybranym okresie.</p>
      <dl className={styles.facts}>{metrics.map(({ key, label, unit }) => {
        const { total, observed, expected } = series.totals[key];
        return <div key={key}><dt>{label}</dt><dd>{quantity(total, unit)} · {observed}/{expected} godz. z obserwacją</dd></div>;
      })}</dl>
      <p>Sumy obejmują tylko znane wartości. Zero jest obserwacją; brak obserwacji nie jest zerem. Dodatnia niedostępność oznacza godzinę ocenzurowaną.</p>
      <div className={styles.tableScroll} role="region" tabIndex={0} aria-label="Szereg godzinowy — tabela przewijana">
        <table>
          <caption>Obserwacje godzinowe w kolejności czasu, z lokalnym przesunięciem względem UTC</caption>
          <thead><tr><th scope="col">Godzina lokalna</th><th scope="col">Sprzedaż brutto</th><th scope="col">Niedostępność</th><th scope="col">Odpady</th><th scope="col">Kwalifikacja</th><th scope="col">Dowody</th></tr></thead>
          <tbody>{series.buckets.map(bucket => <tr key={bucket.instantMs}>
            <th scope="row"><time dateTime={bucket.hourStart}>{bucket.hourStart}</time></th>
            {metrics.map(({ key, unit }) => <td key={key}>{quantity(bucket[key], unit)}</td>)}
            <td>{qualification[bucket.qualification]}</td>
            <td>{bucket.recordId === null ? 'Brak rekordu i cech' : <details>
              <summary>Szczegóły dowodów</summary>
              <p>Źródło: <span>{source.sourceId}</span><br />Wersja: <span>{source.sourceVersion}</span><br />Rekord: <span>{bucket.recordId}</span></p>
              <p>Cechy: wartości źródłowe, pochodzenie i pierwszy znany moment dostępności</p>
              <ul>{FEATURE_KEYS.map(key => {
                const feature = bucket.features[key];
                return <li key={key}>{featureLabels[key]}: {feature?.rawValue == null ? 'Brak cechy' : <code>{JSON.stringify(feature.rawValue)}</code>}
                  {feature && <> · Źródło: <span>{feature.sourceRef}</span>
                    {feature.firstKnownAt !== null ? <> · Pierwsza dostępność: <time dateTime={feature.firstKnownAt}>{feature.firstKnownAt}</time></>
                      : feature.rawValue !== null && <> · <span>Nieznany moment dostępności</span></>}
                  </>}
                </li>;
              })}</ul>
            </details>}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>}
  </>;
}

/** Local-file audit. Only the authorization verdict crosses the server boundary. */
export default function DemandHistoryWorkspace() {
  const [selection, setSelection] = useState(initialSelection);
  const [file, setFile] = useState<File>();
  const [run, setRun] = useState<Run>({ phase: 'idle' });
  const generation = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const pending = run.phase === 'authorizing' || run.phase === 'reading';

  useEffect(() => () => { generation.current++; }, []);
  useEffect(() => { if (run.phase === 'error') errorRef.current?.focus(); }, [run]);

  function invalidate() {
    generation.current++;
    setRun({ phase: 'idle' });
  }

  function change(field: keyof HourlySelection, value: string) {
    invalidate();
    setSelection(previous => ({ ...previous, [field]: value }));
  }

  function clear() {
    invalidate();
    setSelection(initialSelection);
    setFile(undefined);
    if (fileInput.current) fileInput.current.value = '';
    fileInput.current?.focus();
  }

  async function prepare() {
    if (pending) return;
    if (!file) { setRun({ phase: 'error', message: 'Wybierz plik JSON przed przygotowaniem szeregu.' }); return; }
    const attempt = ++generation.current;
    const current = () => generation.current === attempt;
    const fail = (message: string, denied = false) => {
      if (current()) setRun({ phase: 'error', message, denied });
    };
    setRun({ phase: 'authorizing' });
    try {
      const access = await authorizeDemandProcessingAction();
      if (!current()) return;
      if (!access.ok) { fail(access.message, access.category === 'denied'); return; }
    } catch {
      fail('Nie udało się sprawdzić uprawnień. Sprawdź połączenie i spróbuj ponownie.');
      return;
    }

    if (file.size > MAX_HOURLY_BYTES) { fail('Nieprawidłowe źródło: plik przekracza 1 MiB.'); return; }
    setRun({ phase: 'reading' });
    let bytes: ArrayBuffer;
    try { bytes = await file.arrayBuffer(); }
    catch { fail('Nie odczytano pliku. Wybierz plik ponownie.'); return; }
    if (!current()) return;

    try { setRun({ phase: 'done', series: buildHourlySeries(parseHourlySource(bytes), selection) }); }
    catch (error) {
      if (error instanceof HourlySelectionError) fail(`Nieprawidłowy wybór: ${error.message}`);
      else if (error instanceof HourlySourceError) fail(`Nieprawidłowe źródło: ${error.message}`);
      else fail('Nie udało się przygotować szeregu. Spróbuj ponownie.');
    }
  }

  return <div className={styles.workspace}>
    <nav aria-label="Historia sprzedaży i rekomendacje"><Link href="/demand-history?historia=1" prefetch={false}>Rekomendacje dzienne i historia wersji</Link></nav>
    <p className={styles.notice}><strong>Odczyt lokalny.</strong> Plik i wynik pozostają w pamięci przeglądarki. Sprzedaż nie jest miarą popytu, także w godzinach bez potwierdzonej niedostępności. Utracona sprzedaż pozostaje nieznana.</p>
    <section className={styles.panel} aria-labelledby="demand-filters">
      <h2 id="demand-filters">Plik i zakres</h2>
      <p id="demand-file-help">Wybierz jeden plik godzinowy dem-hourly/v1 (JSON w UTF-8, do 1 MiB). Wpisz SKU z zachowaniem wielkości liter, wybierz okres do 31 dni i strefę zgodną z plikiem.</p>
      <InputField id="demand-file" name="demand-file" label="Plik JSON" type="file" accept=".json,application/json" aria-describedby="demand-file-help" ref={fileInput} onChange={event => {
        invalidate(); setFile(event.target.files?.[0]);
      }} />
      <div className={styles.filters}>
        <InputField id="demand-sku" name="demand-sku" label="Dokładne SKU" value={selection.sku} autoComplete="off" onChange={event => change('sku', event.target.value)} />
        <div className={styles.zone}><label htmlFor="demand-zone">Strefa czasu</label>
          <select id="demand-zone" value={selection.zone} onChange={event => change('zone', event.target.value)}>
            {HOURLY_ZONES.map(zone => <option key={zone}>{zone}</option>)}
          </select>
        </div>
        <InputField id="demand-start" name="demand-start" label="Data od" type="date" min="2000-01-01" max="2099-12-31" value={selection.startDate} onChange={event => change('startDate', event.target.value)} />
        <InputField id="demand-end" name="demand-end" label="Data do (włącznie)" type="date" min="2000-01-01" max="2099-12-31" value={selection.endDate} onChange={event => change('endDate', event.target.value)} />
      </div>
      <div className={styles.actions}>
        <Button type="button" disabled={pending} onClick={() => void prepare()}>Przygotuj szereg</Button>
        <Button type="button" className={styles.secondary} onClick={clear}>Wyczyść</Button>
      </div>
      {pending && <p role="status">{run.phase === 'authorizing' ? 'Sprawdzanie uprawnień…' : 'Odczytywanie pliku lokalnego…'}</p>}
      {run.phase === 'error' && <>
        <p role="alert" tabIndex={-1} ref={errorRef} className={styles.notice}>{run.message}</p>
        {run.denied && <Link href="/recipes">Katalog i logowanie</Link>}
      </>}
    </section>
    {run.phase === 'done' && <HourlyAudit series={run.series} />}
  </div>;
}
