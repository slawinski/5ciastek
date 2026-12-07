'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import PageLayout from '@/components/PageLayout';
import { loadObservationWorkspaceAction } from '../observation.actions';
import type { Fact, RevisionMetadata } from '../schema';
import BatchCapture, { captureKind, labels, localDecimal, locations, sources, stageNames, type Workspace } from './BatchCapture';
import styles from './BatchWorkspace.module.css';

type Batch = Extract<Workspace, { kind: 'batch' }>;
type Dossier = Batch['dossier'];
type Entry = { id: string; fact: Fact; updated: RevisionMetadata };
type Qualification = { status: 'recorded' | 'missing' } | { status: 'unqualified'; label: string };
const root = '/fermentation-observations';
const batchHref = (batchId: string, revision?: string, audit?: number) => {
  const query = new URLSearchParams();
  if (revision !== undefined) query.set('revision', revision);
  if (audit !== undefined) query.set('audit', String(audit));
  return `${root}/${encodeURIComponent(batchId)}${query.size ? `?${query}` : ''}`;
};
const factHref = (id: string) => `wpis-${id}`;
const stageTitle = (fact: Extract<Fact, {kind: 'stage'}>) => stageNames[fact.stageKind];
const pointLabel = (fact: Fact) => fact.kind === 'stage' ? stageTitle(fact) : labels[captureKind(fact)];
const formatUnit = (unit?: string) => unit === 'L' ? 'l' : unit === 'mL' ? 'ml' : unit;
const quantity = ({ value, unit }: { value: string; unit?: string }) => `${localDecimal(value)}${unit ? ` ${formatUnit(unit)}` : ''}`;

function Clock({ time }: { time: Fact['occurredAt'] }) {
  return <time dateTime={time.instant}>{time.local.replace('T', ' ')} {time.offset} ({time.zone})</time>;
}
function Recorded({ at }: { at: string }) {
  return <time dateTime={at}>{at.replace('T', ' ').replace(/(?:\.\d+)?Z$/, ' UTC')}</time>;
}
function Origin({ value }: { value: Fact['source'] }) { return <>{sources[value.kind]} — {value.reference}</>; }
function Provenance({ fact, actor, recorded }: { fact: Fact; actor?: number; recorded?: string }) {
  return <p>{fact.kind === 'point' ? 'Czas pomiaru' : 'Czas obserwacji'}: <Clock time={fact.occurredAt} />
    {' · '}Źródło: <Origin value={fact.source} />
    {actor !== undefined && <> · Autor: konto {actor}</>}
    {recorded && <> · Zapisano: <Recorded at={recorded} /></>}</p>;
}
function Status({ qualification }: { qualification?: Qualification }) {
  return qualification?.status === 'unqualified' ? <strong> — {qualification.label}</strong> : null;
}
function ContextValues({ fact, qualified }: { fact: Extract<Fact, {kind: 'context'}>; qualified?: Dossier['contextQualification'] }) {
  return <dl>
    <dt>Mąka</dt><dd>{fact.flour ? <ul>{fact.flour.map((flour, i) => <li key={i}>{flour.value} · <Origin value={flour.source} /></li>)}</ul> : 'Brak danych'}</dd>
    {([['hydration', 'Hydracja'], ['inoculum', 'Udział zakwasu'], ['salt', 'Sól']] as const).map(([field, label]) => {
      const value = fact[field];
      return <div key={field}><dt>{label}</dt><dd>{value ? <>{quantity(value)}
        {'basis' in value && value.basis && <> — podstawa: {value.basis}</>}
        <Status qualification={qualified?.[field] ?? (value.unit === '%' && !('basis' in value && value.basis) ? { status: 'unqualified', label: 'Nieznana podstawa' } : undefined)} />
        {' · '}<Origin value={value.source} /></> : 'Brak danych'}</dd></div>;
    })}
  </dl>;
}
function CrumbPhoto({ batchId, photoId }: { batchId: string; photoId: string }) {
  const [unavailable, setUnavailable] = useState(false);
  if (unavailable) return <p>Zapisane zdjęcie jest niedostępne.</p>;
  // This authenticated URL must be fetched directly by the reader, without an image optimizer.
  return <img className={styles.photo} src={`${batchHref(batchId)}/photos/${encodeURIComponent(photoId)}`}
    alt="Zdjęcie miękiszu z tej partii" loading="lazy" onError={() => setUnavailable(true)} />;
}

