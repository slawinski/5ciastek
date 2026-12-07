'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { buildDemandBaseline, getDemandDayBounds, validateBatchProposal, type BaselineSelection, type BatchInput, type BatchProposal, type DemandBaseline } from '../baseline';
import { buildDemandOutcome, type DemandOutcome, type EcoInput, type OutcomeEconomics, type OutcomeScope } from '../outcomes';
import { authorizeDemandProcessingAction } from '../processing.actions';
import { correctDemandRecommendationAction, saveDemandBaselineAction } from '../recommendation.actions';
import type { DemandRecommendationDetail, DemandRecommendationList, DemandRevisionSummary } from '../recommendation.service';
import { FEATURE_KEYS, HOURLY_ZONES, MAX_HOURLY_BYTES, parseHourlySource, type HourlySource } from '../schema';
import styles from './DemandHistoryWorkspace.module.css';

const root = '/demand-history';
const historyHref = `${root}?historia=1`;
const pinnedHref = (key: string, correction?: number) => `${root}?rekomendacja=${key}${correction === undefined ? '' : `&korekta=${correction}`}`;
const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
const selectedFile = (form: HTMLFormElement) => (form.elements.namedItem('source') as HTMLInputElement).files?.[0] ?? null;
const message = (error: unknown) => error instanceof Error ? error.message : 'Nie udało się przygotować wyniku.';

function Time({ value }: { value: string }) {
  return <time dateTime={value}>{value.replace('T', ' ').replace(/Z$/, ' UTC')}</time>;
}

function Alert({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { ref.current?.focus(); }, [children]);
  return <p role="alert" tabIndex={-1} ref={ref} className={styles.notice}>{children}</p>;
}

function useLocalSource<T>() {
  const generation = useRef(0);
  const [state, setState] = useState<{ phase: 'idle' | 'pending' } | { phase: 'error'; error: string } | { phase: 'done'; result: T }>({ phase: 'idle' });
  useEffect(() => () => { generation.current++; }, []);
  function clear() { generation.current++; setState({ phase: 'idle' }); }
  async function load(file: File | null, project: (source: HourlySource, readAt: number, file: File) => T) {
    const attempt = ++generation.current;
    if (!file?.size || file.size > MAX_HOURLY_BYTES) {
      setState({ phase: 'error', error: 'Wybierz niepusty plik JSON o rozmiarze do 1 MiB.' }); return;
    }
    setState({ phase: 'pending' });
    try {
      const access = await authorizeDemandProcessingAction();
      if (attempt !== generation.current) return;
      if (!access.ok) { setState({ phase: 'error', error: access.message }); return; }
    } catch {
      if (attempt === generation.current) setState({ phase: 'error', error: 'Nie udało się sprawdzić uprawnień. Spróbuj ponownie.' });
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      if (attempt === generation.current) setState({ phase: 'done', result: project(parseHourlySource(bytes), Date.now(), file) });
    } catch (error) {
      if (attempt === generation.current) setState({ phase: 'error', error: `Nie odczytano danych. ${message(error)}` });
    }
  }
  return { state, clear, load };
}

function useAppend() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<DemandRevisionSummary>();
  const retry = useRef<{ signature: string; key: string } | null>(null);
  function reset() { retry.current = null; setError(''); setReceipt(undefined); }
  async function append(signature: string, send: (key: string) => Promise<
    { ok: true; result: DemandRevisionSummary } | { ok: false; message: string }
  >) {
    if (pending || receipt) return;
    if (retry.current?.signature !== signature) retry.current = { signature, key: crypto.randomUUID() };
    setError(''); setPending(true);
    try {
      const result = await send(retry.current.key);
      if (result.ok) setReceipt(result.result);
      else setError(result.message);
    } catch { setError('Nie potwierdzono zapisu. Sprawdź historię lub ponów tę samą operację bez zmiany danych.'); }
    finally { setPending(false); }
  }
  return { pending, error, receipt, append, reset };
}

