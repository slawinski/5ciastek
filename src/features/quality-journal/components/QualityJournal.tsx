'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Button from '@/components/Button';
import { PageLayout } from '@/components/PageLayout';
import { loadQualityJournalAction, saveQualityJournalAction } from '../journal.actions';
import type { QualityJournalView } from '../projection';
import type { QualityJournalCommand } from '../service';
import styles from './QualityJournal.module.css';

type Read = Awaited<ReturnType<typeof loadQualityJournalAction>>;
type View = QualityJournalView;
type Alarm = View['alarms'][number];
type Entry = View['journalEntries'][number];
type Command = QualityJournalCommand;

const alarms = {
  'outside-fixture-range': 'Poza zakresem demonstracyjnym', 'connection-loss': 'Utrata połączenia',
  'sensor-failure': 'Awaria czujnika', 'invalid-measurement-calibration': 'Nieważny pomiar lub kalibracja',
} satisfies Record<Alarm['reason'], string>;
const unverified = {
  'missing-reading': 'Brak odczytu czujnika', 'missing-mapping': 'Brak mapowania procedury',
  'invalid-reading': 'Nieważny pomiar', 'active-fault': 'Aktywna usterka źródła',
  'awaiting-fresh-sensor': 'Brak świeżego odczytu po wznowieniu', 'measurement-conflict': 'Konflikt dostawy pomiaru',
} satisfies Record<Extract<View['current'], { status: 'unverified' }>['reason'], string>;
const kinds = { acknowledgment: 'Potwierdzenie odbioru alarmu', maintenance: 'Konserwacja', 'corrective-action': 'Działanie korygujące' };
const maintenance = { inspection: 'Przegląd', cleaning: 'Czyszczenie', repair: 'Naprawa', breakdown: 'Awaria' };
const results = { 'recorded-follow-up': 'Odnotowano działanie', 'needs-follow-up': 'Wymaga dalszego działania' };
const stepLabels: Record<string, string> = {
  missing: 'Brak odczytu', initial: 'Pierwszy odczyt', range: 'Odchylenie zakresu', unmapped: 'Brak mapowania',
  acknowledge: 'Odbiór alarmu', duplicate: 'Powtórzona dostawa', conflict: 'Konflikt dostawy', connection: 'Utrata połączenia',
  overlap: 'Nakładające się usterki', correction: 'Korekta', manual: 'Odczyt ręczny',
  'connection-recovered': 'Wznowienie połączenia', 'sensor-recovered': 'Wznowienie czujnika', fresh: 'Świeży odczyt',
  invalid: 'Nieważny pomiar', 'calibration-recovered': 'Wznowienie po kalibracji', bake: 'Obserwacja wypieku',
  'wrong-product': 'Niezgodny produkt', 'wrong-version': 'Niezgodna wersja', 'unknown-batch': 'Nieznana partia',
  cleaning: 'Czyszczenie', repair: 'Naprawa', 'corrective-action': 'Działanie korygujące',
};
const evidenceLabels: Record<NonNullable<Extract<Entry, { evidenceId: string | null }>['evidenceId']>, string> = {
  'sim:qlt:evidence:inspection': 'Karta przeglądu', 'sim:qlt:evidence:cleaning': 'Karta czyszczenia',
  'sim:qlt:evidence:repair': 'Karta naprawy', 'sim:qlt:evidence:breakdown': 'Zgłoszenie awarii',
  'sim:qlt:evidence:follow-up': 'Karta działania korygującego',
};

const shortId = (id: string) => id.split(':').at(-1);
const localTime = (at: string) => `${at.slice(11, 19)} ${at.slice(19)}`;
const alarmLabel = (alarm: Alarm) => `${alarms[alarm.reason]} — ${localTime(alarm.occurredAt)}`;
const number = new Intl.NumberFormat('pl-PL');

function Clock({ at }: { at: string }) {
  return <time dateTime={at}>{at.replace('T', ' ').replace(/(?:\.\d+)?Z$/, ' UTC').replace(/([+-]\d\d:\d\d)$/, ' $1')}</time>;
}

function Provenance({ fact }: { fact: { sourceId: string; occurredAt: string; recordedAt: string } }) {
  return <p>Źródło: {fact.sourceId} · Zdarzenie: <Clock at={fact.occurredAt} /> · Zarejestrowano: <Clock at={fact.recordedAt} /></p>;
}

