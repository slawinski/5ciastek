'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Button from '@/components/Button';
import { PageLayout } from '@/components/PageLayout';
import { loadProductionRecordsAction, saveProductionRecordAction, type RecordRead } from './record.actions';
import { recorderCommandSchema, type RecorderCommand } from './schema';
import type { ProductionRecordReceipt } from './service';
import styles from './BatchCard.module.css';

type View = Extract<RecordRead, { ok: true }>['view'];
type Card = View['batches'][number];
type Activity = Card['activities'][number];
type Pending = { command: RecorderCommand; receipt?: ProductionRecordReceipt };
type Prefill = Pick<Extract<RecorderCommand, { kind: 'create_batch' }>['payload'], 'publicationId' | 'plannedPieces'>;
type MeasurementKind = Extract<RecorderCommand, { kind: 'record_measurement' }>['payload']['kind'];

const root = '/production-records';
const listHref = (siteId: string) => `${root}?${new URLSearchParams({ site: siteId })}`;
const cardHref = (siteId: string, batchId: string) => `${root}/${encodeURIComponent(siteId)}/${encodeURIComponent(batchId)}`;
const commands = { create_batch: 'Utwórz partię', start_activity: 'Rozpocznij aktywność', stop_activity: 'Zakończ aktywność',
  transition_phase: 'Przejdź do następnego etapu', change_worker_count: 'Zmień liczbę osób',
  record_measurement: 'Zapisz pomiar', finish_batch: 'Rozlicz partię', discard_batch: 'Odrzuć partię' };
const shortcuts = { activity: 'Aktywności', record_measurement: 'Pomiar', finish_batch: 'Rozliczenie', discard_batch: 'Odrzucenie' } as const;
type Action = keyof typeof shortcuts;
const measurementLabels = { input_mass: 'Masa wejściowa', dough_loss: 'Strata ciasta', retained_dough: 'Odłożona resztka ciasta',
  temperature: 'Temperatura' } satisfies Record<MeasurementKind, string>;
const measurementUnit = (kind: MeasurementKind) => kind === 'temperature' ? '°C' : 'g';
const closed = (card: Card) => card.status === 'finished' || card.status === 'discarded';
const batchStatus = (status: Card['status']) => status === 'unstarted' ? 'Nierozpoczęta'
  : status === 'active' ? 'Aktywności trwają' : status === 'finished' ? 'Rozliczona'
    : status === 'discarded' ? 'Odrzucona' : 'Brak trwających aktywności';
const classifications = { active: 'Aktywny', passive: 'Pasywny', support: 'Pomocniczy' };
const timeTypes = ['active', 'passive', 'support'] as const;
const minutes = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Warsaw' });
const unconfirmed = 'Nie potwierdzono zapisu. Odczytaj historię lub ponów to samo polecenie.';
const decimal = (value: string) => value.replace('.', ',');

function Clock({ at }: { at: string }) {
  return <time dateTime={at}>{clock.format(new Date(at))}</time>;
}

function RunningTime({ activity, asOf }: { activity: Activity; asOf: string }) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const mountedAt = Date.now();
    const interval = setInterval(() => setOffset(Math.max(0, Date.now() - mountedAt)), 1_000);
    return () => clearInterval(interval);
  }, []);
  const asOfMs = Math.max(Date.parse(asOf) + offset, Date.parse(activity.segments.at(-1)!.startedAt));
  const seconds = Math.max(0, Math.floor((asOfMs - Date.parse(activity.startedAt)) / 1_000));
  return <span>{Math.floor(seconds / 60)} min {seconds % 60} s</span>;
}