const reasonLabels = {
  'different-weekday': 'inny dzień tygodnia', 'different-day-length': 'inna długość dnia', 'day-not-closed': 'dzień jeszcze niezamknięty',
  'incomplete-hours': 'brak pełnych obserwacji godzinowych', stockout: 'potwierdzona niedostępność',
  'not-selected': 'nie wybrano', 'material-mismatch': 'istotna różnica warunków', 'material-unknown': 'brak dowodu dla istotnych warunków',
};
const featureLabels = { weekday: 'dzień tygodnia', season: 'sezon', holiday: 'święto', weather: 'pogoda', promotion: 'promocja', localEvent: 'wydarzenie lokalne' };

function BatchSummary({ proposal }: { proposal: BatchProposal }) {
  if (proposal.kind !== 'unconfirmed') return <p>{proposal.kind === 'zero-quantity' ? 'Zero sztuk — bez partii.' : 'Nie podano propozycji partii i godzin.'}</p>;
  return <div><p><strong>Niepotwierdzona propozycja partii i godzin.</strong> Nie potwierdza dostępności zasobów.</p>
    <ul>{proposal.batches.map((batch, index) => <li key={index}>{batch.pieces} szt. · {batch.timeType === 'ready' ? 'gotowość' : 'wypiek'}: <Time value={batch.localTime} /></li>)}</ul>
  </div>;
}

function BaselineSummary({ baseline }: { baseline: DemandBaseline }) {
  const { scope, source } = baseline;
  return <>
    <dl className={styles.facts}>
      <div><dt>Zakres</dt><dd>{scope.targetDate} · {scope.sku} · {scope.locationId} · {scope.zone}</dd></div>
      <div><dt>Źródło historii</dt><dd>{source.sourceId} · wersja {source.sourceVersion}</dd></div>
      <div><dt>Metoda</dt><dd>Mediana sprzedaży porównywalnych dni ({baseline.method})</dd></div>
      <div><dt>Ostatni uwzględniony dzień</dt><dd>{baseline.dataThroughDate ?? 'Brak'}</dd></div>
      <div><dt>Moment obliczenia</dt><dd><Time value={new Date(baseline.cutoffMs).toISOString()} /></dd></div>
    </dl>
    {baseline.kind === 'no-basis' ? <p role="status">Brak podstaw do rekomendacji: {baseline.includedCount}/{baseline.minimumDates} wymaganych dni.</p> : <>
      <p role="status"><strong>Propozycja: {baseline.quantity} szt.</strong> Mediana: {baseline.exactMedian.toLocaleString('pl-PL')} szt. (zaokrąglenie rekomendacji w górę do pełnej sztuki).</p>
      <p>Zaobserwowany zakres: {baseline.spread.min}–{baseline.spread.max} szt. ({baseline.spread.sampleCount} dni). Nie jest to przedział prognozy ani gwarancja.</p>
      <BatchSummary proposal={baseline.batchProposal} />
    </>}
    <details className={styles.expander} open={baseline.kind === 'no-basis' || undefined}>
      <summary>Daty i podstawa porównania</summary>
      <ul>{baseline.days.map(day => <li key={day.date}>
        <strong>{day.date}</strong> · {day.kind === 'included' ? `Uwzględniono: ${day.soldPieces} szt.` : `Wykluczono: ${day.reasons.map(reason => reasonLabels[reason]).join(', ')}`}
        {' · '}{day.uncensoredHours}/{day.expectedHours} godz. bez luk w sprzedaży i niedostępności
        {day.basis && <> · {day.basis.basis} (dowód: {day.basis.sourceRef})</>}
        <br />Cechy: {FEATURE_KEYS.map(key => {
          const value = day.features[key];
          return `${featureLabels[key]}: ${{ unassessed: 'nie oceniono', unavailable: 'brak dowodu', matched: 'zgodna', mismatch: 'różna' }[value.status]}`;
        }).join('; ')}
      </li>)}</ul>
    </details>
    <p>Sprzedaż nie jest popytem. Potrzeba pełnych dni bez niedostępności i jawnej deklaracji porównywalności. Odczyt pliku nie dowodzi, kiedy producent znał dane o sprzedaży.</p>
  </>;
}