function Traceability({ value }: { value: Alarm['traceability'] }) {
  return <p>{value.status === 'linked' ? <>Partia / produkt: {value.batch.batchLabel} / {value.batch.productLabel} (wersja {value.batch.productVersion})</> : value.message}</p>;
}

function Procedure({ value }: { value: View['readings'][number]['procedure'] }) {
  return <p>{value ? <>Procedura syntetyczna: {shortId(value.id)} v{value.version} · Zakres zastosowania: {value.scopeId}</>
    : 'Brak mapowania procedury'}</p>;
}

function Reading({ reading }: { reading: View['readings'][number] | View['manualReadings'][number] }) {
  return <>
    <p><strong>{number.format(reading.value)} {reading.unit}</strong> · {reading.kind === 'manual' ? 'Pomiar ręczny, nie zastępuje odczytu czujnika'
      : reading.quality === 'valid' ? 'Jakość pomiaru: poprawna według danych demo' : 'Jakość pomiaru: nieważny'}</p>
    <Provenance fact={reading} /><Procedure value={reading.procedure} /><Traceability value={reading.traceability} />
  </>;
}

function JournalEvidence({ view }: { view: View }) {
  const { current } = view;
  return <>
    <section className={styles.panel} aria-labelledby="quality-current">
      <h3 id="quality-current">Odczyt w wybranym kroku</h3>
      <p>Krok: <Clock at={view.step.at} /> ({view.timeZone})</p>
      <p><strong>{current.status === 'qualified' ? (current.range === 'within-fixture-range' ? 'W zakresie demonstracyjnym' : alarms[current.range])
        : `Odczyt niezweryfikowany — ${unverified[current.reason]}`}</strong></p>
      {current.status === 'qualified' && <p>Zakres przykładowy: {current.reading.procedure?.min}–{current.reading.procedure?.max} °C</p>}
      {current.reading && <Reading reading={current.reading} />}
      {view.activeFaults.length > 0 && <p>Aktywne usterki: {view.activeFaults.map(fault => alarms[fault.reason]).join('; ')}.</p>}
    </section>
    <section className={styles.panel} aria-labelledby="quality-alarms">
      <h3 id="quality-alarms">Alarmy i usterki</h3>
      <p>Potwierdzenie dotyczy tylko odbioru alarmu. Wpis działania nie usuwa usterki.</p>
      {view.alarms.length ? <ul className={styles.records}>{view.alarms.map(alarm => <li key={alarm.id} id={alarm.id}>
        <h4>{alarms[alarm.reason]}</h4>
        <p>Urządzenie: {shortId(alarm.deviceId)} · Alarm: {alarm.id}</p>
        <Provenance fact={alarm} /><Traceability value={alarm.traceability} />
        {view.activeFaults.some(fault => fault.id === alarm.id) && <p>Usterka aktywna</p>}
        {alarm.recovery && <p>Wznowienie źródła: <Clock at={alarm.recovery.occurredAt} /></p>}
        <p>{alarm.acknowledgmentId ? <a href={`#${alarm.acknowledgmentId}`}>Potwierdzono odbiór</a> : 'Nie potwierdzono odbioru'}</p>
        <p>{alarm.correctiveActionIds.length ? <>Działania: {alarm.correctiveActionIds.map((id, i) => <a key={id} href={`#${id}`}>Wpis {i + 1}</a>)}</> : 'Brak powiązanych działań'}</p>
      </li>)}</ul> : <p>Brak alarmów w tym kroku.</p>}
    </section>
    <section className={styles.panel} aria-labelledby="quality-history">
      <h3 id="quality-history">Historia źródła i obserwacji</h3>
      <h4>Pomiary czujnika ({view.readings.length})</h4>
      {view.readings.length ? <ol className={styles.records}>{view.readings.map(reading => <li key={reading.id} id={reading.id}>
        <strong>{current.reading?.id === reading.id ? 'Odczyt z wybranego kroku' : 'Odczyt historyczny'}</strong>
        <Reading reading={reading} />
      </li>)}</ol> : <p>Brak pomiarów czujnika.</p>}
      <h4>Luki w danych czujnika</h4>
      {view.sensorGaps.length ? <ul>{view.sensorGaps.map(gap => <li key={gap.from}>Od <Clock at={gap.from} />
        {' · '}{gap.until ? <>świeży odczyt: <Clock at={gap.until} /></> : 'brak świeżego odczytu'}</li>)}</ul> : <p>Brak odnotowanych luk.</p>}
      {(view.manualReadings.length > 0 || view.corrections.length > 0 || view.conflicts.length > 0 || view.bakeObservations.length > 0) &&
        <ul className={styles.records}>
          {view.manualReadings.map(reading => <li key={reading.id}><h4>Odczyt ręczny</h4><Reading reading={reading} /></li>)}
          {view.conflicts.map(({ delivery, originalFactId }) => <li key={delivery.id}><h4>Konflikt dostawy</h4>
            <p>Odrzucona wartość: {number.format(delivery.value)} {delivery.unit} · <a href={`#${originalFactId}`}>Oryginał pomiaru</a></p>
            <Provenance fact={delivery} />
          </li>)}
          {view.corrections.map(fact => <li key={fact.id}><h4>Korekta pomiaru</h4>
            <p>{number.format(fact.value)} {fact.unit} · Powód: błąd przepisywania wartości w danych demo · Autor: {fact.actorId} · <a href={`#${fact.originalFactId}`}>Oryginał pomiaru</a></p>
            <Provenance fact={fact} /><Procedure value={fact.procedure} /><Traceability value={fact.traceability} />
          </li>)}
          {view.bakeObservations.map(fact => <li key={fact.id}><h4>Przykładowa obserwacja skórki</h4>
            <p>Autor obserwacji: {fact.actorId}</p><Provenance fact={fact} /><Procedure value={fact.procedure} /><Traceability value={fact.traceability} />
          </li>)}
        </ul>}
    </section>
    <section className={styles.panel} aria-labelledby="quality-entries">
      <h3 id="quality-entries">Wpisy operatora</h3>
      {view.journalEntries.length ? <ol className={styles.records}>{view.journalEntries.map(entry => {
        const alarm = entry.kind !== 'maintenance' && view.alarms.find(alarm => alarm.id === entry.alarmId);
        return <li key={entry.id} id={entry.id}>
          <h4>{entry.kind === 'maintenance' ? maintenance[entry.maintenanceKind] : kinds[entry.kind]}</h4>
          <p>Zdarzenie: <Clock at={entry.occurredAt} /> · Zapisano: <Clock at={entry.recordedAt} /></p>
          <p>Odpowiedzialny i zapisujący: {entry.actorAlias}</p>
          {alarm && <p>Alarm: <a href={`#${alarm.id}`}>{alarmLabel(alarm)}</a></p>}
          {entry.kind === 'corrective-action' && <p>Wynik: {results[entry.result]}</p>}
          {'evidenceId' in entry && <p>Dowód: {entry.evidenceId ? `${evidenceLabels[entry.evidenceId]} (demo)` : 'Brak dowodu'}</p>}
          {entry.traceability && <Traceability value={entry.traceability} />}
        </li>;
      })}</ol> : <p>Brak wpisów operatora w tym kroku.</p>}
    </section>
  </>;
}

