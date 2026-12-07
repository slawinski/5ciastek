import { useId, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { deadlineSchema } from '@/features/production-plans/deadline';
import { commandSchema, photoCommandSchema, type AppendFactInput, type Fact, type ObservationCommandInput, type PhotoCommandInput } from '../schema';
import { saveObservationAction, loadObservationWorkspaceAction } from '../observation.actions';
import styles from './BatchWorkspace.module.css';

export type Workspace = Awaited<ReturnType<typeof loadObservationWorkspaceAction>>;
type Batch = Extract<Workspace, { kind: 'batch' }>;
type List = Extract<Workspace, { kind: 'list' }>;
type Entry = { id: string; fact: Fact };
type Option = readonly [string, string];
type Time = Pick<Fact['occurredAt'], 'local' | 'zone' | 'offset'>;
type Source = Fact['source'];
type Context = Extract<Fact, { kind: 'context' }>;
type Photo = Omit<Extract<AppendFactInput, { kind: 'photo' }>, 'photoId'>;
type Capture = 'context' | 'stage' | 'stage-end' | 'temperature' | 'pH' | 'humidity' | 'acidity' | 'gap'
  | 'feeding' | 'activity' | 'result' | 'assessment' | 'photo';
export const labels: Record<Capture, string> = {
  context: 'Kontekst partii', stage: 'Etap', 'stage-end': 'Koniec etapu', temperature: 'Temperatura', pH: 'pH',
  humidity: 'Wilgotność', acidity: 'Kwasowość', gap: 'Luka w pomiarach', feeding: 'Dokarmienie zakwasu',
  activity: 'Aktywność zakwasu', result: 'Wynik', assessment: 'Ocena piekarza', photo: 'Zdjęcie miękiszu',
};
export const stageNames = { bulk: 'Fermentacja w masie', proof: 'Rozrost', retard: 'Chłodzenie' };
export const locations = { dough: 'Ciasto', ambient: 'Otoczenie', equipment: 'Urządzenie' };
export const sources = { manual: 'Zapis ręczny', instrument: 'Przyrząd', paper: 'Dokument papierowy', procedure: 'Procedura' };
export const captureKind = (fact: Fact): Capture => fact.kind === 'point' ? fact.measurement.kind : fact.kind === 'starter' ? fact.event : fact.kind;
export const localDecimal = (value: string) => value.replace('.', ',');

class FieldError extends Error {
  constructor(readonly field: string, message: string) { super(message); }
}
function reader(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '').trim() || undefined;
  const required = (name: string) => {
    const value = text(name);
    if (!value) throw new FieldError(name, 'Uzupełnij to pole.');
    return value;
  };
  function choice<T extends string>(name: string, choices: readonly T[]) {
    const value = choices.find(option => option === text(name));
    if (!value) throw new FieldError(name, 'Wybierz wartość z listy.');
    return value;
  }
  function decimal(name: string, value = text(name), precision?: 'mass') {
    if (value === undefined) return;
    const normalized = value.replace(',', '.');
    if (normalized.length > 64 || !(precision === 'mass' ? /^\d+(?:\.\d{1,3})?$/ : /^-?\d+(?:\.\d+)?$/).test(normalized)) {
      throw new FieldError(name, precision === 'mass' ? 'Podaj gramy z dokładnością do trzech miejsc po przecinku.' : 'Podaj liczbę dziesiętną.');
    }
    return normalized;
  }
  function time(name: string, optional = false): Time | undefined {
    const value = optional ? text(`${name}.local`) : required(`${name}.local`);
    if (!value) return;
    const input = { local: value.length === 16 ? `${value}:00` : value,
      zone: required(`${name}.zone`), offset: required(`${name}.offset`) };
    const checked = deadlineSchema.safeParse(input);
    if (!checked.success || /^[+-]/.test(input.zone) || input.offset === '-00:00') {
      const field = checked.success ? 'offset' : checked.error.issues[0]?.path[0] ?? 'local';
      throw new FieldError(`${name}.${String(field)}`, 'Sprawdź datę, strefę (np. Europe/Warsaw) i offset (np. +01:00).');
    }
    return input;
  }
  function source(name: string): Source {
    return { kind: choice(name + '.kind', ['manual', 'instrument', 'paper', 'procedure'] as const), reference: required(name + '.reference') };
  }
  const nonNegative = (name: string, positive = false, precision?: 'mass') => {
    const value = decimal(name, text(name), precision);
    if (value && (value.startsWith('-') || (positive && !/[1-9]/.test(value)))) {
      throw new FieldError(name, positive ? 'Podaj liczbę większą od zera.' : 'Podaj liczbę nieujemną.');
    }
    return value;
  };
  return { text, required, choice, decimal, time, source, nonNegative };
}