function BatchFields({ prefix, onChange }: { prefix: string; onChange?: () => void }) {
  const [count, setCount] = useState(0);
  return <fieldset className={styles.group}>
    <legend>Propozycja partii (opcjonalna)</legend>
    <p>Czas lokalny i przesunięcie względem UTC, np. 06:00 i +01:00. Suma partii musi równać się proponowanej ilości.</p>
    {Array.from({ length: count }, (_, index) => <fieldset key={index} className={styles.group}>
      <legend>Partia {index + 1}</legend>
      <div className={styles.filters}>
        <InputField id={`${prefix}-pieces-${index}`} name="batchPieces" label="Sztuki w partii" type="number" min="1" step="1" required />
        <div className={styles.zone}><label htmlFor={`${prefix}-type-${index}`}>Rodzaj godziny</label>
          <select id={`${prefix}-type-${index}`} name="batchType"><option value="ready">Gotowość</option><option value="bake">Wypiek</option></select></div>
        <InputField id={`${prefix}-time-${index}`} name="batchTime" label="Godzina lokalna" type="time" required />
        <InputField id={`${prefix}-offset-${index}`} name="batchOffset" label="Przesunięcie UTC" placeholder="+01:00" pattern="[+\-][0-9]{2}:[0-9]{2}" required />
      </div>
    </fieldset>)}
    <div className={styles.actions}>
      <Button type="button" disabled={count >= 256} onClick={() => { onChange?.(); setCount(count + 1); }}>Dodaj partię</Button>
      {count > 0 && <Button type="button" className={styles.secondary} onClick={() => { onChange?.(); setCount(count - 1); }}>Usuń ostatnią partię</Button>}
    </div>
  </fieldset>;
}

function batches(form: FormData, date: string): BatchInput[] | undefined {
  const times = form.getAll('batchTime'), types = form.getAll('batchType'), offsets = form.getAll('batchOffset');
  const result = form.getAll('batchPieces').map((pieces, index): BatchInput => ({
    pieces: Number(pieces), timeType: types[index] === 'bake' ? 'bake' : 'ready', localTime: `${date}T${times[index]}:00${offsets[index]}`,
  }));
  return result.length ? result : undefined;
}

