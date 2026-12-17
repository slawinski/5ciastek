'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Button from '@/components/Button';
import GuidedStart from './GuidedStart';
import { afterRetarder, isBulkFermentation } from './guided-stages';
import type { BakingProfile } from '../recipes/baking-profile';
import { PageLayout } from '@/components/PageLayout';
import { loadProductionRecordsAction, saveProductionRecordAction, type RecordRead } from './record.actions';
import { recorderCommandSchema, type RecorderCommand } from './schema';
import type { ProductionRecordReceipt } from './service';
import { batchStartHref, type BatchStart } from './start-handoff';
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
  record_measurement: 'Zapisz pomiar', finish_batch: 'Rozlicz partię', discard_batch: 'Odrzuć partię',
  start_guided_batch: 'Utwórz i rozpocznij partię', advance_guided: 'Następny etap', record_loaf_count: 'Zapisz bochenki', retard_batch: 'Schowaj do retardera',
  resume_guided_batch: 'Wznów i rozpocznij pieczenie', complete_guided_batch: 'Zakończ partię', write_off_loaves: 'Spisz bochenki na straty',
  record_dough_fold: 'Zapisz składanie', record_baking_note: 'Zapisz notatkę o wypieku' };
const shortcuts = { activity: 'Aktywności', record_measurement: 'Pomiar', finish_batch: 'Rozliczenie', discard_batch: 'Odrzucenie' } as const;
type Action = keyof typeof shortcuts;
const measurementLabels = { input_mass: 'Masa wejściowa', dough_loss: 'Strata ciasta', retained_dough: 'Odłożona resztka ciasta',
  temperature: 'Temperatura' } satisfies Record<MeasurementKind, string>;
const measurementUnit = (kind: MeasurementKind) => kind === 'temperature' ? '°C' : 'g';
const closed = (card: Card) => card.status === 'finished' || card.status === 'discarded';
const batchStatus = (status: Card['status']) => status === 'unstarted' ? 'Nierozpoczęta'
  : status === 'active' ? 'Aktywności trwają' : status === 'finished' ? 'Rozliczona'
    : status === 'discarded' ? 'Odrzucona' : status === 'retarded' ? 'W retarderze' : 'Brak trwających aktywności';
const classifications = { active: 'Aktywny', passive: 'Pasywny', support: 'Pomocniczy' };
const timeTypes = ['active', 'passive', 'support'] as const;
const minutes = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Warsaw' });
const foldClock = new Intl.DateTimeFormat('pl-PL', { timeStyle: 'medium', timeZone: 'Europe/Warsaw' });
const unconfirmed = 'Nie potwierdzono zapisu. Odczytaj historię lub ponów to samo polecenie.';
const decimal = (value: string) => value.replace('.', ',');

function Clock({ at }: { at: string }) {
  return <time dateTime={at}>{clock.format(new Date(at))}</time>;
}

function formatDuration(value: number) {
  const whole = Math.floor(value);
  if (!whole) return value > 0 ? '< 1 min' : '0 min';
  const hours = Math.floor(whole / 60);
  return hours ? `${hours} godz.${whole % 60 ? ` ${whole % 60} min` : ''}` : `${whole} min`;
}

function ElapsedTime({ startedAt, asOf, minimum = 0 }: { startedAt: string; asOf: number; minimum?: number }) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const mountedAt = Date.now();
    const interval = setInterval(() => setOffset(Math.max(0, Date.now() - mountedAt)), 1_000);
    return () => clearInterval(interval);
  }, []);
  const seconds = Math.max(0, Math.floor((Math.max(asOf + offset, minimum) - Date.parse(startedAt)) / 1_000));
  return <span>{seconds >= 3_600 ? formatDuration(seconds / 60) : `${Math.floor(seconds / 60)} min ${seconds % 60} s`}</span>;
}