function FactValues({ fact, batchId, qualification }: { fact: Fact; batchId: string; qualification?: Qualification }) {
  switch (fact.kind) {
    case 'context': return <ContextValues fact={fact} />;
    case 'stage': return <p>{stageTitle(fact)} · Początek: {fact.start ? <Clock time={fact.start} /> : 'Brak początku'}</p>;
    case 'stage-end': return <p>Koniec: <Clock time={fact.occurredAt} /></p>;
    case 'gap': return <p>Brak pomiaru: od <Clock time={fact.occurredAt} /> do <Clock time={fact.until} /></p>;
    case 'point': {
      const m = fact.measurement;
      return <p>{labels[m.kind]}{m.kind === 'temperature' && ` — ${locations[m.location]}`}: {quantity({ value: m.value, unit: 'unit' in m ? m.unit : undefined })}
        {'method' in m && m.method && <> · Metoda: {m.method}</>}<Status qualification={qualification} /></p>;
    }
    case 'starter': return <p>{labels[fact.event]}: {fact.event === 'feeding' ? fact.note : <>{quantity(fact)}{fact.method && <> · Metoda: {fact.method}</>}</>}
      <Status qualification={qualification} /></p>;
    case 'result': return <dl>
      <dt>Rzeczywisty czas</dt><dd>{fact.elapsedMinutes !== undefined ? `${localDecimal(fact.elapsedMinutes)} min` : 'Brak danych'}</dd>
      <dt>Ekspansja</dt><dd>{fact.expansion ? <>{quantity(fact.expansion)}{fact.expansion.basis ? ` — podstawa: ${fact.expansion.basis}` : ' — Nieznana podstawa'}</> : 'Brak danych'}</dd>
      <dt>Objętość początkowa</dt><dd>{fact.volumes?.before ? quantity(fact.volumes.before) : 'Brak danych'}</dd>
      <dt>Objętość końcowa</dt><dd>{fact.volumes?.after ? quantity(fact.volumes.after) : 'Brak danych'}</dd>
    </dl>;
    case 'assessment': return <p>{fact.judgment.kind === 'description' ? fact.judgment.text : <>{fact.judgment.value}
      {fact.judgment.definition ? ` · Definicja skali: ${fact.judgment.definition}` : ' — Brak definicji skali'}</>}</p>;
    case 'photo': return <CrumbPhoto key={fact.photoId} batchId={batchId} photoId={fact.photoId} />;
  }
}