function historyLabel(event: Card['history'][number], activityNames: ReadonlyMap<string, string>) {
  switch (event.type) {
    case 'batch_created': return 'Utworzono partię';
    case 'activity_started': return `Rozpoczęto: ${event.payload.name}`;
    case 'activity_completed': return `Zakończono: ${activityNames.get(event.activityRunId)}`;
    case 'worker_count_changed': return `Zmieniono liczbę osób: ${activityNames.get(event.activityRunId)} → ${event.payload.workerCount}`;
    case 'measurement_recorded': return `${measurementLabels[event.payload.kind]}: ${decimal(event.payload.value)} ${measurementUnit(event.payload.kind)}`;
    case 'batch_finished': return 'Rozliczono partię';
    case 'batch_discarded': return 'Odrzucono partię';
  }
}

function CurrentStage({ card, asOf }: { card: Card; asOf: string }) {
  const active = card.activities.filter(activity => activity.status === 'active');
  const stage = active.find(activity => activity.kind === 'phase');
  return <section className={`${styles.panel} ${styles.current}`} aria-labelledby="record-stage">
    <p className={styles.eyebrow}>Bieżący etap</p>
    <h3 id="record-stage" className={styles.stage}>{closed(card) ? batchStatus(card.status) : stage ? `Etap: ${stage.name}` : 'Brak trwającego etapu'}</h3>
    {!closed(card) && <p>{batchStatus(card.status)}</p>}
    <section aria-labelledby="record-active">
    <h4 id="record-active">Trwające aktywności</h4>
      {active.length ? <ul className={styles.rows}>{active.map(activity => <li key={activity.activityRunId}>
        <strong>{activity.name}</strong> · {activity.kind === 'phase' ? 'Etap' : 'Operacja'} · Trwa
        <p>Od <Clock at={activity.startedAt} /> · Czas od startu: <RunningTime key={asOf} activity={activity} asOf={asOf} /></p>
        <p>Zadeklarowana liczba osób: {activity.segments.at(-1)?.workerCount}</p>
      </li>)}</ul> : <p>Nie trwa żadna aktywność.</p>}
    </section>
  </section>;
}

function Outcome({ card }: { card: Card }) {
  const { publication, plannedPieces, plannedGrams } = card.plan;
  const { usablePieces, measuredLossGrams, lossPercent, lossIncomplete } = card.outcome;
  const terminal = card.history.find(event => event.type === 'batch_finished' || event.type === 'batch_discarded');
  return <section className={`${styles.panel} ${styles.outcome}`} aria-labelledby="record-plan">
    <h3 id="record-plan">Wynik partii</h3>
    <dl className={`${styles.facts} ${styles.metrics}`}>
      <div><dt>Rzeczywisty uzysk</dt><dd>{usablePieces === null ? 'Brak danych' : `${minutes.format(usablePieces)} szt.`}</dd></div>
      <div><dt>Zmierzona strata ciasta</dt><dd>{measuredLossGrams === null ? 'Brak danych' : `${decimal(measuredLossGrams)} g`}</dd></div>
      <div><dt>Udział straty w masie wejściowej</dt><dd>{lossPercent === null ? 'Brak danych' : `${decimal(lossPercent)}%`}</dd></div>
    </dl>
    {lossIncomplete && <p><strong>Wynik straty jest niepełny.</strong></p>}
    {lossPercent === null && <p>Do obliczenia procentu potrzebny jest pełny pomiar straty i porównywalna masa wejściowa.</p>}
    {terminal?.type === 'batch_finished' && <p>Przed wypiekiem: <strong>{minutes.format(terminal.payload.beforeBake)} szt.</strong> · Po wypieku: <strong>{minutes.format(terminal.payload.afterBake)} szt.</strong></p>}
    {terminal?.type === 'batch_discarded' && <>
      <p>Powód odrzucenia: <strong>{terminal.payload.reason}</strong></p>
      <p>Pozostały odpad: {terminal.payload.quantity ? `${decimal(terminal.payload.quantity.value)} ${terminal.payload.quantity.unit === 'pcs' ? 'szt.' : 'g'}` : 'Ilość niezmierzona'}</p>
    </>}
    <p>Publikacja: <strong>{publication.label}</strong> · Wersja {publication.versionKey} · ID {publication.id}</p>
    <p>Plan: <strong>{minutes.format(plannedPieces)} szt.</strong> · {decimal(plannedGrams)} g · Wersja partii: {card.revision}</p>
    <dl className={styles.facts}>
      <div><dt>Zajęcie urządzeń</dt><dd>Brak danych</dd></div>
      <div><dt>Transfery</dt><dd>Brak danych</dd></div>
      <div><dt>Warunki obserwacji</dt><dd>Brak danych</dd></div>
    </dl>
  </section>;
}