function RunningTime({ activity, asOf }: { activity: Activity; asOf: string }) {
  return <ElapsedTime startedAt={activity.startedAt} asOf={Date.parse(asOf)} minimum={Date.parse(activity.segments.at(-1)!.startedAt)} />;
}

function coldStorage(card: Card) {
  const index = card.history.findIndex(event => event.type === 'batch_retarded');
  if (index < 0) return;
  const start = card.history[index];
  const end = card.history.slice(index + 1).find(event => event.type === 'activity_started' || event.type === 'batch_discarded');
  return { id: start.eventId, startedAt: start.occurredAt, endedAt: end?.occurredAt };
}

function StageDurations({ card, cold }: { card: Card; cold: ReturnType<typeof coldStorage> }) {
  const stages = card.activities.filter(run => run.endedAt !== null).map(run => ({
    id: run.activityRunId, name: run.name, startedAt: run.startedAt, duration: run.elapsedMinutes,
  }));
  if (cold?.endedAt) stages.push({ id: cold.id, name: 'Chłodnia', startedAt: cold.startedAt,
    duration: (Date.parse(cold.endedAt) - Date.parse(cold.startedAt)) / 60_000 });
  stages.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  return <section className={styles.panel} aria-labelledby="record-durations">
    <h3 id="record-durations">Czas etapów</h3>
    {stages.length ? <ul className={styles.durationList}>{stages.map(stage => <li key={stage.id}>
      <span>{stage.name}</span><strong>{formatDuration(stage.duration)}</strong>
    </li>)}</ul> : <p>Nie zakończono jeszcze żadnego etapu.</p>}
  </section>;
}

type QuickCommand = Extract<RecorderCommand, { kind: 'advance_guided' | 'retard_batch' | 'change_worker_count' | 'record_loaf_count' | 'discard_batch'
  | 'resume_guided_batch' | 'complete_guided_batch' | 'write_off_loaves' | 'record_dough_fold' | 'record_baking_note' }>;
type QuickIntent = {
  [K in QuickCommand['kind']]: Pick<Extract<QuickCommand, { kind: K }>, 'kind' | 'payload'>
}[QuickCommand['kind']];