function Preview({ parent }: { parent?: DemandRecommendationDetail['original'] }) {
  type Draft = { selection: BaselineSelection; baseline: DemandBaseline };
  const local = useLocalSource<{ draft: Draft; source: HourlySource; file: File }>();
  const [preview, setPreview] = useState<Draft>();
  const [error, setError] = useState('');
  const write = useAppend();
  const priorScope = parent?.body.baseline.scope;
  const state = local.state;
  const prepared = state.phase === 'done' ? state.result : undefined;
  const candidates = prepared?.draft.baseline.days.filter(day => day.kind === 'excluded' && day.reasons.length === 1 && day.reasons[0] === 'not-selected') ?? [];
  function clearPreview() { setPreview(undefined); setError(''); write.reset(); }
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearPreview();
    const form = new FormData(event.currentTarget);
    void local.load(selectedFile(event.currentTarget), (source, cutoff, file) => {
      const selection = {
        locationId: priorScope?.locationId ?? source.locationId, zone: priorScope?.zone ?? source.zone,
        sku: priorScope?.sku ?? String(form.get('sku') ?? ''), targetDate: priorScope?.targetDate ?? text(form, 'targetDate'),
        startDate: text(form, 'startDate'), endDate: text(form, 'endDate'), comparableDates: [],
      };
      if (parent && source.sourceId === parent.body.baseline.source.sourceId && source.sourceVersion === parent.body.baseline.source.sourceVersion) {
        throw new Error('Przeliczenie wymaga nowej wersji źródła.');
      }
      return { file, source, draft: { selection, baseline: buildDemandBaseline(source, selection, cutoff) } };
    });
  }
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prepared) return;
    setError('');
    const form = new FormData(event.currentTarget);
    const selection: BaselineSelection = { ...prepared.draft.selection,
      comparableDates: candidates.flatMap(({ date }) => {
        const verdict = form.get(`verdict-${date}`);
        return verdict === 'comparable' || verdict === 'material-mismatch' || verdict === 'material-unknown'
          ? [{ date, verdict, basis: text(form, `basis-${date}`), sourceRef: text(form, `evidence-${date}`) }] : [];
      }), batches: batches(form, prepared.draft.selection.targetDate),
    };
    try { setPreview({ selection, baseline: buildDemandBaseline(prepared.source, selection, Date.now()) }); }
    catch (error) { setPreview(undefined); setError(message(error)); }
  }
  function save() {
    if (!prepared || preview?.baseline.kind !== 'qualified') return;
    void write.append(JSON.stringify(preview.selection), requestKey => {
      const form = new FormData();
      form.set('source', prepared.file);
      form.set('command', JSON.stringify({ requestKey, selection: preview.selection, recalculatedFromId: parent?.id }));
      return saveDemandBaselineAction(form);
    });
  }
  return <section className={styles.panel} aria-labelledby="baseline-preview">
    <h2 id="baseline-preview">{parent ? 'Przeliczenie jako nowa rekomendacja' : 'Podgląd dziennej rekomendacji'}</h2>
    <p>Wybierz plik dem-hourly/v1 (do 1 MiB) i okres do 31 dni przed dniem docelowym. Lokalizacja i strefa pochodzą z pliku. Podgląd nie wysyła pliku.</p>
    {priorScope && <p>Zakres pozostaje bez zmian: {priorScope.targetDate} · {priorScope.sku} · {priorScope.locationId} · {priorScope.zone}.</p>}
    <form onSubmit={prepare} onChange={() => { local.clear(); clearPreview(); }}>
      <fieldset className={styles.group} disabled={write.pending || !!write.receipt}>
        <legend>Plik i zakres rekomendacji</legend>
        <InputField id="baseline-source" name="source" label="Plik historii do rekomendacji" type="file" accept=".json,application/json" />
        <div className={styles.filters}>
          {!parent && <>
            <InputField id="baseline-sku" name="sku" label="SKU rekomendacji" required maxLength={128} />
            <InputField id="baseline-target" name="targetDate" label="Dzień docelowy" type="date" required />
          </>}
          <InputField id="baseline-start" name="startDate" label="Historia od" type="date" defaultValue={priorScope?.startDate} required />
          <InputField id="baseline-end" name="endDate" label="Historia do" type="date" defaultValue={priorScope?.endDate} required />
        </div>
        <div className={styles.actions}><Button type="submit" disabled={state.phase === 'pending'}>Sprawdź dni historii</Button></div>
      </fieldset>
    </form>
    {state.phase === 'pending' && <p role="status">Sprawdzanie uprawnień i odczyt historii…</p>}
    {state.phase === 'error' && <Alert>{state.error}</Alert>}
    {prepared && <>
      {candidates.length > 0 &&
        <form onSubmit={calculate} onChange={clearPreview}>
          <fieldset className={styles.group} disabled={write.pending || !!write.receipt}>
            <legend>Wybór porównywalnych dni</legend>
            <p>Oceń warunki, promocje, wydarzenia i sezon w odniesieniu do dnia docelowego. Do mediany wejdą tylko dni oznaczone jako porównywalne. Do każdej oceny podaj podstawę i odniesienie do dowodu.</p>
            {candidates.map(({ date }) => <fieldset key={date} className={styles.group}>
              <legend>{date}</legend>
              <div className={styles.filters}>
                <div className={styles.zone}><label htmlFor={`baseline-verdict-${date}`}>Ocena {date}</label>
                  <select id={`baseline-verdict-${date}`} name={`verdict-${date}`}>
                    <option value="">Nie wybrano</option><option value="comparable">Porównywalny</option>
                    <option value="material-mismatch">Istotna różnica warunków</option><option value="material-unknown">Nieznane istotne warunki</option>
                  </select>
                </div>
                <InputField id={`baseline-basis-${date}`} name={`basis-${date}`} label={`Podstawa porównania ${date}`} maxLength={256} />
                <InputField id={`baseline-evidence-${date}`} name={`evidence-${date}`} label={`Dowód ${date}`} maxLength={256} />
              </div>
            </fieldset>)}
            <BatchFields prefix="baseline-batch" onChange={clearPreview} />
            <div className={styles.actions}><Button type="submit">Oblicz medianę</Button></div>
          </fieldset>
        </form>}
      {error && <Alert>{error}</Alert>}
      <BaselineSummary baseline={preview?.baseline ?? prepared.draft.baseline} />
      {preview?.baseline.kind === 'qualified' && <>
        <p id="baseline-save-help">Zapis wyśle plik historii, zakres i dowody porównania na serwer. Serwer przeliczy wynik i zapisze podstawę decyzji bez surowych wierszy pliku.</p>
        <div className={styles.actions}><Button type="button" disabled={write.pending || !!write.receipt} aria-describedby="baseline-save-help" onClick={save}>Zapisz rekomendację</Button></div>
      </>}
    </>}
    {write.pending && <p role="status">Zapisywanie rekomendacji…</p>}
    {write.error && <Alert>{write.error}</Alert>}
    {write.receipt && <p role="status">Rekomendacja zapisana. <Link href={pinnedHref(write.receipt.recommendationKey)} prefetch={false}>Otwórz zapisany oryginał</Link></p>}
  </section>;
}