function Readback({ dossier, pinned }: { dossier: Dossier; pinned: boolean }) {
  const { publication, context, stages, timeline, results, audit, batchId, head } = dossier;
  const anchor = pinned ? head.revisionId : undefined;
  const stageLink = (fact: Fact) => {
    if (!('stageId' in fact) || !fact.stageId) return null;
    const stage = stages.find(entry => entry.id === fact.stageId);
    return stage && <p>Etap: <a href={`#${factHref(stage.id)}`}>{stageTitle(stage.fact)} — {stage.fact.start?.local.replace('T', ' ') ?? 'brak początku'}</a></p>;
  };
  return <>
    <section className={styles.panel} aria-labelledby="batch-context">
      <h3 id="batch-context">Kontekst partii</h3>
      <p>Publikacja receptury: <strong>{publication.name} ({publication.versionKey})</strong></p>
      <details><summary>Skład zapisany w publikacji</summary>
        {publication.ingredients.length ? <ul>{publication.ingredients.map(ingredient => <li key={ingredient.ingredientId}>
          {ingredient.name}{ingredient.flourType && ` (${ingredient.flourType})`}: {quantity({ value: ingredient.grams, unit: 'g' })}
          {ingredient.composition && <ul><li>Woda w zakwasie: {quantity({ value: ingredient.composition.waterGrams, unit: 'g' })}</li>
            {ingredient.composition.flours.map((flour, i) => <li key={i}>{flour.flourType}: {quantity({ value: flour.grams, unit: 'g' })}</li>)}</ul>}
        </li>)}</ul> : <p>Brak składników do wyświetlenia.</p>}
      </details>
      <div id={factHref(context.id)}><ContextValues fact={context.fact} qualified={dossier.contextQualification} />
        <Provenance fact={context.fact} actor={context.updated.actorId} recorded={context.updated.recordedAt} /></div>
    </section>
    <section className={styles.panel} aria-labelledby="batch-stages">
      <h3 id="batch-stages">Etapy i pomiary</h3>
      {stages.length === 0 && <p>Brak zapisanych etapów.</p>}
      <ul className={styles.records}>{stages.map(stage => <li key={stage.id} id={factHref(stage.id)}>
        <h4>{stageTitle(stage.fact)}</h4><p>Początek: {stage.fact.start ? <Clock time={stage.fact.start} /> : 'Brak początku'}</p>
        <p id={stage.end && factHref(stage.end.id)}>Koniec: {stage.end ? <Clock time={stage.end.fact.occurredAt} /> : 'Brak końca'}</p>
        {stage.elapsedMinutes !== undefined && <p>Czas etapu: {localDecimal(String(stage.elapsedMinutes))} min</p>}
        <Provenance fact={stage.fact} actor={stage.updated.actorId} recorded={stage.updated.recordedAt} />
        {stage.end && <Provenance fact={stage.end.fact} actor={stage.end.updated.actorId} recorded={stage.end.updated.recordedAt} />}
      </li>)}</ul>
      <h4>Punkty, zgłoszone luki i historia zakwasu</h4>
      {timeline.length === 0 && <p>Brak pomiaru i innych obserwacji.</p>}
      <ol className={styles.records}>{timeline.map(entry => <li key={entry.id} id={factHref(entry.id)}>
        <FactValues fact={entry.fact} batchId={batchId} qualification={entry.qualification} />{stageLink(entry.fact)}
        <Provenance fact={entry.fact} actor={entry.updated.actorId} recorded={entry.updated.recordedAt} />
      </li>)}</ol>
    </section>
    <section className={styles.panel} aria-labelledby="batch-results">
      <h3 id="batch-results">Wynik</h3>
      {results.length === 0 && <p>Brak wyniku. Brak oceny.</p>}
      <ul className={styles.records}>{results.map(entry => <li key={entry.id} id={factHref(entry.id)}>
        <FactValues fact={entry.fact} batchId={batchId} />{stageLink(entry.fact)}
        <p>{entry.volumeDelta ? <>Zmiana objętości: <strong>{quantity(entry.volumeDelta)}</strong> od {quantity(entry.volumeDelta.basis)}</>
          : 'Brak porównywalnych pomiarów objętości.'}</p>
        <Provenance fact={entry.fact} actor={entry.updated.actorId} recorded={entry.updated.recordedAt} />
        {entry.assessment ? <div id={factHref(entry.assessment.id)}><h4>Ocena piekarza</h4>
          <FactValues fact={entry.assessment.fact} batchId={batchId} />
          <Provenance fact={entry.assessment.fact} actor={entry.assessment.updated.actorId} recorded={entry.assessment.updated.recordedAt} />
        </div> : <p>Brak oceny</p>}
        {entry.photo ? <div id={factHref(entry.photo.id)}><h4>Zdjęcie miękiszu</h4><FactValues fact={entry.photo.fact} batchId={batchId} />
          <Provenance fact={entry.photo.fact} actor={entry.photo.updated.actorId} recorded={entry.photo.updated.recordedAt} />
        </div> : <p>Brak zdjęcia</p>}
      </li>)}</ul>
    </section>
    <section className={styles.panel} aria-labelledby="batch-history">
      <h3 id="batch-history">Historia zmian</h3>
      {!audit.entries.length && <p>Brak wpisów na tej stronie historii.</p>}
      <ol className={styles.records}>{audit.entries.map(revision => <li key={revision.revisionId}>
        <Link prefetch={false} href={batchHref(batchId, revision.revisionId)}>Wersja {revision.revision}</Link>
        {' — '}{revision.kind === 'create' ? 'Otwarcie partii' : revision.kind === 'append' ? pointLabel(revision.fact) : `Korekta: ${pointLabel(revision.after)}`}
        <p>Autor: konto {revision.actorId} · Zapisano: <Recorded at={revision.recordedAt} /></p>
        {revision.kind === 'correct' && <details><summary>Powód i szczegóły korekty</summary>
          <p>Powód: {revision.reason}</p><p>Wpis: <a href={`#${factHref(revision.factId)}`}>{revision.factId}</a></p>
          <p>Wersja przed korektą: <Link prefetch={false} href={batchHref(batchId, revision.previousRevisionId)}>{revision.expectedRevision}</Link></p>
          <h4>Przed</h4><FactValues fact={revision.before} batchId={batchId} /><Provenance fact={revision.before} />
          <h4>Po</h4><FactValues fact={revision.after} batchId={batchId} /><Provenance fact={revision.after} />
        </details>}
      </li>)}</ol>
      <nav aria-label="Strony historii" className={styles.links}>
        {audit.page > 1 && <Link prefetch={false} href={batchHref(batchId, anchor, audit.page - 1)}>Nowsze wpisy</Link>}
        {audit.hasNext && <Link prefetch={false} href={batchHref(batchId, anchor, audit.page + 1)}>Starsze wpisy</Link>}
      </nav>
    </section>
  </>;
}