function GuidedBatch({ card, asOf, cold, canWrite, disabled, submit, bakingProfilePreview }: { card: Card; asOf: string; cold: ReturnType<typeof coldStorage>; canWrite: boolean; disabled: boolean; submit: (command: RecorderCommand) => void; bakingProfilePreview?: BakingProfile }) {
  const [detail, setDetail] = useState<'count' | 'loss' | 'discard' | 'baking-note' | null>(null);
  const stages = card.plan.guidedStages!;
  const guided = card.guided!;
  const current = card.activities.at(-1);
  const paused = card.status === 'retarded';
  const postCold = guided.index >= stages.length;
  const next = stages[guided.index + 1] ?? (guided.index === stages.length ? afterRetarder[1] : undefined);
  const finalAction = postCold ? 'complete_guided_batch' : 'retard_batch';
  const workerCount = current?.segments.at(-1)?.workerCount ?? 1;
  const baking = guided.index === stages.length && current?.status === 'active';
  const recordedProfile = card.activities[stages.length]?.bakingProfile;
  const profile = paused ? bakingProfilePreview : recordedProfile;
  const activeFermentation = current?.status === 'active' && isBulkFermentation(current.name) ? current : null;
  const folds = activeFermentation ? card.history.filter(event => event.type === 'dough_fold_recorded'
    && event.activityRunId === activeFermentation.activityRunId) : [];

  function quick(intent: QuickIntent) {
    if (disabled || !canWrite || closed(card)) return;
    setDetail(null);
    submit({ ...intent, batchId: card.batchId, expectedRevision: card.revision,
      occurredAt: new Date().toISOString(), requestKey: crypto.randomUUID() });
  }

  return <section className={`${styles.panel} ${styles.guided}`} aria-labelledby="guided-title">
    <p className={styles.eyebrow}>{card.plan.publication.label} · {card.plan.plannedPieces} szt. w planie</p>
    {!closed(card) && !paused && <p className={styles.eyebrow}>{postCold ? 'Po retarderze' : `Etap ${guided.index + 1} z ${stages.length}`}</p>}
    <h3 id="guided-title" className={styles.stage}>{paused || closed(card) ? (card.status === 'finished' ? 'Zakończona' : batchStatus(card.status)) : current?.name}</h3>
    {!closed(card) && !paused && current && <p className={styles.guidedTimer}><RunningTime key={`${asOf}:${current.activityRunId}`} activity={current} asOf={asOf} /></p>}
    {activeFermentation && <div className={styles.foldRow}>
      {canWrite && <Button type="button" disabled={disabled} onClick={() => quick({ kind: 'record_dough_fold',
        payload: { activityRunId: activeFermentation.activityRunId } })}>+ {commands.record_dough_fold}</Button>}
      <p role="status">{folds.length ? `Liczba zapisów: ${folds.length}` : 'Nie zapisano składania'}</p>
      {folds.length > 0 && <ol className={styles.foldTimes} aria-label="Godziny składania">
        {folds.map(event => <li key={event.eventId}>
          <time dateTime={event.occurredAt} title={clock.format(new Date(event.occurredAt))}>{foldClock.format(new Date(event.occurredAt))}</time>
        </li>)}
      </ol>}
    </div>}
    {paused && cold && <p className={styles.guidedTimer}><ElapsedTime key={`${asOf}:${cold.id}`} startedAt={cold.startedAt} asOf={Date.parse(asOf)} /></p>}
    {paused && <p>Wznów partię, gdy zaczniesz pieczenie.</p>}
    {profile && <section className={styles.bakingProfile} aria-label="Nastawy wypieku">
      <h4>{profile.name} · wersja {profile.revision}</h4>
      {profile.oven && <p>Piec: {profile.oven}</p>}
      {profile.program && <p>Program: {profile.program}</p>}
      <ol>{profile.steps.map((step, index) => <li key={index}>
        {step.temperatureC} °C{step.minutes != null && <> · {step.minutes} min</>}{step.instruction && <> · {step.instruction}</>}
      </li>)}</ol>
      <p>{paused ? 'Nastawy do użycia przy starcie wypieku.' : 'Nastawy zapisane przy starcie wypieku.'}</p>
    </section>}
    {paused && !profile && <p>Brak przypisanego profilu wypieku.</p>}
    {card.status === 'discarded' && card.history.at(-1)?.type === 'batch_discarded' && <p>Powód odrzucenia jest w historii partii.</p>}
    {guided.pieces !== null && !postCold && <p><strong>{guided.pieces} szt.</strong> po podziale</p>}
    {postCold && <p><strong>{guided.losses} szt.</strong> spisanych na straty{guided.remaining !== null && card.status !== 'discarded' && <> · <strong>{guided.remaining} szt.</strong> {closed(card) ? 'do sprzedaży' : 'pozostało'}</>}</p>}
    {postCold && guided.remaining === null && card.status === 'finished' && <p>Liczba sztuk do sprzedaży: nieznana.</p>}
    {canWrite && !closed(card) && current && <>
      <Button className={styles.guidedPrimary} type="button" disabled={disabled}
        onClick={() => paused ? quick({ kind: 'resume_guided_batch', payload: { profileRevision: bakingProfilePreview?.revision } })
          : quick({ kind: next ? 'advance_guided' : finalAction, payload: {} })}>
        {paused ? commands.resume_guided_batch : next ? <>Następny etap <span aria-hidden="true">→</span><small>{next.name}</small></>
          : postCold ? commands.complete_guided_batch : 'Schowaj do retardera'}
      </Button>
      {!paused && <div className={styles.guidedSecondary}>
        <Button type="button" disabled={disabled} onClick={() => quick({ kind: 'change_worker_count', payload: { activityRunId: current.activityRunId, workerCount: workerCount + 1 } })}>+ Pracownik <span>({workerCount})</span></Button>
        {workerCount > 1 && <Button type="button" disabled={disabled} aria-label="Usuń jednego pracownika" onClick={() => quick({ kind: 'change_worker_count', payload: { activityRunId: current.activityRunId, workerCount: workerCount - 1 } })}>−</Button>}
        {guided.canCount && <Button type="button" disabled={disabled} aria-expanded={detail === 'count'} onClick={() => setDetail(detail === 'count' ? null : 'count')}>Podaj liczbę bochenków</Button>}
        {postCold && guided.remaining !== 0 && <Button type="button" disabled={disabled} aria-expanded={detail === 'loss'} onClick={() => setDetail(detail === 'loss' ? null : 'loss')}>{commands.write_off_loaves}</Button>}
        {baking && <Button type="button" disabled={disabled} aria-expanded={detail === 'baking-note'} onClick={() => setDetail(detail === 'baking-note' ? null : 'baking-note')}>Dodaj notatkę o wypieku</Button>}
      </div>}
      {baking && detail === 'baking-note' && <form className={styles.guidedEntry} onSubmit={event => {
        event.preventDefault();
        const note = new FormData(event.currentTarget).get('note');
        if (typeof note === 'string' && note.trim()) quick({ kind: 'record_baking_note', payload: { activityRunId: current.activityRunId, note: note.trim() } });
      }}>
        <label>Notatka o wypieku <textarea name="note" rows={2} maxLength={500} required /></label>
        <Button type="submit" disabled={disabled}>Zapisz notatkę</Button>
      </form>}
      {(detail === 'count' || detail === 'loss') && <form className={styles.guidedEntry} key={detail} onSubmit={event => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get('pieces');
        if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) return;
        quick({ kind: detail === 'loss' ? 'write_off_loaves' : 'record_loaf_count', payload: { pieces: Number(value) } });
      }}>
        <label>{detail === 'loss' ? 'Ile bochenków spisać?' : 'Liczba bochenków'} <input name="pieces" type="number" inputMode="numeric"
          min={detail === 'loss' ? 1 : 0} max={detail === 'loss' ? guided.remaining ?? undefined : undefined}
          step={1} required defaultValue={detail === 'loss' ? 1 : guided.pieces ?? ''} /></label>
        <Button type="submit" disabled={disabled}>Zapisz</Button>
      </form>}
      <button type="button" className={styles.discardLink} disabled={disabled} aria-expanded={detail === 'discard'} onClick={() => setDetail(detail === 'discard' ? null : 'discard')}>Odrzuć partię</button>
      {detail === 'discard' && <div className={styles.guidedEntry}>
        <p>Odrzucić całą partię? Historia zostanie zachowana.</p>
        <Button type="button" disabled={disabled} onClick={() => quick({ kind: 'discard_batch', payload: { reason: 'Decyzja operatora: przerwano produkcję partii.' } })}>Tak, odrzuć całą partię</Button>
      </div>}
    </>}
  </section>;
}