async function withDeadline<T>(request: () => Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([request(), new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 30_000); })]);
  } catch { return null; }
  finally { clearTimeout(timer); }
}

const emptyDraft = { kind: 'maintenance', maintenance: '', alarm: '', result: '', evidence: '' };
const readError = 'Nie udało się odczytać dziennika. Spróbuj ponownie.';

/** Renders only the selected guarded projection; a receipt alone never inserts a history entry. */
export default function QualityJournal({ initial }: { initial: Read }) {
  const [read, setRead] = useState(initial);
  const [step, setStep] = useState(initial.ok ? initial.workspace.view.step.id : '');
  const [draft, setDraft] = useState(emptyDraft);
  const [retry, setRetry] = useState<Command>();
  const [pending, setPending] = useState<'step' | 'write'>();
  const [notice, setNotice] = useState<{ text: string; error: boolean; area: 'step' | 'write' }>();
  const busy = useRef(false);
  const statusRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (notice) statusRef.current?.focus(); }, [notice]);

  const workspace = read.ok ? read.workspace : null;
  const options = workspace?.canWrite ? workspace.options : null;
  const view = workspace?.view;
  const selectedKind = options?.maintenance.find(item => item.kind === draft.maintenance) ?? options?.maintenance[0];
  const targets = draft.kind === 'acknowledgment' ? options?.acknowledgmentAlarmIds : options?.correctiveAction.alarmIds;
  const selectedAlarm = targets?.find(id => id === draft.alarm);
  const resultValue = options?.correctiveAction.results.find(result => result === draft.result);
  const evidence = draft.kind === 'maintenance' ? selectedKind?.evidenceIds : options?.correctiveAction.evidenceIds;
  const evidenceId = evidence?.find(id => id === draft.evidence) ?? null;

  function report(text: string, error = false, area: 'step' | 'write' = 'write') { setNotice({ text, error, area }); }

  async function run(area: 'step' | 'write', task: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(area);
    setNotice(undefined);
    try { await task(); }
    finally { busy.current = false; setPending(undefined); }
  }

  function applyRead(next: Read) {
    setRead(next);
    if (!next.ok) report(next.message, true);
  }

  function selectStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (retry || !workspace?.steps.some(item => item.id === step)) return;
    void run('step', async () => {
      const next = await withDeadline(() => loadQualityJournalAction(step));
      if (!next) return report(readError, true, 'step');
      applyRead(next);
      if (!next.ok) return;
      const url = new URL(window.location.href);
      url.searchParams.set('step', next.workspace.view.step.id);
      window.history.replaceState(null, '', url);
      setDraft(emptyDraft);
      report('Odczytano krok demonstracji.', false, 'step');
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace || !options || busy.current) return;
    const body = draft.kind === 'maintenance' && selectedKind ? { kind: 'maintenance' as const, maintenanceKind: selectedKind.kind, evidenceId }
      : draft.kind === 'acknowledgment' && selectedAlarm ? { kind: 'acknowledgment' as const, alarmId: selectedAlarm }
      : draft.kind === 'corrective-action' && selectedAlarm && resultValue ? { kind: 'corrective-action' as const, alarmId: selectedAlarm, result: resultValue, evidenceId } : null;
    const command: Command | null = retry ?? (body && {
      ...body, requestKey: crypto.randomUUID(), stepId: workspace.view.step.id, expectedHead: workspace.head,
    });
    if (!command) return report('Wybierz wymagane dane wpisu.', true);
    void run('write', async () => {
      const result = await withDeadline(() => saveQualityJournalAction(command));
      if (!result || (!result.ok && result.code === 'unconfirmed')) {
        setRetry(command);
        return report('Nie potwierdzono zapisu. Ponów ten sam zapis bez zmiany danych.', true);
      }
      setRetry(undefined);
      if (!result.ok && result.code === 'denied') return applyRead({ ...result, code: 'denied' });
      if (!result.ok && result.code !== 'stale') return report(result.message, true);

      const next = await withDeadline(() => loadQualityJournalAction(command.stepId));
      if (next && !next.ok && next.code === 'denied') return applyRead(next);
      if (result.ok && (!next?.ok || !next.workspace.view.journalEntries.some(entry => entry.id === result.receipt.entryId))) {
        setRetry(command);
        return report('Nie udało się odczytać wpisu po zapisie. Ponów ten sam zapis, aby sprawdzić potwierdzenie.', true);
      }
      if (!next?.ok) return applyRead(next ?? { ok: false, code: 'unavailable', message: readError });
      applyRead(next);
      if (result.ok) {
        setDraft(emptyDraft);
        report('Zapis potwierdzony w dzienniku.');
      } else report('Odczytano nowszy dziennik. Sprawdź dane przed ponownym zapisem.', true);
    });
  }

  return <PageLayout title="Dziennik urządzenia — demo" className={styles.workspace}>
    <p className={styles.banner}><strong>Dane syntetyczne.</strong> To nie jest monitoring rzeczywistego urządzenia ani ocena bezpieczeństwa żywności.</p>
    {workspace && view && <>
      <section className={styles.panel} aria-label="Sterowanie widokiem demonstracji">
        <p><strong>Urządzenie demonstracyjne {shortId(view.deviceId)}</strong> · Zestaw danych: {view.revision}</p>
        {!options && <p>Tylko odczyt</p>}
        <form className={styles.controls} onSubmit={selectStep}>
          <label>Krok demonstracji<select disabled={!!pending || !!retry} value={step} onChange={event => setStep(event.target.value)}>
            {workspace.steps.map(item => <option value={item.id} key={item.id}>{localTime(item.at)} — {stepLabels[item.id] ?? 'Krok demonstracji'}</option>)}
          </select></label>
          <Button type="submit" disabled={!!pending || !!retry}>Pokaż krok</Button>
        </form>
        <p ref={notice?.area === 'step' ? statusRef : null} className={styles.status} role={notice?.area === 'step' && notice.error ? 'alert' : 'status'} tabIndex={-1}>
          {pending === 'step' ? 'Odczytywanie kroku…' : notice?.area === 'step' ? notice.text : ''}
        </p>
      </section>
      <JournalEvidence view={view} />
    </>}
    {options && view && <section className={styles.panel} aria-labelledby="quality-form">
      <h3 id="quality-form">Zapis operatora</h3>
      <p>Czas wpisywanego zdarzenia: <Clock at={view.step.at} />. Zapis dotyczy wyświetlanego kroku.</p>
      <form onSubmit={save}>
        <fieldset className={styles.controls} disabled={!!pending || !!retry}>
          <legend>Dane wpisu</legend>
          <label>Rodzaj wpisu<select value={draft.kind} onChange={event => setDraft({ ...emptyDraft, kind: event.target.value })}>
            <option value="maintenance">{kinds.maintenance}</option>
            <option value="acknowledgment" disabled={!options.acknowledgmentAlarmIds.length}>{kinds.acknowledgment}</option>
            <option value="corrective-action" disabled={!options.correctiveAction.alarmIds.length}>{kinds['corrective-action']}</option>
          </select></label>
          {draft.kind === 'maintenance' ? <label>Rodzaj konserwacji<select value={selectedKind?.kind ?? ''}
            onChange={event => setDraft({ ...draft, maintenance: event.target.value, evidence: '' })}>
            {options.maintenance.map(({ kind }) => <option key={kind} value={kind}>{maintenance[kind]}</option>)}
          </select></label> : <label>Powiązany alarm<select required value={selectedAlarm ?? ''}
            onChange={event => setDraft({ ...draft, alarm: event.target.value })}>
            <option value="">{targets?.length ? 'Wybierz alarm' : 'Brak dostępnych alarmów'}</option>
            {view.alarms.filter(alarm => targets?.includes(alarm.id)).map(alarm => <option key={alarm.id} value={alarm.id}>{alarmLabel(alarm)}</option>)}
          </select></label>}
          {draft.kind === 'corrective-action' && <label>Wynik działania<select required value={draft.result}
            onChange={event => setDraft({ ...draft, result: event.target.value })}>
            <option value="">Wybierz wynik</option>
            {options.correctiveAction.results.map(result => <option key={result} value={result}>{results[result]}</option>)}
          </select></label>}
          {draft.kind !== 'acknowledgment' && <label>Dowód<select value={evidenceId ?? ''}
            onChange={event => setDraft({ ...draft, evidence: event.target.value })}>
            <option value="">Brak dowodu</option>
            {evidence?.map(id => <option key={id} value={id}>{evidenceLabels[id]} (demo)</option>)}
          </select></label>}
        </fieldset>
        {!retry && <Button type="submit" disabled={!!pending}>Zapisz wpis</Button>}
        <p ref={notice?.area === 'write' ? statusRef : null} className={styles.status} role={notice?.area === 'write' && notice.error ? 'alert' : 'status'} tabIndex={-1}>
          {pending === 'write' ? 'Oczekiwanie na odpowiedź…' : notice?.area === 'write' ? notice.text : ''}
        </p>
        {retry && <Button type="submit" disabled={!!pending}>Ponów ten sam zapis</Button>}
      </form>
    </section>}
    {!options && notice?.area === 'write' && read.ok && <p ref={statusRef} className={styles.status} role="status" tabIndex={-1}>{notice.text}</p>}
    {!read.ok && <p ref={statusRef} className={styles.status} role="alert" tabIndex={-1}>{read.message}</p>}
    {!read.ok && (read.code === 'denied' ? <Link prefetch={false} href="/recipes">Przejdź do logowania w recepturach</Link>
      : <Link prefetch={false} href="/quality-journal">Otwórz dziennik ponownie</Link>)}
  </PageLayout>;
}