function CardHistory({ card }: { card: Card }) {
  const [expanded, setExpanded] = useState(false);
  const activityNames = new Map(card.activities.map(({ activityRunId, name }) => [activityRunId, name]));
  return <section className={`${styles.panel} ${styles.history}`} aria-labelledby="record-history">
    <h3 id="record-history">Potwierdzona historia</h3>
    <Button className={styles.historyToggle} type="button" aria-expanded={expanded} aria-controls="record-timeline"
      onClick={() => setExpanded(!expanded)}>{expanded ? 'Ukryj oś zdarzeń' : `Pokaż oś zdarzeń (${card.history.length})`}</Button>
    <div id="record-timeline" className={expanded ? undefined : styles.collapsedHistory}>
      <p>Czasy w strefie Europe/Warsaw. Wpisy ręczne w rejestrze syntetycznym.</p>
      <ol className={styles.timeline}>{card.history.map(event => <li key={event.eventId}>
        <div>
          <strong>{historyLabel(event, activityNames)}</strong>
          {event.type === 'activity_started' && <p>Zadeklarowana liczba osób na starcie: {event.payload.workerCount}</p>}
          {event.type === 'measurement_recorded' && <p>{[
            event.payload.reason && `Powód: ${event.payload.reason}`,
            event.payload.location && `Miejsce: ${event.payload.location}`,
            event.payload.activityRunId && `Aktywność: ${activityNames.get(event.payload.activityRunId) ?? event.payload.activityRunId}`,
          ].filter(Boolean).join(' · ') || 'Pomiar partii'}</p>}
        </div>
        <p className={styles.eventTimes}>Zdarzenie: <Clock at={event.occurredAt} /> · Zapisano: <Clock at={event.recordedAt} /></p>
      </li>)}</ol>
    </div>
  </section>;
}

function LaborEvidence({ card }: { card: Card }) {
  return <section className={styles.panel} aria-labelledby="record-labor">
      <h3 id="record-labor">Czas procesu i nakład pracy</h3>
      <p>Czasy według rodzaju aktywności w chwili odczytu. Równoległe aktywności mogą się nakładać.</p>
      <dl className={styles.facts}>{timeTypes.map(classification =>
        <div key={classification}><dt>{classifications[classification]}</dt>
          <dd>{minutes.format(card.elapsedMinutesByClassification[classification])} min</dd></div>)}</dl>
      <p><strong>{minutes.format(card.labor.closedPersonMinutes)} osobominut</strong> z zamkniętych odcinków.
        Nakład zadeklarowany, bez uzgodnionej alokacji. Nie jest to ewidencja obecności ani koszt pracy.</p>
      {card.activities.length > 0 && <ul className={styles.rows}>{card.activities.map(activity => <li key={activity.activityRunId}>
        <strong>{activity.name}</strong> · {activity.status === 'active' ? 'Trwa' : 'Zakończono'} · {minutes.format(activity.elapsedMinutes)} min
        {' · '}{minutes.format(activity.closedPersonMinutes)} osobominut z zamkniętych odcinków
      </li>)}</ul>}
  </section>;
}