const additions = ['stage', 'stage-end', 'temperature', 'pH', 'humidity', 'acidity', 'gap', 'feeding', 'activity', 'result', 'assessment', 'photo'] as const;
function entries({ context, stages, timeline, results }: Dossier): Entry[] {
  return [context, ...stages.flatMap(stage => stage.end ? [stage, stage.end] : [stage]), ...timeline,
    ...results.flatMap(result => [result, ...(result.assessment ? [result.assessment] : []), ...(result.photo ? [result.photo] : [])])];
}

export default function BatchWorkspace({ initial }: { initial: Workspace }) {
  const [reload, setReload] = useState<{ initial: Workspace; value: Workspace }>();
  const workspace = reload?.initial === initial ? reload.value : initial;
  const [locked, setLocked] = useState(false);
  const [selection, setSelection] = useState('stage');
  const [formVersion, setFormVersion] = useState(0);
  const [saved, setSaved] = useState<{ batchId: string; revisionId?: string; revision?: number }>();
  const selectId = useId();
  async function refresh(createdBatchId?: string) {
    const batchId = createdBatchId ?? (workspace.ok && workspace.kind === 'batch' ? workspace.dossier.batchId : undefined);
    try {
      const next = await loadObservationWorkspaceAction(batchId ? { batchId } : {});
      if (!createdBatchId || !next.ok) setReload({ initial, value: next });
      return next;
    } catch { return undefined; }
  }
  const batch = workspace.ok && workspace.kind === 'batch' ? workspace.dossier : undefined;
  const corrections = batch ? entries(batch) : [];
  const correction = corrections.find(entry => `correct:${entry.id}` === selection);
  const addition = additions.find(kind => kind === selection);
  const kind = batch ? correction ? captureKind(correction.fact) : addition : 'context';
  const canWrite = workspace.ok && workspace.canWrite && (workspace.kind === 'batch' ? !workspace.pinned : workspace.publications.length > 0);
  return <PageLayout title="Obserwacje fermentacji" className={styles.workspace}>
    {!workspace.ok ? <section className={styles.panel}><p role="alert">{workspace.message}</p>
      {workspace.code === 'denied' && <Link href="/recipes" prefetch={false}>Przejdź do logowania w recepturach</Link>}
      <Link href={root} prefetch={false}>Lista partii</Link></section>
    : workspace.kind === 'list' ? <section className={styles.panel}>
      <h3>Zapisane partie</h3>
      {workspace.batches.length ? <ul className={styles.records}>{workspace.batches.map(item => <li key={item.batchId}>
        <Link prefetch={false} href={batchHref(item.batchId)}>{item.publication.name} ({item.publication.versionKey}) — <Recorded at={item.recordedAt} /></Link>
      </li>)}</ul> : <p>Brak zapisanych partii.</p>}
      {workspace.nextCursor && <Link prefetch={false} href={`${root}?after=${encodeURIComponent(workspace.nextCursor)}`}>Następne partie</Link>}
      {workspace.canWrite && !workspace.publications.length && <p>Brak dostępnych publikacji receptur do otwarcia partii.</p>}
    </section> : <section className={styles.panel}>
      <div className={styles.links}><Link href={root} prefetch={false}>Lista partii</Link>
        {workspace.pinned && <Link prefetch={false} href={batchHref(workspace.dossier.batchId)}>Aktualna wersja</Link>}
      </div>
      <h3>{workspace.dossier.publication.name} — {workspace.pinned ? 'wersja historyczna' : 'wersja aktualna'} {workspace.dossier.head.revision}</h3>
      {!workspace.canWrite && <p>Tylko odczyt</p>}
    </section>}
    {workspace.ok && saved && <p className={styles.notice} role="status">Zapisano {saved.revision ? `wersję ${saved.revision}.` : 'partię.'}{' '}
      <Link prefetch={false} href={batchHref(saved.batchId, saved.revisionId)}>{saved.revisionId ? 'Otwórz zapisaną wersję' : 'Otwórz zapisaną partię'}</Link>
    </p>}
    {workspace.ok && canWrite && !(workspace.kind === 'list' && saved) && <section className={styles.panel} aria-labelledby="batch-capture">
      <h3 id="batch-capture">{batch ? 'Zapis obserwacji' : 'Nowa partia'}</h3>
      {batch && <div className={styles.select}><label htmlFor={selectId}>Co chcesz zapisać?</label>
        <select id={selectId} value={selection} disabled={locked} onChange={event => { setSelection(event.target.value); setSaved(undefined); }}>
          <optgroup label="Nowy wpis">{additions.map(type => <option key={type} value={type}>{labels[type]}</option>)}</optgroup>
          <optgroup label="Korekta istniejącego wpisu">{corrections.map(entry => <option key={entry.id} value={`correct:${entry.id}`}>
            {pointLabel(entry.fact)} — {entry.fact.occurredAt.local.replace('T', ' ')} (wpis {entry.id})</option>)}</optgroup>
        </select>
      </div>}
      {kind && <BatchCapture key={`${selection}:${formVersion}`} workspace={workspace} kind={kind} correction={correction}
        refresh={refresh} setLocked={setLocked} onCreate={batchId => setSaved({ batchId })} onSaved={(revisionId, revision) => {
          if (batch) setSaved({ batchId: batch.batchId, revisionId, revision });
          setFormVersion(value => value + 1);
        }} />}
    </section>}
    {workspace.ok && workspace.kind === 'batch' && <Readback dossier={workspace.dossier} pinned={workspace.pinned} />}
  </PageLayout>;
}