function RevisionStamp({ revision }: { revision: DemandRevisionSummary }) {
  return <>Wersja {revision.revision} · autor #{revision.actorId} · <Time value={revision.createdAt} /></>;
}

function CorrectionForm({ detail }: { detail: DemandRecommendationDetail }) {
  const { original, head } = detail;
  const write = useAppend();
  const [validation, setValidation] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setValidation('');
    const form = new FormData(event.currentTarget);
    const quantity = Number(text(form, 'quantity'));
    const reason = text(form, 'reason');
    const scope = original.body.baseline.scope;
    const replacement = batches(form, scope.targetDate);
    if (!text(form, 'quantity') || !reason || reason.length > 500) { setValidation('Podaj ilość i uzasadnienie (do 500 znaków).'); return; }
    try { validateBatchProposal(scope, quantity, replacement); }
    catch (error) { setValidation(message(error)); return; }
    const command = { recommendationKey: original.recommendationKey, originalId: original.id, expectedHeadId: head.id, quantity, reason, batches: replacement };
    void write.append(JSON.stringify(command), requestKey => correctDemandRecommendationAction({ ...command, requestKey }));
  }
  return <section className={styles.panel} aria-labelledby="baseline-correction">
    <h2 id="baseline-correction">Nowa korekta</h2>
    <p>Korekta dopisze wersję po wersji {head.revision}; nie zmieni oryginału. Po rozpoczęciu dnia docelowego zostanie oznaczona jako retrospektywna.</p>
    <form onSubmit={submit} onChange={() => { setValidation(''); write.reset(); }}>
      <fieldset className={styles.group} disabled={write.pending || !!write.receipt}>
        <legend>Ilość i powód korekty</legend>
        <div className={styles.filters}>
          <InputField id="correction-quantity" name="quantity" label="Nowa ilość (szt.)" type="number" min="0" step="1" required />
          <InputField id="correction-reason" name="reason" label="Uzasadnienie korekty" maxLength={500} required />
        </div>
        <BatchFields prefix="correction-batch" onChange={() => { setValidation(''); write.reset(); }} />
        <div className={styles.actions}><Button type="submit">Dopisz korektę</Button></div>
      </fieldset>
    </form>
    {write.pending && <p role="status">Zapisywanie korekty…</p>}
    {(validation || write.error) && <Alert>{validation || write.error}</Alert>}
    {write.receipt && <p role="status">Korekta zapisana. <Link href={pinnedHref(original.recommendationKey, write.receipt.id)} prefetch={false}>Otwórz zapisaną korektę</Link></p>}
  </section>;
}

const ecoLabels = { waste: 'Wartość odpadów', contribution: 'Marża kontrybucyjna' } as const;
const ecoKeys = ['waste', 'contribution'] as const;

