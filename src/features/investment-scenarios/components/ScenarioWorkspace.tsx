'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMachine } from '@xstate/react';
import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import Button from '@/components/Button';
import { scenarioMachine } from '../scenarioMachine';
import { loadWorkspaceAction, saveScenarioAction, runScenarioAction } from '../scenario.actions';
import { scenarioFixture, weeklyFixture } from '../reference';
import { scenarioSchema } from '../schema';
import { versionedScenarioSchema } from '../versioned';
import { upgradeScenario } from '../upgrade';
import { ScenarioWeekInputs } from './ScenarioWeekInputs';
import { newGrowthDraft, ScenarioGrowthInputs, growthLabels } from './ScenarioGrowthInputs';
import { ENGINE_V3, type ScenarioGrowthInput, type SavedGrowthInput } from '../schema-growth';
import { ScenarioGrowthReport } from './ScenarioGrowthReport';
import { ScenarioInputs, type FormValue, type PublicationOption } from './ScenarioInputs';
import { ScenarioReport } from './ScenarioReport';
import { ScenarioComparison } from './ScenarioComparison';
import styles from './ScenarioWorkspace.module.css';
import { validationMessage } from '../validation';

type WorkspaceData = Extract<Awaited<ReturnType<typeof loadWorkspaceAction>>, { ok: true }>;
const messages: Record<string, string> = { loading: 'Pobieranie danych…', empty: 'Brak zapisanej wersji.', draft: 'Nowy wariant — niezapisany.', changed: 'Niezapisane zmiany. Raport nadal dotyczy poprzedniej wersji.', saving: 'Zapisywanie — oczekiwanie na potwierdzenie…', saved: 'Wersja zapisana. Możesz uruchomić ocenę.', running: 'Obliczanie i zapisywanie przebiegu…', result: 'Przebieg zapisany.', loggingOut: 'Wylogowywanie — oczekiwanie na potwierdzenie…', denied: 'Brak dostępu.', error: 'Nie potwierdzono odczytu danych.' };
export default function ScenarioWorkspace({ scenarioKey, initial }: { scenarioKey: string | null; initial?: Awaited<ReturnType<typeof loadWorkspaceAction>> }) {
  const [state, send] = useMachine(scenarioMachine);
  const [draft, setDraft] = useState<FormValue>(null);
  const [revision, setRevision] = useState<WorkspaceData['revision']>(null);
  const [run, setRun] = useState<(NonNullable<WorkspaceData['run']> & { revisionId: number }) | null>(null);
  const [publications, setPublications] = useState<PublicationOption[]>([]);
  const [scenarios, setScenarios] = useState<WorkspaceData['scenarios']>([]);
  const [revisions, setRevisions] = useState<WorkspaceData['revisions']>([]);
  const [error, setError] = useState('');
  const [revealPath, setRevealPath] = useState('');
  const [fields, setFields] = useState<{ path: string; message: string }[]>([]);
  const [comparisonMode, setComparisonMode] = useState<2 | 3>(2);
  const errorSummary = useRef<HTMLElement>(null);
  const key = useRef(scenarioKey ?? crypto.randomUUID());
  const generation = useRef(0); const saveKey = useRef<string | null>(null); const runKey = useRef<string | null>(null);
  const initialData = useRef(initial);
  const logoutPending = useRef(false);
  const current = String(state.value); const busy = ['loading', 'saving', 'running'].includes(current);
  const clear = useCallback(() => { generation.current++; setDraft(null); setRevision(null); setRun(null); setPublications([]); setScenarios([]); setRevisions([]); saveKey.current = null; runKey.current = null; }, []);
  const fail = useCallback((result: { category: string; message: string; fields: { path: string; message: string }[] }) => {
    setError(result.message); setFields(result.fields);
    if (result.category === 'denied') { clear(); send({ type: 'DENIED' }); } else send({ type: 'FAILED' });
  }, [clear, send]);
  const comparisonDenied = useCallback(() => { clear(); send({ type: 'DENIED' }); }, [clear, send]);
  const load = useCallback(async (revisionId: number | null = null) => {
    if (logoutPending.current) return;
    const request = ++generation.current; send({ type: 'LOAD' }); setError('');
    try {
      const preloaded = initialData.current; initialData.current = undefined;
      const data = preloaded ?? await loadWorkspaceAction(revisionId === null ? scenarioKey : key.current, revisionId);
      if (generation.current !== request) return;
      if (!data.ok) { fail(data); return; }
      setPublications(data.publications); setScenarios(data.scenarios); setRevisions(data.revisions ?? []); setRevision(data.revision);
      setRun(data.run && data.revision ? { ...data.run, revisionId: data.revision.id } : null);
      saveKey.current = null; runKey.current = null;
      setDraft(data.revision ? structuredClone(data.revision.saved.input) : null);
      setComparisonMode(data.revision?.saved.input.schemaVersion === 3 ? 3 : 2);
      send({ type: data.revision ? 'LOADED' : 'EMPTY' });
    } catch { if (request === generation.current) fail({ category: 'source', message: 'Błąd połączenia. Nie potwierdzono odczytu.', fields: [] }); }
  }, [scenarioKey, send, fail]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);
  useEffect(() => { if (error) errorSummary.current?.focus(); }, [error, fields]);
  function edit(value: FormValue) { setDraft(value); setFields([]); setError(''); setRevealPath(''); saveKey.current = null; send({ type: 'EDIT' }); }
  function createGrowth(copy = false) {
    const savedWeek = revision?.saved.input;
    const week = copy && savedWeek?.schemaVersion === 2 ? savedWeek : weeklyFixture(publications[0].id, (publications[1] ?? publications[0]).id);
    generation.current++; key.current = crypto.randomUUID();
    setRevision(null); setRun(null); setRevisions([]); runKey.current = null;
    setComparisonMode(3); edit(newGrowthDraft(week));
  }
  function cloneVariant() {
    generation.current++; key.current = crypto.randomUUID();
    setRevision(null); setRun(null); setRevisions([]); runKey.current = null;
    edit(JSON.parse(JSON.stringify(draft)));
  }
  async function save() {
    if (busy || !['draft', 'changed'].includes(current)) return;
    const parsed = versionedScenarioSchema.safeParse(draft);
    if (!parsed.success) { setError('Popraw wskazane dane. Nie zapisano nowej wersji.'); setFields(parsed.error.issues.map(issue => ({ path: `input.${issue.path.join('.')}`, message: validationMessage(issue) }))); return; }
    saveKey.current ??= crypto.randomUUID(); const request = ++generation.current; send({ type: 'SAVE' }); setError('');
    try {
      const result = await saveScenarioAction({ scenarioKey: key.current, requestKey: saveKey.current, expectedRevision: revision?.number ?? 0, input: parsed.data });
      if (request !== generation.current) return;
      if (!result.ok) { fail(result); return; }
      setRevision(result.revision);
      setRevisions(previous => [{ id: result.revision.id, number: result.revision.number }, ...previous.filter(revision => revision.id !== result.revision.id)]);
      setScenarios(previous => [{ key: key.current, name: result.revision.saved.input.name }, ...previous.filter(scenario => scenario.key !== key.current)]);
      runKey.current = null; saveKey.current = null; send({ type: 'SAVED' });
    } catch { if (request === generation.current) fail({ category: 'persistence', message: 'Nie otrzymano potwierdzenia. Ponów zapis z tym samym kluczem.', fields: [] }); }
  }
  async function evaluate() {
    if (!revision) return;
    runKey.current ??= crypto.randomUUID(); const request = ++generation.current; send({ type: 'RUN' }); setError('');
    try {
      const result = await runScenarioAction({ revisionId: revision.id, requestKey: runKey.current });
      if (request !== generation.current) return;
      if (!result.ok) { fail(result); return; }
      setRun({ ...result.run, revisionId: revision.id, revisionNumber: revision.number }); send({ type: 'RESULT' });
    } catch { if (request === generation.current) fail({ category: 'persistence', message: 'Nie potwierdzono przebiegu. Ponów operację.', fields: [] }); }
  }
  function focusField(path: string) {
    setRevealPath(path);
    requestAnimationFrame(() => {
    const parts = path.split('.');
    let element: HTMLElement | null = null;
    while (parts.length && !element) { element = document.getElementById(`input-${parts.join('.')}`); parts.pop(); }
    if (!element) return;
    let ancestor: HTMLElement | null = element;
    while (ancestor) { if (ancestor instanceof HTMLDetailsElement) ancestor.open = true; ancestor = ancestor.parentElement; }
    const target = element instanceof HTMLDetailsElement ? element.querySelector('summary') ?? element : element;
    target.scrollIntoView?.({ block: 'center' }); target.focus();
    });
  }
  async function logout() {
    if (logoutPending.current) return;
    logoutPending.current = true;
    clear(); send({ type: 'LOGOUT' }); setError('');
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Unconfirmed logout');
      clear(); send({ type: 'LOGGED_OUT' });
    } catch {
      clear(); setError('Dane usunięto z widoku, ale serwer nie potwierdził wylogowania. Sprawdź połączenie i ponów wylogowanie w panelu konta.'); send({ type: 'LOGOUT_FAILED' });
    } finally { logoutPending.current = false; }
  }
  const growth = draft && typeof draft === 'object' && !Array.isArray(draft) && draft.schemaVersion === 3 ? draft as ScenarioGrowthInput : null;
  const unsaved = ['changed', 'draft', 'saving'].includes(current);
  const priorRun = unsaved || revision?.number !== run?.revisionNumber;
  return <PageLayout title="Scenariusze inwestycyjne"><div className={styles.workspace}>
    <p>{growth ? 'Hipotetyczny wariant działającej piekarni. Ocena dotyczy podanego harmonogramu i źródeł, nie potwierdza popytu.' : 'Hipotetyczny wariant przed najmem i zakupem wyposażenia. Wynik dnia nie potwierdza popytu, miesięcznego dochodu ani zwrotu.'}</p>
    <p role="status" aria-live="polite">{messages[current]}</p>
    {error && <section role="alert" tabIndex={-1} ref={errorSummary}><p>{error}</p>{fields.length > 0 && <ul>{fields.map((field, index) => <li key={index}><a href={`#input-${field.path}`} onClick={event => { event.preventDefault(); focusField(field.path); }}>{growth ? field.path.split('.').slice(1).map(part => growthLabels[part] ?? (/^\d+$/.test(part) ? Number(part) + 1 : part)).join(' / ') : field.path}: {field.message}</a></li>)}</ul>}</section>}
    {['denied', 'error'].includes(current) && <><p><Link href="/recipes">Zaloguj się w katalogu receptur</Link>, następnie <Link href="/investment-scenarios">wróć do scenariuszy</Link>.</p><Button onClick={() => void load()}>Ponów odczyt</Button></>}
    {!['denied', 'loading', 'loggingOut', 'error'].includes(current) && <>
      <nav aria-label="Zapisane warianty"><h3>Zapisane warianty</h3>{!scenarios.length && <p>Nie zapisano jeszcze żadnego wariantu.</p>}<ul>{scenarios.map(scenario => <li key={scenario.key}><Link href={`/investment-scenarios/${encodeURIComponent(scenario.key)}`}>{scenario.name}</Link></li>)}</ul></nav>
       {!draft && <section><h3>Nowy wariant</h3><p>Szablon A20/B12 zawiera wyraźnie oznaczone założenia syntetyczne. Zastąp je własnymi źródłami i wybierz właściwe publikacje.</p><div className={styles.commands}><Button disabled={publications.length === 0} onClick={() => edit(scenarioFixture(publications[0].id, (publications[1] ?? publications[0]).id) as FormValue)}>Utwórz wariant odniesienia</Button><Button disabled={publications.length === 0} onClick={() => edit(weeklyFixture(publications[0].id, (publications[1] ?? publications[0]).id))}>Utwórz syntetyczny tydzień MVP-2</Button><Button disabled={publications.length === 0} onClick={() => createGrowth()}>Nowy wariant rozwoju</Button></div>{!publications.length && <p>Brak dostępnych publikacji. Najpierw opublikuj recepturę w panelu redakcyjnym.</p>}</section>}
      {draft && <><div className={styles.commands}><Button disabled={busy || !['draft', 'changed'].includes(current)} onClick={() => void save()}>Zapisz nową wersję</Button><Button disabled={busy || !['saved', 'result'].includes(current)} onClick={() => void evaluate()}>Uruchom zapisaną wersję {revision?.number}</Button><Button disabled={busy} onClick={cloneVariant}>Utwórz odrębny wariant z bieżących wejść</Button></div>
         {draft && typeof draft === 'object' && !Array.isArray(draft) && draft.schemaVersion === 1 && <Button disabled={busy} onClick={() => edit(upgradeScenario(scenarioSchema.parse(draft)))}>Rozszerz do tygodnia MVP-2</Button>}
         {revision?.saved.input.schemaVersion === 2 && <Button disabled={busy} onClick={() => createGrowth(true)}>Nowy wariant rozwoju z zapisanego tygodnia</Button>}
        {revisions.length > 0 && <label htmlFor="scenario-revision">Otwórz zapisaną wersję (zastępuje niezapisany formularz)<select id="scenario-revision" disabled={busy} value={revision?.id ?? ''} onChange={event => void load(Number(event.target.value))}>{revisions.map(revision => <option key={revision.id} value={revision.id}>Wersja {revision.number}</option>)}</select></label>}
        {revision && <p>Potwierdzona wersja {revision.number} · <Link href={`/investment-scenarios/${encodeURIComponent(key.current)}`}>Otwórz zapisany wariant</Link> · podpis <code className={styles.fingerprint}>{revision.fingerprint}</code></p>}
         <form id="scenario-inputs" onSubmit={event => { event.preventDefault(); void save(); }}><fieldset disabled={busy}><legend>Źródłowe parametry</legend>{growth ? <ScenarioGrowthInputs value={growth} onChange={edit} publications={publications} revealPath={revealPath} errors={fields} /> : typeof draft === 'object' && !Array.isArray(draft) && draft.schemaVersion === 2 ? <ScenarioWeekInputs value={draft} onChange={edit} publications={publications} revealPath={revealPath} /> : <ScenarioInputs value={draft} onChange={edit} publications={publications} revealPath={revealPath} />}</fieldset></form>
      </>}
        {run && (run.report.engineVersion === ENGINE_V3 ? run.input.input.schemaVersion === 3 && <ScenarioGrowthReport report={run.report} input={run.input as SavedGrowthInput} runId={run.id} revisionNumber={run.revisionNumber} unsaved={unsaved} changed={priorRun} /> : <ScenarioReport report={run.report} input={run.input} runId={run.id} revisionNumber={run.revisionNumber} unsaved={unsaved} changed={priorRun} />)}
        {run && <p><Link prefetch={false} href={`/kopiec-intelligence?${new URLSearchParams({ scenario: key.current, revision: String(run.revisionId), run: String(run.id) })}`}>
          Sprawdź założenie w Kopiec Intelligence · wersja {run.revisionNumber}, przebieg {run.id}
        </Link></p>}
       <label className={styles.selectLabel} htmlFor="comparison-mode">Tryb porównania<select id="comparison-mode" value={comparisonMode} onChange={event => setComparisonMode(event.target.value === '3' ? 3 : 2)}><option value="2">Otwarcie (MVP-2)</option><option value="3">Rozwój piekarni</option></select></label>
       <ScenarioComparison key={comparisonMode} inputVersion={comparisonMode} revisionId={revision?.saved.input.schemaVersion === comparisonMode ? revision.id : undefined} onDenied={comparisonDenied} />
      <Button onClick={() => void logout()}>Wyloguj i usuń dane z widoku</Button>
    </>}
  </div></PageLayout>;
}