function BatchOverview({ view, siteId }: { view: View; siteId: string }) {
  const active = view.batches.filter(batch => batch.status === 'active');
  const cold = view.batches.filter(batch => batch.status === 'retarded');
  const waiting = view.batches.filter(batch => batch.status === 'idle' || batch.status === 'unstarted');
  const archived = view.batches.filter(closed);
  const groups = [
    { key: 'active', title: 'Trwające partie', batches: active, empty: 'Żadna partia nie jest teraz w toku.' },
    { key: 'cold', title: 'W retarderze', batches: cold, empty: 'Żadna partia nie jest w retarderze.' },
    { key: 'waiting', title: 'Do rozpoczęcia lub wznowienia', batches: waiting, empty: 'Brak partii do rozpoczęcia lub wznowienia.' },
    { key: 'history', title: 'Zakończone i odrzucone', batches: archived, empty: 'Brak zakończonych lub odrzuconych partii.' },
  ];
  return <div className={styles.batchOverview}>
    {groups.map(group => <section className={styles.lane} data-lane={group.key} key={group.key} aria-labelledby={`batches-${group.key}`}>
      <h3 className={styles.laneHeading} id={`batches-${group.key}`}>{group.title} <span className={styles.count}>{group.batches.length}</span></h3>
      {group.batches.length ? <ul className={styles.tickets}>{group.batches.map(batch => {
        const running = batch.activities.filter(activity => activity.status === 'active');
        const current = running.find(activity => activity.kind === 'phase') ?? running[0];
        const linkLabel = closed(batch) ? 'Zobacz partię' : 'Wróć do partii';
        return <li className={styles.ticket} key={batch.batchId}>
          <h4>{batch.plan.publication.label}</h4>
          <p>{current?.name ?? batchStatus(batch.status)}</p>
          <p className={styles.ticketMetrics}><strong>{minutes.format(batch.plan.plannedPieces)} szt.</strong> w planie
            {current && <> · <RunningTime key={view.asOf} activity={current} asOf={view.asOf} /></>}</p>
          <Link className={styles.tileLink} href={cardHref(siteId, batch.batchId)} prefetch={false}
            aria-label={`${linkLabel}: ${batch.plan.publication.label} (${batch.batchId})`}>
            {linkLabel} <span aria-hidden="true">→</span>
          </Link>
        </li>;
      })}</ul> : <p className={styles.emptyLane}>{group.empty}</p>}
    </section>)}
  </div>;
}