function EcoFields({ metric }: { metric: typeof ecoKeys[number] }) {
  const [enabled, setEnabled] = useState(false);
  return <fieldset className={styles.group}>
    <legend>{ecoLabels[metric]} (opcjonalnie)</legend>
    <label className={styles.check}><input name={`${metric}-enabled`} type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} /> Podaj wynik ECO: {ecoLabels[metric].toLowerCase()}</label>
    {enabled && <div className={styles.filters}>
      <InputField id={`${metric}-amountPln`} name={`${metric}-amountPln`} label="Kwota w PLN" inputMode="decimal" maxLength={16} />
      <InputField id={`${metric}-targetDate`} name={`${metric}-targetDate`} label="Dzień z wyniku ECO" type="date" />
      <InputField id={`${metric}-sku`} name={`${metric}-sku`} label="SKU z wyniku ECO" maxLength={128} />
      <InputField id={`${metric}-locationId`} name={`${metric}-locationId`} label="Lokalizacja z wyniku ECO" maxLength={128} />
      <div className={styles.zone}><label htmlFor={`${metric}-zone`}>Strefa z wyniku ECO</label><select id={`${metric}-zone`} name={`${metric}-zone`}>
        <option value="">Wybierz strefę</option>{HOURLY_ZONES.map(zone => <option key={zone}>{zone}</option>)}
      </select></div>
      <InputField id={`${metric}-sourceId`} name={`${metric}-sourceId`} label="Źródło ECO" maxLength={128} />
      <InputField id={`${metric}-sourceVersion`} name={`${metric}-sourceVersion`} label="Wersja ECO" maxLength={128} />
      <InputField id={`${metric}-basis`} name={`${metric}-basis`} label={metric === 'waste' ? 'Podstawa wyceny odpadów' : 'Podstawa przychodu netto i wskazane koszty zmienne'} maxLength={500} />
      <div className={styles.zone}><label htmlFor={`${metric}-kind`}>Rodzaj wyniku ECO</label><select id={`${metric}-kind`} name={`${metric}-kind`}>
        <option value="">Wybierz rodzaj</option><option value="reported">Raportowany</option><option value="scenario">Scenariusz / założenie</option>
      </select></div>
    </div>}
  </fieldset>;
}

function ecoInputs(form: FormData): OutcomeEconomics {
  const result: OutcomeEconomics = {};
  for (const metric of ecoKeys) if (form.get(`${metric}-enabled`) === 'on') {
    const field = (name: keyof EcoInput) => text(form, `${metric}-${name}`);
    // Validate the supplied strings and scope independently in the projection.
    result[metric] = {
      targetDate: field('targetDate'), sku: field('sku'), locationId: field('locationId'), zone: field('zone'),
      sourceId: field('sourceId'), sourceVersion: field('sourceVersion'), basis: field('basis'),
      amountPln: field('amountPln'), kind: field('kind'),
    };
  }
  return result;
}

function OutcomeSummary({ outcome, scope }: { outcome: Exclude<DemandOutcome, { kind: 'pending' }>; scope: OutcomeScope }) {
  const labels = [['soldPieces', 'Zaobserwowana sprzedaż brutto', 'szt.'], ['stockoutMinutes', 'Zaobserwowana niedostępność', 'min'], ['wastePieces', 'Zaobserwowane odpady', 'szt.']] as const;
  return <>
    <p role="status">{outcome.kind === 'empty' ? 'Brak pasujących wierszy dla dnia i SKU.' : outcome.kind === 'partial' ? 'Obserwacje częściowe.' : 'Obserwacje kompletne.'}</p>
    <p>{scope.targetDate} · {scope.sku} · {scope.locationId} · {scope.zone} · {outcome.source.sourceId}, wersja {outcome.source.sourceVersion} · odczyt <Time value={new Date(outcome.readAt).toISOString()} /></p>
    <dl className={styles.facts}>
      {labels.map(([key, label, unit]) => {
        const { total, observed, expected } = outcome.totals[key];
        return <div key={key}><dt>{label}</dt><dd>{total === null ? 'Brak obserwacji' : `${total} ${unit}`} · {observed}/{expected} godz. z obserwacją</dd></div>;
      })}
      {ecoKeys.map(key => {
        const eco = outcome.eco[key];
        const unavailable = { missing: 'Brak podstawy ECO', invalid: 'Niepełna lub niepoprawna podstawa ECO', mismatch: 'Zakres wyniku ECO nie odpowiada rekomendacji' };
        return <div key={key}><dt>{ecoLabels[key]}</dt><dd>{eco.status === 'supplied' ? <>
          {eco.amountPln.replace('.', ',')} PLN · {eco.kind === 'reported' ? 'Raportowany' : 'Scenariusz / założenie'} · {eco.sourceId}, wersja {eco.sourceVersion} · Podstawa: {eco.basis}
        </> : `${unavailable[eco.status]} — kwota nieznana`}</dd></div>;
      })}
    </dl>
    {outcome.kind !== 'empty' && outcome.censored && <p>Potwierdzona niedostępność ogranicza interpretację sprzedaży. Utracona sprzedaż pozostaje nieznana.</p>}
    <p>Sumy dotyczą tylko znanych wartości. To jeden wspólny odczyt, nie osobny wynik dla każdej proponowanej ilości ani pomiar błędu prognozy.</p>
  </>;
}