function newCommand(form: HTMLFormElement, kind: RecorderCommand['kind'], card?: Card) {
  const data = new FormData(form);
  const text = (field: string) => String(data.get(field) ?? '').trim();
  const numeric = (field: string) => text(field).replace(',', '.');
  const integer = (field: string) => text(field) ? Number(text(field)) : NaN;
  const count = text('workerCount');
  const run = () => ({ activityRunId: crypto.randomUUID(), name: text('name'), classification: text('classification'),
    ...(count ? { workerCount: Number(count) } : {}) });
  const target = { activityRunId: text('target') };
  let payload;
  switch (kind) {
    case 'create_batch': payload = { publicationId: text('publicationId'), plannedPieces: Number(text('plannedPieces')) }; break;
    case 'start_activity': payload = { ...run(), kind: text('activityKind') }; break;
    case 'stop_activity': payload = target; break;
    case 'transition_phase': payload = { ...target, next: run() }; break;
    case 'change_worker_count': payload = { ...target, workerCount: count ? Number(count) : Number.NaN }; break;
    case 'record_measurement': payload = { kind: text('measurementKind'), value: numeric('value'),
      reason: text('reason') || undefined, location: text('location') || undefined, activityRunId: text('measurementActivity') || undefined }; break;
    case 'finish_batch': payload = { beforeBake: integer('beforeBake'), afterBake: integer('afterBake'), usable: integer('usable') }; break;
    case 'discard_batch': payload = { reason: text('reason'),
      ...(text('quantity') ? { quantity: { unit: text('quantityUnit'), value: numeric('quantity') } } : {}) }; break;
  }
  return recorderCommandSchema.safeParse({ kind, payload, batchId: card?.batchId ?? crypto.randomUUID(), requestKey: crypto.randomUUID(),
    occurredAt: text('occurredAt') || new Date().toISOString(), expectedRevision: card?.revision ?? 0 });
}