function historyLabel(event: Card['history'][number], activityNames: ReadonlyMap<string, string>) {
  switch (event.type) {
    case 'batch_created': return 'Utworzono partię';
    case 'activity_started': return `Rozpoczęto: ${event.payload.name}`;
    case 'activity_completed': return `Zakończono: ${activityNames.get(event.activityRunId)}`;
    case 'worker_count_changed': return `Zmieniono liczbę osób: ${activityNames.get(event.activityRunId)} → ${event.payload.workerCount}`;
    case 'measurement_recorded': return `${measurementLabels[event.payload.kind]}: ${decimal(event.payload.value)} ${measurementUnit(event.payload.kind)}`;
    case 'batch_finished': return 'Rozliczono partię';
    case 'batch_retarded': return 'Schowano do retardera';
    case 'loaf_count_recorded': return `Zapisano liczbę bochenków: ${event.payload.pieces} szt.`;
    case 'dough_fold_recorded': return 'Zapisano składanie ciasta';
    case 'baking_note_recorded': return `Notatka o wypieku: ${event.payload.note}`;
    case 'loaves_written_off': return `Spisano na straty: ${event.payload.pieces} szt. · ${activityNames.get(event.activityRunId)}`;
    case 'guided_batch_completed': return 'Zakończono partię po schładzaniu';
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
      {card.pieceBalance && <>
        <div><dt>Uzysk względem planu</dt><dd>{decimal(card.pieceBalance.yieldPercent)}%</dd></div>
        <div><dt>{card.pieceBalance.difference > 0 ? 'Nadwyżka względem planu' : 'Brakujące sztuki względem planu'}</dt>
          <dd>{minutes.format(Math.abs(card.pieceBalance.difference))} szt.</dd></div>
      </>}
      {measuredLossGrams !== null && <div><dt>Zmierzona strata ciasta</dt><dd>{decimal(measuredLossGrams)} g</dd></div>}
      {lossPercent !== null && <div><dt>Udział straty w masie wejściowej</dt><dd>{decimal(lossPercent)}%</dd></div>}
    </dl>
    {measuredLossGrams !== null && lossIncomplete && <p><strong>Wynik straty masy jest niepełny.</strong></p>}
    {terminal?.type === 'batch_finished' && 'beforeBake' in terminal.payload && <p>Przed wypiekiem: <strong>{minutes.format(terminal.payload.beforeBake)} szt.</strong> · Po wypieku: <strong>{minutes.format(terminal.payload.afterBake)} szt.</strong></p>}
    {terminal?.type === 'batch_discarded' && <>
      <p>Powód odrzucenia: <strong>{terminal.payload.reason}</strong></p>
      <p>Pozostały odpad: {terminal.payload.quantity ? `${decimal(terminal.payload.quantity.value)} ${terminal.payload.quantity.unit === 'pcs' ? 'szt.' : 'g'}` : 'Ilość niezmierzona'}</p>
    </>}
    <p>Publikacja: <strong>{publication.label}</strong> · Wersja {publication.versionKey} · ID {publication.id}</p>
    <p>Plan: <strong>{minutes.format(plannedPieces)} szt.</strong> · Masa wejściowa z receptury: {decimal(plannedGrams)} g · Wersja partii: {card.revision}</p>
    <dl className={styles.facts}>
      <div><dt>Zajęcie urządzeń</dt><dd>Brak danych</dd></div>
      <div><dt>Transfery</dt><dd>Brak danych</dd></div>
      <div><dt>Warunki obserwacji</dt><dd>Brak danych</dd></div>
    </dl>
  </section>;
}

function CardHistory({ card, showTimeline = false }: { card: Card; showTimeline?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const activityNames = new Map(card.activities.map(({ activityRunId, name }) => [activityRunId, name]));
  return <section className={`${styles.panel} ${styles.history}`} aria-labelledby="record-history">
    <h3 id="record-history">Potwierdzona historia</h3>
    {!showTimeline && <Button className={styles.historyToggle} type="button" aria-expanded={expanded} aria-controls="record-timeline"
      onClick={() => setExpanded(!expanded)}>{expanded ? 'Ukryj oś zdarzeń' : `Pokaż oś zdarzeń (${card.history.length})`}</Button>}
    <div id="record-timeline" className={showTimeline || expanded ? undefined : styles.collapsedHistory}>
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
    case 'finish_batch': payload = { usable: integer('usable') }; break;
    case 'discard_batch': payload = { reason: text('reason') }; break;
  }
  return recorderCommandSchema.safeParse({ kind, payload, batchId: card?.batchId ?? crypto.randomUUID(), requestKey: crypto.randomUUID(),
    occurredAt: text('occurredAt') || new Date().toISOString(), expectedRevision: card?.revision ?? 0 });
}

function CommandForm({ card, site, action = 'activity', prefill, disabled, submit }: { card?: Card; site: string; action?: Action;
  prefill?: Prefill; disabled: boolean;
  submit: (command: RecorderCommand | null) => void }) {
  const [kind, setKind] = useState<RecorderCommand['kind']>('start_activity');
  const [measurementKind, setMeasurementKind] = useState<MeasurementKind>('temperature');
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
          if (value === 'retained_dough' || value === 'temperature') setMeasurementKind(value);
        }}>
          {(['temperature', 'retained_dough'] as const).map(value => <option key={value} value={value}>{measurementLabels[value]}</option>)}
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
        <p className={styles.wide}>Podaj liczbę dobrych sztuk. Po zamknięciu partii karta pokaże uzysk i różnicę względem planu.</p>
        <label>Dobre sztuki<input name="usable" type="number" min="0" step="1" required /></label>
      </>}
      {operation === 'discard_batch' && <>
        <p className={styles.wide}>Odrzucenie zamknie całą partię i zakończy trwające aktywności. Nie usuwa historii.</p>
        <label className={styles.wide}>Powód odrzucenia<input name="reason" maxLength={200} required /></label>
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
export default function BatchCard({ siteId, batchId, initial, prefill }: { siteId: string; batchId?: string; initial: RecordRead; prefill?: BatchStart }) {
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

  useEffect(() => { if (notice && notice !== 'Zapis potwierdzony w historii.') status.current?.focus(); }, [notice]);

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

  const cold = card?.guided ? coldStorage(card) : undefined;
  return <PageLayout title={batchId ? 'Karta partii' : 'Produkcja'} className={styles.workspace}>
    <nav className={styles.links} aria-label="Nawigacja rejestru">
      {batchId && <Link href={listHref(siteId)} prefetch={false}>Lista partii</Link>}
      <Link href={(prefill && batchStartHref(prefill)) ?? root}
        prefetch={false}>Wszystkie dostępne zakłady</Link>
    </nav>
    {!card?.guided && <header className={styles.heading}>
      <p className={styles.badge}>Dane syntetyczne</p>
      <p>Zakład: <strong>{site}</strong>{batchId && <> · Partia: <strong>{batchId}</strong></>}</p>
      {view && <p>{canWrite ? 'Odczyt i zapis' : 'Tylko odczyt'} · Odczyt z <Clock at={view.asOf} /></p>}
    </header>}
    {(!card?.guided || pending || working || needsRefresh || (notice && notice !== 'Zapis potwierdzony w historii.')) && <div className={styles.panel}>
      <div className={styles.listActions}>
        <Button type="button" disabled={!!working} onClick={() => void run('read', () => refresh(pending))}>Odśwież potwierdzoną historię</Button>
        {!batchId && canWrite && !prefill && <Link className={styles.newBatchLink} href="/recipes" prefetch={false}>Wybierz recepturę na nową partię <span aria-hidden="true">→</span></Link>}
      </div>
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
    </div>}
    {!batchId && view && !prefill && <BatchOverview view={view} siteId={siteId} />}
    {!batchId && canWrite && prefill && <GuidedStart siteId={siteId} payload={prefill} className={styles.guidedPrimary} />}
    {card?.guided && view && <>
      <div className={styles.guidedWorkspace}>
        <GuidedBatch card={card} asOf={view.asOf} cold={cold} canWrite={canWrite} disabled={disabled} submit={submit} bakingProfilePreview={view.bakingProfilePreview} />
        <StageDurations card={card} cold={cold} />
      </div>
      {card.plan.portionPlan && <FrozenPortionPlan plan={card.plan.portionPlan} />}
      <details className={`${styles.panel} ${styles.batchDetails}`}>
        <summary>Szczegóły</summary>
        <Outcome card={card} />
        <CardHistory card={card} showTimeline />
        <LaborEvidence card={card} />
      </details>
    </>}
    {card && !card.guided && view && <>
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
      {card.plan.portionPlan && <FrozenPortionPlan plan={card.plan.portionPlan} />}
      <CardHistory card={card} />
      <LaborEvidence card={card} />
    </>}
    {!batchId && view && prefill && <BatchOverview view={view} siteId={siteId} />}
  </PageLayout>;
}

function FrozenPortionPlan({ plan }: { plan: NonNullable<Card['plan']['portionPlan']> }) {
  return <section className={styles.panel} aria-labelledby="record-portions">
    <h3 id="record-portions">Plan podziału ciasta</h3>
    <p>Docelowa masa ciasta: <strong>{decimal(plan.totalGrams)} g</strong></p>
    <ul>{plan.rows.map(row => <li key={row.formatId}>
      <strong>{row.name}</strong> · {decimal(row.doughGrams)} g/szt. · Zamówiono: {minutes.format(row.pieces)} szt.
      {row.dividerCapacity !== undefined && <> · Cykle dzielarki: {minutes.format(row.cycles)} po {minutes.format(row.dividerCapacity)} szt.</>}
      {' · '}Ręcznie: {minutes.format(row.manualPieces)} szt.
      {row.excessPieces > 0 && <> · Planowany nadmiar: {minutes.format(row.excessPieces)} szt. / {decimal(row.excessGrams)} g</>}
    </li>)}</ul>
  </section>;
}