function readFact(form: FormData, kind: Capture, rows: number, previous?: Fact): Omit<Context, 'occurredAt'> & { occurredAt: Time }
  | Exclude<AppendFactInput, { kind: 'photo' }> | Photo {
  const r = reader(form);
  // Required occurrence has already been checked by the reader.
  const occurredAt = r.time('occurredAt');
  if (!occurredAt) throw new FieldError('occurredAt.local', 'Podaj datę i godzinę.');
  const provenance = { occurredAt, source: r.source('source') };
  const stageId = previous && 'stageId' in previous ? previous.stageId : r.text('stageId');
  const resultId = previous && 'resultId' in previous ? previous.resultId : r.text('resultId');
  const parent = (id: string | undefined, field: string) => {
    if (!id) throw new FieldError(field, 'Wybierz powiązany wpis.');
    return id;
  };
  const value = () => r.decimal('value', r.required('value'))!;
  const percent = (field: string) => {
    const value = r.nonNegative(`${field}.value`);
    return value !== undefined ? { value, unit: '%' as const, basis: r.text(`${field}.basis`), source: r.source(`${field}.source`) } : undefined;
  };
  switch (kind) {
    case 'context': {
      const flour = Array.from({ length: rows }, (_, i) => {
        const name = `flour.${i}`;
        const value = r.text(`${name}.value`);
        if (value) return { value, source: r.source(`${name}.source`) };
      }).filter(entry => entry !== undefined);
      const mass = r.nonNegative('saltMass.value', false, 'mass');
      const salt = percent('salt');
      if (salt && mass) throw new FieldError('saltMass.value', 'Podaj sól w gramach albo procentach, nie w obu jednostkach.');
      return { kind, ...provenance, flour: flour.length ? flour : undefined, hydration: percent('hydration'), inoculum: percent('inoculum'),
        salt: mass === undefined ? salt : { value: mass, unit: 'g', source: r.source('saltMass.source') } };
    }
    case 'stage': return { kind, ...provenance, stageKind: r.choice('stageKind', ['bulk', 'proof', 'retard']), start: r.time('start', true) };
    case 'stage-end': return { kind, ...provenance, stageId: parent(stageId, 'stageId') };
    case 'gap': {
      const until = r.time('until');
      if (!until) throw new FieldError('until.local', 'Podaj koniec luki.');
      if (Date.parse(`${until.local}${until.offset}`) <= Date.parse(`${occurredAt.local}${occurredAt.offset}`)) {
        throw new FieldError('until.local', 'Koniec luki musi być późniejszy niż początek.');
      }
      return { kind, ...provenance, stageId: parent(stageId, 'stageId'), until };
    }
    case 'temperature': return { kind: 'point', ...provenance, stageId, measurement: { kind, value: value(),
      unit: r.text('unit') === '°C' ? '°C' : undefined, location: r.choice('location', ['dough', 'ambient', 'equipment']) } };
    case 'pH': return { kind: 'point', ...provenance, stageId, measurement: { kind, value: value(), method: r.text('method') } };
    case 'humidity': return { kind: 'point', ...provenance, stageId, measurement: { kind, value: value(), unit: '%', method: r.text('method') } };
    case 'acidity': return { kind: 'point', ...provenance, stageId, measurement: { kind, value: value(), method: r.text('method'), unit: r.text('unit') } };
    case 'feeding': return { kind: 'starter', event: kind, ...provenance, note: r.required('note') };
    case 'activity': return { kind: 'starter', event: kind, ...provenance, value: value(), method: r.text('method'), unit: r.text('unit') };
    case 'result': {
      const volume = (field: string) => {
        const value = r.nonNegative(`${field}.value`, true);
        return value === undefined ? undefined : { value, unit: r.required(`${field}.unit`) };
      };
      const before = volume('before'); const after = volume('after');
      const expansion = r.decimal('expansion.value');
      return { kind, ...provenance, stageId, elapsedMinutes: r.nonNegative('elapsedMinutes'),
        expansion: expansion === undefined ? undefined : { value: expansion, unit: r.required('expansion.unit'), basis: r.text('expansion.basis') },
        volumes: before || after ? { before, after } : undefined };
    }
    case 'assessment': {
      const judgment = r.choice('judgment', ['description', 'scale']);
      return { kind, ...provenance, resultId: parent(resultId, 'resultId'), judgment: judgment === 'description'
        ? { kind: judgment, text: r.required('judgment.value') }
        : { kind: judgment, value: r.required('judgment.value'), definition: r.text('definition') } };
    }
    case 'photo': return { kind, ...provenance, resultId: parent(resultId, 'resultId') };
  }
}