function Comparison({ detail }: { detail: DemandRecommendationDetail }) {
  const { original, selected } = detail;
  const { scope, source, quantity } = original.body.baseline;
  const local = useLocalSource<DemandOutcome>();
  const [pendingDay, setPendingDay] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pending = Date.now() < getDemandDayBounds(scope.targetDate, scope.zone).endMs;
    setPendingDay(pending);
    if (pending) { local.clear(); return; }
    const economics = ecoInputs(new FormData(event.currentTarget));
    void local.load(selectedFile(event.currentTarget), (snapshot, readAt) => buildDemandOutcome(snapshot, scope, source.sourceId, readAt, economics));
  }
  const state = local.state;
  return <section className={styles.panel} aria-labelledby="baseline-comparison">
    <h2 id="baseline-comparison">Porównanie z późniejszą obserwacją</h2>
    <dl className={styles.facts}>
      <div><dt>Oryginał</dt><dd>{quantity} szt.</dd></div>
      <div><dt>Wybrana korekta</dt><dd>{selected ? `${selected.body.quantity} szt. (wersja ${selected.revision})` : 'Nie wybrano korekty'}</dd></div>
    </dl>
    <p>Po zamknięciu dnia wybierz oddzielny plik dem-hourly/v1 tego samego producenta, lokalizacji i strefy. Odczyt dotyczy tylko zapisanego dnia i SKU. Plik i wynik porównania nie są wysyłane ani zapisywane.</p>
    <form onSubmit={submit} onChange={() => { local.clear(); setPendingDay(false); }}>
      <InputField id="outcome-file" name="source" label="Plik późniejszej obserwacji" type="file" accept=".json,application/json" />
      <p>Marża kontrybucyjna to przychód netto pomniejszony o wskazane koszty zmienne, w tym właściwe koszty odpadów. Nie oznacza zysku ani gotówki. Panel nie dolicza odpadów ponownie.</p>
      {ecoKeys.map(metric => <EcoFields key={metric} metric={metric} />)}
      <div className={styles.actions}><Button type="submit" disabled={state.phase === 'pending'}>Porównaj z obserwacją</Button></div>
    </form>
    {state.phase === 'pending' && <p role="status">Sprawdzanie uprawnień i odczyt obserwacji…</p>}
    {(pendingDay || (state.phase === 'done' && state.result.kind === 'pending')) && <p role="status">Obserwacja będzie dostępna po zakończeniu dnia docelowego w jego strefie.</p>}
    {state.phase === 'error' && <Alert>{state.error}</Alert>}
    {state.phase === 'done' && state.result.kind !== 'pending' && <OutcomeSummary scope={scope} outcome={state.result} />}
  </section>;
}

function Pagination({ page, totalPages, href }: { page: number; totalPages: number; href: string }) {
  if (totalPages <= 1 && page <= 1) return null;
  return <nav className={styles.actions} aria-label="Strony historii">
    {page > 1 && <Link href={`${href}&strona=${page - 1}`} prefetch={false}>Poprzednia strona</Link>}
    {page < totalPages && <Link href={`${href}&strona=${page + 1}`} prefetch={false}>Następna strona</Link>}
  </nav>;
}

