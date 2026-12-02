'use client';
// Operate: extend the existing black-border/yellow bakery workspace. The operator
// loads a local file, maps its SKU identities, then inspects row reasons and totals.
// Preview remains local; the separate confirmation explicitly transmits CSV.
import { useEffect, useRef, useState } from 'react';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { analyzeSales, formatPLN, type PublicationOption, type SalesPreview, type SkuMapping } from '../analyze';
import { MAX_BYTES, parseSalesCsv, type SaleRow } from '../csv';
import styles from './SalesCsvPreview.module.css';
import { admitSalesAction } from '../admission.actions';
import type { AdmissionCommand, AdmissionReceipt } from '../admission.schema';
import SalesAdmissionReceipt from './SalesAdmissionReceipt';

const statuses = { accepted: 'Dopuszczona do podglądu', duplicate: 'Powtórzona', conflict: 'Konflikt', error: 'Błąd uzgodnienia' };

/** Local preview, explicit server admission and separately labeled frozen receipt. */
export default function SalesCsvPreview({ publications }: { publications: PublicationOption[] }) {
  const [text, setText] = useState(''), [zone, setZone] = useState('');
  const [parsed, setParsed] = useState<SaleRow[] | null>(null), [mappings, setMappings] = useState<SkuMapping[]>([]);
  const [result, setResult] = useState<SalesPreview | null>(null), [error, setError] = useState(''), [reading, setReading] = useState(false);
  const generation = useRef(0), fileInput = useRef<HTMLInputElement>(null), errorRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false), [receipt, setReceipt] = useState<AdmissionReceipt | null>(null);
  const pending = useRef<AdmissionCommand | null>(null);
  useEffect(() => () => { generation.current++; }, []);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  function invalidate(value: string) {
    generation.current++; setReading(false); setText(value); setParsed(null); setMappings([]); setResult(null); setError('');
    pending.current = null;
  }
  function clear() { invalidate(''); setZone(''); if (fileInput.current) fileInput.current.value = ''; }
  async function load(file: File | undefined) {
    invalidate(''); if (!file) return;
    const current = generation.current;
    if (file.size > MAX_BYTES) { setError('Plik przekracza 1 MiB. Wybierz mniejszy plik.'); return; }
    setReading(true);
    try {
      const value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (current === generation.current) setText(value);
    } catch { if (current === generation.current) setError('Nie odczytano pliku UTF-8. Wybierz plik ponownie lub wklej CSV.'); }
    finally { if (current === generation.current) setReading(false); }
  }
  function calculate(nextMappings = mappings) {
    setResult(null); setError('');
    try { setParsed(parseSalesCsv(text)); }
    catch (failure) { setParsed(null); setError(failure instanceof Error ? failure.message : 'Nie odczytano CSV.'); return; }
    try { setResult(analyzeSales(text, zone, nextMappings, publications)); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Nie obliczono podglądu.'); }
  }
  async function confirm() {
    if (!result || saving) return;
    const command = pending.current ?? { requestKey: crypto.randomUUID(), text, zone, mappings: mappings.map(mapping => ({ ...mapping })) };
    pending.current = command;
    const current = generation.current;
    setSaving(true); setError('');
    try {
      const response = await admitSalesAction(command);
      if (current !== generation.current) return;
      if (response.ok) setReceipt(response.receipt);
      else setError(response.message);
    } catch { if (current === generation.current) setError('Nie potwierdzono odpowiedzi. Sprawdź historię lub ponów tę samą operację.'); }
    finally { if (current === generation.current) setSaving(false); }
  }
  const identities = [...new Map((parsed ?? []).filter(row => row.source && row.sourceSku).map(row => [JSON.stringify([row.source, row.sourceSku]), { source: row.source, sourceSku: row.sourceSku }])).values()];
  return <div className={styles.workspace}>
    <p className={styles.notice}><strong>Podgląd jest lokalny do potwierdzenia.</strong> Dopiero „Potwierdź przyjęcie” wysyła CSV, strefę i mapowania do serwera oraz zapisuje rozliczenie. Sam podgląd nie zapisuje transakcji.</p>
    <p>Kontrakt KoPieC CSVv1: wydania brutto w sztukach, ceny brutto PLN, rabat i kanał. Bez danych klientów. To nie jest raport zapasu, popytu, VAT ani kompletności tygodnia.</p>
    <fieldset className={styles.controls} disabled={saving}>
    {publications.length === 0 ? <p role="status">Brak opublikowanych receptur do mapowania. Najpierw opublikuj recepturę w katalogu.</p> : <>
      <section aria-labelledby="csv-input-title" className={styles.section}>
        <h2 id="csv-input-title">Sprawdź plik sprzedaży</h2>
        <InputField id="sales-csv-file" name="sales-csv-file" label="Plik CSV (UTF-8, do 1 MiB)" type="file" accept=".csv,text/csv" ref={fileInput} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void load(file); }} />
        <label htmlFor="sales-csv-text">Lub wklej CSV z nagłówkami</label>
        <textarea id="sales-csv-text" value={text} onChange={event => invalidate(event.target.value)} spellCheck={false} rows={7} />
        <InputField id="sales-plant-zone" name="sales-plant-zone" label="Strefa IANA zakładu (np. Europe/Warsaw)" value={zone} onChange={event => { pending.current = null; setZone(event.target.value); setResult(null); }} />
        <div className={styles.actions}><Button disabled={reading || !text || !zone} onClick={() => calculate()}>Sprawdź CSV</Button><Button onClick={clear}>Wyczyść podgląd</Button></div>
        {reading && <p role="status">Odczytywanie pliku lokalnego…</p>}
      </section>
      {error && <div ref={errorRef} role="alert" tabIndex={-1} className={styles.notice}>{error} Lokalny podgląd nie jest potwierdzeniem zapisu.</div>}
      {parsed && <section className={styles.section} aria-labelledby="mapping-title"><h2 id="mapping-title">Przypisz SKU do publikacji</h2><p>Źródło i SKU są identyfikatorami — nie dopasowujemy podobnych nazw. Wybierz konkretną wersję receptury.</p>
        {identities.map((identity, index) => <div className={styles.mapping} key={JSON.stringify(identity)}><label htmlFor={`sales-mapping-${index}`}>Źródło {identity.source} / SKU {identity.sourceSku}</label><select id={`sales-mapping-${index}`} value={mappings.find(row => row.source === identity.source && row.sourceSku === identity.sourceSku)?.publicationId ?? ''} onChange={event => {
          const next = mappings.filter(row => row.source !== identity.source || row.sourceSku !== identity.sourceSku);
          if (event.target.value) next.push({ ...identity, publicationId: Number(event.target.value) });
          pending.current = null; setMappings(next); calculate(next);
        }}><option value="">Brak mapowania</option>{publications.map(publication => <option value={publication.id} key={publication.id}>{publication.name} · {publication.versionKey}</option>)}</select></div>)}
      </section>}
      {result && <section className={styles.section} aria-labelledby="preview-title"><h2 id="preview-title">Wynik podglądu</h2>
        <p className={styles.notice}>Podgląd — nie zapisuje transakcji.</p>
        {receipt && <p role="status">Ostatni potwierdzony zapis: <a href={`/operational-balances/${receipt.id}`}>rozliczenie #{receipt.id}</a>. Dane lokalnego podglądu nie zmieniają zapisanej historii.</p>}
        <p role="status">Pozycje: {result.rows.length}. Dopuszczone: {result.rows.filter(row => row.status === 'accepted').length}; powtórzone: {result.rows.filter(row => row.status === 'duplicate').length}; konflikty: {result.rows.filter(row => row.status === 'conflict').length}; błędne: {result.rows.filter(row => row.status === 'error').length}.</p>
        {result.rows.length === 0 ? <p>Plik zawiera tylko nagłówki — brak pozycji sprzedaży.</p> : <>
          <p>Potwierdzenie wyśle ten CSV, strefę i mapowania do serwera oraz zapisze rozliczenie. Serwer sprawdzi plik ponownie, także względem wcześniejszych przyjęć. Błędy, konflikty i powtórzenia nie zwiększą nowych sum; może powstać rozliczenie częściowe lub z zerem nowych pozycji.</p>
          <Button onClick={() => void confirm()} disabled={saving || reading}>Potwierdź przyjęcie</Button>
          <p><strong>Sumy wyłącznie dopuszczonych unikalnych pozycji:</strong> {result.total.quantity} szt. wydań brutto; {formatPLN(result.total.cents)} brutto po rabacie. Sumy obejmują wszystkie grupy poniżej.</p>
          <ul>{result.groups.map(group => <li key={JSON.stringify([group.location, group.publicationId, group.channel])}>{group.location} · {publications.find(pub => pub.id === group.publicationId)?.name} ({publications.find(pub => pub.id === group.publicationId)?.versionKey}) · {group.channel === 'retail' ? 'sklep' : 'B2B'}: {group.quantity} szt. / {formatPLN(group.cents)}</li>)}</ul>
          <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="Pozycje CSV — tabela przewijana"><table><caption>Kwalifikacja pozycji źródłowych (numer rekordu, nie linia pliku)</caption><thead><tr><th>Rekord</th><th>Źródło / pozycja / SKU</th><th>Status i przyczyny</th><th>Kwota brutto po rabacie</th></tr></thead><tbody>{result.rows.map(row => <tr key={row.record}><td>{row.record}</td><td>{row.source.source} / {row.source.lineId} / {row.source.sourceSku}</td><td><strong>{statuses[row.status]}</strong><ul>{row.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></td><td>{row.cents === null ? 'Nie doliczono' : formatPLN(row.cents)}</td></tr>)}</tbody></table></div>
        </>}
      </section>}
    </>}
    </fieldset>
    {saving && <p role="status">Wysyłanie i atomowe przyjmowanie CSV… Nie potwierdzono jeszcze zapisu.</p>}
    {receipt && <div aria-label="Ostatni potwierdzony zapis"><SalesAdmissionReceipt receipt={receipt} /></div>}
  </div>;
}