type SaveArgs = Parameters<typeof saveObservationAction>;
const unconfirmed = 'Nie potwierdzono zapisu.';
async function submitWithTimeout(args: SaveArgs) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([saveObservationAction(...args), new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 30_000); })]);
  } catch { return null; }
  finally { clearTimeout(timer); }
}

export default function BatchCapture({ workspace, kind, correction, refresh, setLocked, onCreate, onSaved }: {
  workspace: Batch | List; kind: Capture; correction?: Entry;
  refresh: (createdBatchId?: string) => Promise<Workspace | undefined>; setLocked: (locked: boolean) => void;
  onCreate: (batchId: string) => void; onSaved: (revisionId: string, revision: number) => void;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState<SaveArgs>();
  const [review, setReview] = useState<number | 'reload'>();
  const [error, setError] = useState<{ message: string; field?: string }>();
  const previous = correction?.fact;
  const [rows, setRows] = useState(previous?.kind === 'context' ? previous.flour?.length || 1 : 1);
  const [assessmentKind, setAssessmentKind] = useState(previous?.kind === 'assessment' ? previous.judgment.kind : 'description');
  const batch = workspace.kind === 'batch' ? workspace.dossier : undefined;
  const [baseRevision, setBaseRevision] = useState(batch?.head.revision);
  const [initialBatch] = useState(batch);

  function report(message: string, field?: string) {
    setError({ message, field });
    // Let React re-enable the fields and attach error descriptions before moving focus.
    requestAnimationFrame(() => {
      const control = field && formRef.current?.elements.namedItem(field);
      if (control instanceof HTMLElement) control.focus();
      else statusRef.current?.focus();
    });
  }

  async function reload() {
    const next = await refresh();
    const revision = next?.ok && next.kind === 'batch' ? next.dossier.head.revision : undefined;
    setReview(revision ?? 'reload');
    report(revision ? 'Odczytano aktualną wersję. Porównaj ją z formularzem; dane robocze nie zostały zmienione.'
      : 'Nie udało się odczytać aktualnej wersji. Spróbuj ponownie.');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || review) return;
    let args = retry;
    if (!args) {
      try {
        const form = new FormData(event.currentTarget);
        const read = reader(form);
        const fact = readFact(form, kind, rows, previous);
        const requestKey = crypto.randomUUID();
        const reason = correction ? read.required('reason') : undefined;
        if (fact.kind === 'photo' && batch && baseRevision !== undefined) {
          const control = event.currentTarget.elements.namedItem('photo');
          const file = control instanceof HTMLInputElement ? control.files?.[0] : undefined;
          if (!file || !file.size || file.size > 6 * 1024 * 1024) {
            throw new FieldError('photo', 'Wybierz zdjęcie JPEG lub PNG (do 6 MiB).');
          }
          const command: PhotoCommandInput = correction && reason ? { kind: 'correct', factId: correction.id, after: fact, reason,
            requestKey, expectedRevision: baseRevision }
            : { kind: 'append', fact, requestKey, expectedRevision: baseRevision };
          if (!photoCommandSchema.safeParse(command).success) throw new FieldError('photo', 'Sprawdź dane zdjęcia.');
          const upload = new FormData(); upload.set('photo', file);
          args = [{ batchId: batch.batchId, command }, upload];
        } else if (fact.kind !== 'photo') {
          let command: ObservationCommandInput;
          if (baseRevision !== undefined && correction && reason) command = { kind: 'correct', factId: correction.id, after: fact, reason,
            requestKey, expectedRevision: baseRevision };
          else if (baseRevision !== undefined && fact.kind !== 'context') command = { kind: 'append', fact, requestKey, expectedRevision: baseRevision };
          else if (!batch && fact.kind === 'context') command = { kind: 'create', context: fact, requestKey,
            publicationId: Number(read.required('publicationId')) };
          else return;
          if (!commandSchema.safeParse(command).success) throw new FieldError('occurredAt.local', 'Sprawdź dane formularza.');
          args = [{ batchId: batch?.batchId, command }];
        } else return;
      } catch (issue) {
        if (issue instanceof FieldError) report(issue.message, issue.field);
        else report('Nie udało się przygotować zapisu.');
        return;
      }
    }
    busy.current = true; setLocked(true); setPending(true); setError(undefined);
    let keepLocked = false;
    try {
      const result = await submitWithTimeout(args);
      if (!result || (!result.ok && result.code === 'unconfirmed')) {
        keepLocked = true;
        setRetry(args);
        report(`${unconfirmed} Ponów tę samą próbę bez zmiany danych.`);
        return;
      }
      setRetry(undefined);
      if (result.ok) {
        const next = await refresh(batch ? undefined : result.receipt.batchId);
        if (next?.ok && next.kind === 'batch') {
          if (batch) onSaved(result.receipt.revisionId, result.receipt.revision);
          else onCreate(result.receipt.batchId);
        }
        else if (!next) {
          keepLocked = true;
          setRetry(args);
          report('Nie udało się odczytać wersji po zapisie. Ponów tę samą próbę, aby sprawdzić potwierdzenie.');
        }
        return;
      }
      if (result.code === 'stale') { await reload(); return; }
      if (result.code === 'denied' || result.code === 'unavailable') await refresh();
      report(`${result.message}${result.factId ? ` Powiązany wpis: ${result.factId}.` : ''}`,
        result.code === 'invalid' && kind === 'photo' ? 'photo' : undefined);
    } finally {
      busy.current = false; setPending(false); setLocked(keepLocked);
    }
  }

  const field = (name: string, label: string, defaultValue?: string, props?: InputHTMLAttributes<HTMLInputElement>) => (
    <InputField name={name} id={`${id}-${name}`} label={label} defaultValue={defaultValue} maxLength={2000}
      aria-invalid={error?.field === name || undefined} aria-describedby={error?.field === name ? `${id}-error` : undefined} {...props} />
  );
  const select = (name: string, label: string, options: readonly Option[], defaultValue?: string, blank?: string) => (
    <div className={styles.select}><label htmlFor={`${id}-${name}`}>{label}</label>
      <select id={`${id}-${name}`} name={name} defaultValue={defaultValue ?? (blank ? '' : undefined)}
        aria-invalid={error?.field === name || undefined} aria-describedby={error?.field === name ? `${id}-error` : undefined}
        onChange={name === 'judgment' ? event => setAssessmentKind(event.target.value === 'scale' ? 'scale' : 'description') : undefined}>
        {blank && <option value="">{blank}</option>}{options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select></div>
  );
  const number = (name: string, label: string, initial?: string) => field(name, label, initial && localDecimal(initial), { inputMode: 'decimal', maxLength: 64 });
  const time = (name: string, label: string, initial?: Time) => <fieldset className={styles.fields}><legend>{label}</legend>
    {field(`${name}.local`, `Data i godzina — ${label}`, initial?.local, { type: 'datetime-local', step: 1 })}
    {field(`${name}.zone`, `Strefa czasowa — ${label}`, initial?.zone ?? 'Europe/Warsaw', { maxLength: 100 })}
    {field(`${name}.offset`, `Offset UTC — ${label}`, initial?.offset, { placeholder: 'np. +01:00', maxLength: 6 })}
  </fieldset>;
  const source = (name: string, initial?: Source) => <div className={styles.fields}>
    {select(`${name}.kind`, 'Rodzaj źródła', Object.entries(sources), initial?.kind)}
    {field(`${name}.reference`, 'Opis źródła', initial?.reference)}
  </div>;
  const quantity = (name: string, label: string, initial?: { value: string; unit?: string; basis?: string; source?: Source }, options?: { unit?: boolean; basis?: boolean; source?: boolean }) => (
    <fieldset className={styles.fields}><legend>{label}</legend>
      {number(`${name}.value`, `Wartość — ${label}`, initial?.value)}
      {options?.unit && field(`${name}.unit`, 'Jednostka (np. L lub mL)', initial?.unit)}
      {options?.basis && field(`${name}.basis`, 'Podstawa odniesienia (jeśli znana)', initial?.basis)}
      {options?.source && source(`${name}.source`, initial?.source)}
    </fieldset>
  );
  const context = previous?.kind === 'context' ? previous : undefined;
  const reading = previous?.kind === 'point' ? previous.measurement : undefined;
  const result = previous?.kind === 'result' ? previous : undefined;
  const judgment = previous?.kind === 'assessment' ? previous.judgment : undefined;
  const activity = previous?.kind === 'starter' && previous.event === 'activity' ? previous : undefined;
  // Keep the original choices mounted during stale review so a select never silently changes submitted input.
  const stageOptions: Option[] = (initialBatch?.stages ?? []).filter(stage => kind !== 'stage-end' || (stage.fact.start && !stage.end))
    .map(stage => [stage.id, `${stageNames[stage.fact.stageKind]} — ${stage.fact.start?.local.replace('T', ' ') ?? stage.id}`]);
  const resultOptions: Option[] = (initialBatch?.results ?? []).filter(entry => kind === 'assessment' ? !entry.assessment : !entry.photo)
    .map(entry => [entry.id, `Wynik — ${entry.fact.occurredAt.local.replace('T', ' ')}`]);
  const needsStage = ['stage-end', 'temperature', 'pH', 'humidity', 'acidity', 'gap', 'result'].includes(kind);
  const needsResult = kind === 'photo' || kind === 'assessment';

  return <form ref={formRef} onSubmit={submit} noValidate aria-busy={pending} className={styles.form}>
    <fieldset className={styles.form} disabled={pending || Boolean(retry)}><legend>{correction ? `Korekta: ${labels[kind]}` : labels[kind]}</legend>
      {correction && field('reason', 'Powód korekty')}
      {workspace.kind === 'list' && select('publicationId', 'Publikacja receptury', workspace.publications.map(pub => [String(pub.id), `${pub.name} (${pub.versionKey})`]), undefined, 'Wybierz publikację')}
      {correction && previous && ('stageId' in previous || 'resultId' in previous) && <p>Powiązanie pozostaje bez zmian.</p>}
      {!correction && needsStage && select('stageId', 'Powiązany etap', stageOptions, undefined,
        kind === 'gap' || kind === 'stage-end' ? 'Wybierz etap' : 'Bez powiązania')}
      {!correction && needsResult && select('resultId', 'Powiązany wynik', resultOptions, undefined, 'Wybierz wynik')}
      {time('occurredAt', kind === 'stage-end' ? 'Koniec etapu' : kind === 'gap' ? 'Początek luki' :
          ['temperature', 'pH', 'humidity', 'acidity'].includes(kind) ? 'Czas pomiaru' : 'Czas obserwacji', previous?.occurredAt)}
      <fieldset><legend>Źródło obserwacji</legend>{source('source', previous?.source)}</fieldset>
      {kind === 'context' && <>
        {Array.from({ length: rows }, (_, index) => <fieldset key={index}><legend>Mąka {index + 1} (opcjonalnie)</legend>
          {field(`flour.${index}.value`, 'Rodzaj mąki', context?.flour?.[index]?.value)}
          {source(`flour.${index}.source`, context?.flour?.[index]?.source)}
        </fieldset>)}
        <Button type="button" disabled={rows >= 100} onClick={() => setRows(rows + 1)}>Dodaj pozycję mąki</Button>
        {quantity('hydration', 'Hydracja (%)', context?.hydration, { basis: true, source: true })}
        {quantity('inoculum', 'Udział zakwasu (%)', context?.inoculum, { basis: true, source: true })}
        {quantity('salt', 'Sól (%)', context?.salt?.unit === '%' ? context.salt : undefined, { basis: true, source: true })}
        {quantity('saltMass', 'Sól (g)', context?.salt?.unit === 'g' ? context.salt : undefined, { source: true })}
      </>}
      {kind === 'stage' && <>{select('stageKind', 'Rodzaj etapu', Object.entries(stageNames), previous?.kind === 'stage' ? previous.stageKind : undefined)}
        {time('start', 'Początek etapu (jeśli znany)', previous?.kind === 'stage' ? previous.start : undefined)}</>}
      {kind === 'gap' && time('until', 'Koniec luki', previous?.kind === 'gap' ? previous.until : undefined)}
      {kind === 'temperature' && <>
        {number('value', 'Wartość temperatury', reading?.value)}
        {select('location', 'Miejsce pomiaru', Object.entries(locations), reading?.kind === 'temperature' ? reading.location : undefined, 'Wybierz miejsce')}
        {select('unit', 'Jednostka temperatury', [['°C', '°C']], reading?.kind === 'temperature' ? reading.unit ?? '' : '°C', 'Nieznana jednostka')}
      </>}
      {(kind === 'pH' || kind === 'humidity' || kind === 'acidity' || kind === 'activity') && <>
        {number('value', kind === 'humidity' ? 'Wilgotność (%)' : `Wartość — ${labels[kind]}`, reading?.value ?? activity?.value)}
        {field('method', 'Metoda (jeśli znana)', (reading && 'method' in reading ? reading.method : undefined) ?? activity?.method)}
        {(kind === 'acidity' || kind === 'activity') && field('unit', 'Jednostka (jeśli znana)', reading?.kind === 'acidity' ? reading.unit : activity?.unit)}
      </>}
      {kind === 'feeding' && field('note', 'Opis dokarmienia', previous?.kind === 'starter' && previous.event === 'feeding' ? previous.note : undefined)}
      {kind === 'result' && <>
        {number('elapsedMinutes', 'Rzeczywisty czas (min)', result?.elapsedMinutes)}
        {quantity('expansion', 'Ekspansja', result?.expansion, { unit: true, basis: true })}
        {quantity('before', 'Objętość początkowa', result?.volumes?.before, { unit: true })}
        {quantity('after', 'Objętość końcowa', result?.volumes?.after, { unit: true })}
      </>}
      {kind === 'assessment' && <>
        {select('judgment', 'Rodzaj oceny', [['description', 'Opis'], ['scale', 'Wynik według skali']], judgment?.kind)}
        {field('judgment.value', 'Treść oceny', judgment?.kind === 'description' ? judgment.text : judgment?.value)}
        {assessmentKind === 'scale' && field('definition', 'Definicja skali lub gotowości (jeśli znana)', judgment?.kind === 'scale' ? judgment.definition : undefined)}
      </>}
      {kind === 'photo' && <>{field('photo', 'Plik ze zdjęciem miękiszu', undefined, { type: 'file', accept: 'image/jpeg,image/png' })}
        <p>JPEG lub PNG do 6 MiB. Tylko wypiek — bez osób i danych umożliwiających identyfikację.</p></>}
    </fieldset>
    {error && <p role="alert" tabIndex={-1} ref={statusRef} id={`${id}-error`}>{error.message}</p>}
    {review === 'reload' && <Button type="button" disabled={pending} onClick={async () => {
      setPending(true); setLocked(true);
      try { await reload(); } finally { setPending(false); setLocked(false); }
    }}>Odczytaj aktualną wersję</Button>}
    {typeof review === 'number' && <Button type="button" onClick={() => {
      setBaseRevision(review); setReview(undefined); setError(undefined);
    }}>Sprawdzono aktualną wersję — wróć do edycji</Button>}
    <Button type="submit" disabled={pending || Boolean(review)}>{pending ? 'Zapisywanie…' : retry ? 'Ponów ten sam zapis' : correction ? 'Zapisz korektę' : 'Zapisz'}</Button>
  </form>;
}