function PinnedHistory({ detail }: { detail: DemandRecommendationDetail }) {
  const { original, selected, history, head } = detail;
  const key = original.recommendationKey;
  return <section className={styles.panel} aria-labelledby="baseline-pinned">
    <h2 id="baseline-pinned">Zapisany oryginał</h2>
    <p><RevisionStamp revision={original} /></p>
    <BaselineSummary baseline={original.body.baseline} />
    <details className={styles.expander}><summary>Identyfikacja zapisu</summary><p>Odcisk SHA-256: <code>{original.body.sourceDigest}</code></p>
      {original.body.recalculatedFromId !== null && <p>Przeliczono z oryginału #{original.body.recalculatedFromId}.</p>}
    </details>
    {selected && <>
      <h3>Wybrana korekta: {selected.body.quantity} szt.</h3>
      <p><RevisionStamp revision={selected} /> · {selected.body.retrospective ? 'Retrospektywna' : 'Przed rozpoczęciem dnia'}</p>
      <p>Uzasadnienie: {selected.body.reason}</p>
      <BatchSummary proposal={selected.body.batchProposal} />
    </>}
    <h3>Historia wersji</h3>
    <p>Aktualna wersja: {head.revision}. Wybór wcześniejszej wersji nie zmienia historii.</p>
    {history.docs.length === 0 && <p>Brak wersji na tej stronie.</p>}
    <ul>{history.docs.map(revision => <li key={revision.id}>
      <Link prefetch={false} aria-current={(selected?.id ?? original.id) === revision.id ? 'page' : undefined}
        href={pinnedHref(key, revision.revision === 1 ? undefined : revision.id)}><RevisionStamp revision={revision} /></Link>
    </li>)}</ul>
    <Pagination {...history} href={pinnedHref(key, selected?.id)} />
  </section>;
}

export default function DemandBaselinePanel({ list, detail, recalculate = false, error }: {
  list?: DemandRecommendationList; detail?: DemandRecommendationDetail; recalculate?: boolean; error?: string;
}) {
  const [interactive, setInteractive] = useState(false);
  useEffect(() => { setInteractive(true); }, []);
  return <div className={styles.workspace}>
    <nav className={styles.actions} aria-label="Historia sprzedaży i rekomendacje">
      <Link href={root} prefetch={false}>Audyt godzinowy</Link>
      <Link href={historyHref} prefetch={false}>Nowa rekomendacja i zapisane oryginały</Link>
      {detail && (recalculate ? <Link href={pinnedHref(detail.original.recommendationKey)} prefetch={false}>Wróć do zapisanego oryginału</Link>
        : <Link href={`${pinnedHref(detail.original.recommendationKey)}&przelicz=1`} prefetch={false}>Przelicz z nowego źródła</Link>)}
    </nav>
    {/* Keep uncontrolled forms inert until the handlers that intercept local submission are installed. */}
    {error ? <Alert>{error}</Alert> : <div className={styles.workspace} inert={!interactive}>{detail ? recalculate ? <Preview parent={detail.original} /> : <>
      <PinnedHistory detail={detail} />
      <Comparison detail={detail} />
      {!detail.selected && <CorrectionForm key={detail.head.id} detail={detail} />}
      {detail.selected && <p>Ta korekta jest tylko do odczytu. <Link href={pinnedHref(detail.original.recommendationKey)} prefetch={false}>Otwórz oryginał, aby dopisać nową korektę</Link></p>}
    </> : <>
      <Preview />
      {list && <section className={styles.panel} aria-labelledby="baseline-list">
        <h2 id="baseline-list">Zapisane rekomendacje</h2>
        {!list.docs.length && <p>{list.page === 1 ? 'Brak zapisanych rekomendacji.' : 'Brak rekomendacji na tej stronie.'}</p>}
        <ul>{list.docs.map(record => <li key={record.id}><Link href={pinnedHref(record.recommendationKey)} prefetch={false}>
          {record.scope.targetDate} · {record.scope.sku} · {record.scope.locationId} · {record.scope.zone} · {record.quantity} szt. · <Time value={record.createdAt} />
        </Link></li>)}</ul>
        <Pagination {...list} href={historyHref} />
      </section>}
    </>}</div>}
  </div>;
}