function CommandForm({ card, site, action = 'activity', prefill, disabled, submit }: { card?: Card; site: string; action?: Action;
  prefill?: Prefill; disabled: boolean;
  submit: (command: RecorderCommand | null) => void }) {
  const [kind, setKind] = useState<RecorderCommand['kind']>('start_activity');
  const [measurementKind, setMeasurementKind] = useState<MeasurementKind>('input_mass');
  const operation = card ? (action === 'activity' ? kind : action) : 'create_batch';
  const active = card?.activities.filter(activity => activity.status === 'active') ?? [];
  const needsTarget = ['stop_activity', 'transition_phase', 'change_worker_count'].includes(operation);
  const targets = operation === 'transition_phase' ? active.filter(activity => activity.kind === 'phase') : active;
  const starts = operation === 'start_activity' || operation === 'transition_phase';

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const parsed = newCommand(event.currentTarget, operation, card);
    submit(parsed.success ? parsed.data : null);
  }

  return <form className={styles.panel} method="post" onSubmit={onSubmit} aria-labelledby="record-operation">
    <h3 id="record-operation">{!card ? 'Nowa partia' : action === 'activity' ? 'Zapis aktywności' : shortcuts[action]}</h3>
    {!card && <p>Zakład: <strong>{site}</strong></p>}
    <fieldset className={styles.form} disabled={disabled}>
      <legend className={styles.legend}>Dane polecenia</legend>
      {card && action === 'activity' && <label>Polecenie<select name="kind" value={operation} onChange={event => {
        const selected = event.target.value;
        if (selected === 'start_activity' || selected === 'stop_activity' || selected === 'transition_phase'
          || selected === 'change_worker_count') setKind(selected);
      }}>
        <option value="start_activity">{commands.start_activity}</option>
        <option value="stop_activity">{commands.stop_activity}</option>
        <option value="transition_phase">{commands.transition_phase}</option>
        <option value="change_worker_count">{commands.change_worker_count}</option>
      </select></label>}
      {!card && <>
        <label>ID opublikowanej wersji<input name="publicationId" defaultValue={prefill?.publicationId} inputMode="numeric" pattern="[1-9][0-9]*" required /></label>
        <label>Planowana liczba sztuk<input name="plannedPieces" defaultValue={prefill?.plannedPieces} type="number" min="1" step="1" required /></label>
        <p className={styles.wide}>Użyj dokładnego ID publikacji z zestawu demonstracyjnego tego zakładu.</p>
      </>}
      {needsTarget && <label>Trwająca aktywność<select key={operation} name="target" defaultValue="" required>
        <option value="" disabled>{targets.length ? 'Wybierz aktywność' : 'Brak aktywności do wyboru'}</option>
        {targets.map(activity => <option key={activity.activityRunId} value={activity.activityRunId}>
          {activity.name} ({activity.kind === 'phase' ? 'etap' : 'operacja'}, {clock.format(new Date(activity.startedAt))})
        </option>)}
      </select></label>}
      {starts && <>
        <label>{operation === 'transition_phase' ? 'Nazwa następnego etapu' : 'Nazwa aktywności'}<input name="name" maxLength={200} required /></label>
        {operation === 'start_activity' && <label>Typ aktywności<select name="activityKind">
          <option value="phase">Etap</option><option value="task">Operacja (także w trakcie etapu)</option>
        </select></label>}
        <label>Rodzaj czasu<select name="classification">
          {timeTypes.map(classification => <option key={classification} value={classification}>{classifications[classification]}</option>)}
        </select></label>
      </>}
      {(starts || operation === 'change_worker_count') && <div className={styles.field}>
        <label htmlFor="record-worker-count">Zadeklarowana liczba osób</label>
        <input id="record-worker-count" key={operation} name="workerCount" type="number" min="0" step="1" required={!starts}
          aria-describedby={starts ? 'record-default-count' : undefined} />
        {starts && <small id="record-default-count">Jeśli puste: 1 dla czasu aktywnego, 0 dla pasywnego lub pomocniczego.</small>}
      </div>}
      {operation === 'record_measurement' && <>
        <label>Rodzaj pomiaru<select name="measurementKind" value={measurementKind} onChange={event => {
          const value = event.target.value;
          if (value === 'input_mass' || value === 'dough_loss' || value === 'retained_dough' || value === 'temperature') setMeasurementKind(value);
        }}>
          {Object.entries(measurementLabels).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <label>Wartość ({measurementUnit(measurementKind)})<input key={measurementKind} name="value" inputMode="decimal" required /></label>
        <label>Powód (opcjonalnie)<input name="reason" maxLength={200} /></label>
        <label>Miejsce (opcjonalnie)<input name="location" maxLength={200} /></label>
        {!!card?.activities.length && <label>Powiązana aktywność (opcjonalnie)<select name="measurementActivity" defaultValue="">
          <option value="">Bez powiązania</option>
          {card.activities.map(activity => <option key={activity.activityRunId} value={activity.activityRunId}>
            {activity.name} ({clock.format(new Date(activity.startedAt))})
          </option>)}
        </select></label>}
      </>}
      {operation === 'finish_batch' && <>
        <p className={styles.wide}>Rozliczenie zamknie partię i zakończy trwające aktywności.</p>
        <label>Sztuki przed wypiekiem<input name="beforeBake" type="number" min="0" step="1" required /></label>
        <label>Sztuki po wypieku<input name="afterBake" type="number" min="0" step="1" required /></label>
        <label>Dobre sztuki<input name="usable" type="number" min="0" step="1" required /></label>
      </>}
      {operation === 'discard_batch' && <>
        <p className={styles.wide}>Odrzucenie zamknie całą partię i zakończy trwające aktywności. Nie usuwa historii.</p>
        <label className={styles.wide}>Powód odrzucenia<input name="reason" maxLength={200} required /></label>
        <label>Ilość odpadu (opcjonalnie)<input name="quantity" inputMode="decimal" /></label>
        <label>Jednostka odpadu<select name="quantityUnit"><option value="g">Gramy (g)</option><option value="pcs">Sztuki</option></select></label>
      </>}
      <div className={`${styles.wide} ${styles.field}`}>
        <label htmlFor="record-occurred-at">Czas zdarzenia (opcjonalnie)</label>
        <input id="record-occurred-at" name="occurredAt" aria-describedby="record-time-hint" autoComplete="off" />
        <small id="record-time-hint">Puste pole oznacza teraz. Dla wcześniejszego zdarzenia podaj czas z przesunięciem, np. 2026-12-08T08:45:00+01:00.</small>
      </div>
      <Button className={styles.wide} type="submit" disabled={needsTarget && !targets.length}>{commands[operation]}</Button>
    </fieldset>
  </form>;
}

async function withDeadline<T>(request: () => Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([request(), new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 30_000); })]);
  } catch { return null; }
  finally { clearTimeout(timer); }
}

/** A request-scoped list or card. Only an authorized snapshot can replace its confirmed history. */
export default function BatchCard({ siteId, batchId, initial, prefill }: { siteId: string; batchId?: string; initial: RecordRead; prefill?: Prefill }) {
  const [read, setRead] = useState(initial);
  const [pending, setPending] = useState<Pending>();
  const [working, setWorking] = useState<'write' | 'read'>();
  const [notice, setNotice] = useState<string>();
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [action, setAction] = useState<Action>('activity');
  const busy = useRef(false);
  const status = useRef<HTMLParagraphElement>(null);
  const view = read.ok ? read.view : undefined;
  const card = batchId ? view?.batches.find(batch => batch.batchId === batchId) : undefined;
  const site = view ? `${view.site.label} (${view.site.id})` : siteId;
  const canWrite = !!view?.canWrite && (!batchId || (!!card && !closed(card)));
  const disabled = !!working || !!pending || needsRefresh;
  const submit = (command: RecorderCommand | null) => command ? void run('write', () => write(command)) : setNotice('Sprawdź dane polecenia, w tym format czasu zdarzenia.');

  useEffect(() => { if (notice) status.current?.focus(); }, [notice]);

  async function run(kind: 'write' | 'read', request: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setWorking(kind);
    setNotice(undefined);
    try { await request(); }
    finally { busy.current = false; setWorking(undefined); }
  }

  async function refresh(attempt?: Pending) {
    const result = await withDeadline(() => loadProductionRecordsAction(siteId, batchId));
    if (!result?.ok) {
      if (result?.code === 'denied') {
        setPending(undefined);
        setRead(result);
        setNotice(result.message);
      } else {
        setNeedsRefresh(true);
        const previous = read.ok ? ' Pokazano ostatni potwierdzony odczyt.' : '';
        setNotice(`Nie udało się odczytać rejestru.${previous}${attempt ? ` ${unconfirmed}` : ''}`);
      }
      return;
    }
    setRead(result);
    setNeedsRefresh(false);
    const receipt = attempt?.receipt;
    const batch = result.view.batches.find(item => item.batchId === receipt?.batchId);
    if (receipt && batch && receipt.eventIds.every(id => batch.history.some(event =>
      event.eventId === id && event.commandId === receipt.commandId))) {
      setPending(undefined);
      setNotice('Zapis potwierdzony w historii.');
    } else if (attempt) {
      if (!result.view.canWrite) setPending(undefined);
      setNotice(result.view.canWrite ? unconfirmed : 'Nie potwierdzono polecenia. Dostęp jest teraz tylko do odczytu.');
    } else setNotice('Odczytano potwierdzoną historię.');
  }

  async function write(command: RecorderCommand) {
    setPending({ command });
    const result = await withDeadline(() => saveProductionRecordAction(siteId, command));
    if (!result || (!result.ok && result.code === 'unconfirmed')) { setNotice(unconfirmed); return; }
    if (!result.ok) {
      setPending(undefined);
      if (result.code === 'denied') setRead({ ...result, code: 'denied' });
      if (result.code === 'conflict') setNeedsRefresh(true);
      setNotice(result.message);
      return;
    }
    const attempt = { command, receipt: result.receipt };
    setPending(attempt);
    setWorking('read');
    await refresh(attempt);
  }

  return <PageLayout title={batchId ? 'Karta partii' : 'Rejestr produkcji'} className={styles.workspace}>
    <nav className={styles.links} aria-label="Nawigacja rejestru">
      {batchId && <Link href={listHref(siteId)} prefetch={false}>Lista partii</Link>}
      <Link href={prefill ? `${root}?${new URLSearchParams({ publicationId: prefill.publicationId, plannedPieces: String(prefill.plannedPieces) })}` : root}
        prefetch={false}>Wybierz zakład</Link>
    </nav>
    <header className={styles.heading}>
      <p className={styles.badge}>Dane syntetyczne</p>
      <p>Zakład: <strong>{site}</strong>{batchId && <> · Partia: <strong>{batchId}</strong></>}</p>
      {view && <p>{canWrite ? 'Odczyt i zapis' : 'Tylko odczyt'} · Odczyt z <Clock at={view.asOf} /></p>}
    </header>
    <div className={styles.panel}>
      <Button type="button" disabled={!!working} onClick={() => void run('read', () => refresh(pending))}>Odśwież potwierdzoną historię</Button>
      {working && <p role="status">{working === 'write' ? 'Wysyłanie polecenia…' : 'Odczytywanie historii…'}</p>}
      {!read.ok && !notice && <p role="alert">{read.message}</p>}
      <p className={styles.status} ref={status} role="status" tabIndex={-1}>{notice}</p>
      {pending && <div className={styles.pending}>
        <p><strong>Polecenie oczekuje na potwierdzenie:</strong> {commands[pending.command.kind]}</p>
        <p>Zakład: {site} · Partia: {pending.command.batchId} · Zdarzenie: <Clock at={pending.command.occurredAt} /></p>
        {!pending.receipt && canWrite && <Button type="button" disabled={!!working}
          onClick={() => void run('write', () => write(pending.command))}>Ponów to samo polecenie</Button>}
        <p>Po przeładowaniu strony najpierw sprawdź historię. Strona sama nie ponawia poleceń.</p>
      </div>}
    </div>
    {!batchId && canWrite && <CommandForm site={site} prefill={prefill} disabled={disabled} submit={submit} />}
    {card && view && <>
      <div className={styles.overview}>
        <CurrentStage card={card} asOf={view.asOf} />
        {canWrite && <div className={styles.controls}>
          <div className={styles.shortcuts} role="group" aria-label="Akcje partii">
            {(Object.keys(shortcuts) as Action[]).map(item => <Button key={item} type="button" disabled={disabled}
              className={item === 'discard_batch' ? styles.discard : undefined}
              aria-pressed={action === item} onClick={() => setAction(item)}>{shortcuts[item]}</Button>)}
          </div>
          <CommandForm key={action} card={card} site={site} action={action} disabled={disabled} submit={submit} />
        </div>}
        <Outcome card={card} />
      </div>
      <CardHistory card={card} />
      <LaborEvidence card={card} />
    </>}
    {!batchId && view && <section className={styles.panel} aria-labelledby="record-list">
      <h3 id="record-list">Partie w zakładzie</h3>
      {view.batches.length ? <ul className={styles.rows}>{view.batches.map(batch => <li key={batch.batchId}>
        <Link href={cardHref(siteId, batch.batchId)} prefetch={false}>{batch.plan.publication.label} · Partia {batch.batchId}</Link>
        <p>Wersja {batch.plan.publication.versionKey} · {minutes.format(batch.plan.plannedPieces)} szt. · {batchStatus(batch.status)}</p>
      </li>)}</ul> : <p>Brak partii w dostępnym zakresie.</p>}
    </section>}
  </PageLayout>;
}
