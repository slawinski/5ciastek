'use client';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import { loadComparisonAction, listComparisonOptionsAction, prepareComparisonAction, saveComparisonAction, observeComparisonAction } from '../comparison.actions';
import { projectComparison, projectGrowthComparison, type ComparisonRun, type PinnedRun, type PinnedGrowthRun } from '../comparison';
import { growthObservationSchema, rangeMetrics } from '../../economics-investment/growth';
import { ENGINE_V3, growthCaseLabels, type GrowthCase } from '../schema-growth';
import { InputField } from '@/components/InputField';
import { growthFamilies, growthLabels } from './ScenarioGrowthInputs';
import { amountText, GrowthBasis, GrowthDetails, GrowthMetricValue, GrowthQualification, localDate, localPeriod, metricLabels, periodTitle, ScenarioGrowthReport } from './ScenarioGrowthReport';
import { ScenarioReport } from './ScenarioReport';
import styles from './ScenarioWorkspace.module.css';

type Options = Extract<Awaited<ReturnType<typeof listComparisonOptionsAction>>, { ok: true }>;
type Initial = Awaited<ReturnType<typeof loadComparisonAction>>;
type Observation = Parameters<typeof observeComparisonAction>[0]['observation'];
type ObservationResult = Extract<Awaited<ReturnType<typeof observeComparisonAction>>, { ok: true }>['result'];
const emptyOptions: Options = { ok: true, revisions: [], comparisons: [] };
const changes = { added: 'Dodano', removed: 'Usunięto', changed: 'Zmieniono', provenance: 'Zmiana wyłącznie źródła lub kontekstu' };
const pathLabels: Record<string, string> = { products: 'Produkty', price: 'Cena', unitCost: 'Koszt jednostkowy', lossPercent: 'Straty', resources: 'Zasoby', capacity: 'Pojemność / obsada', availability: 'Dostępność', hoursPerDay: 'Godziny dziennie', daysPerWeek: 'Dni w tygodniu', operations: 'Operacje', duration: 'Czas', batches: 'Partie', target: 'Ilość', finance: 'Finanse', costs: 'Koszty', rate: 'Stawka', month: 'Miesiąc', investment: 'Nakład', publications: 'Publikacje', lots: 'Zapasy', movements: 'Ruchy', name: 'Nazwa', period: 'Okres', input: 'Wejścia' };

/** Selection mode lives inside the protected workspace; pinned mode owns its logout. */
export function ScenarioComparison({ comparisonKey, revisionId, initial, onDenied, inputVersion = 2 }: { comparisonKey?: string; revisionId?: number; initial?: Initial; onDenied?: () => void; inputVersion?: 2 | 3 }) {
  const [options, setOptions] = useState(emptyOptions);
  const [selectedRevision, setSelectedRevision] = useState(revisionId ?? 0);
  const [runs, setRuns] = useState<ComparisonRun[]>([]);
  const [observation, setObservation] = useState<ObservationResult | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [status, setStatus] = useState('Pobieranie porównań…');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [denied, setDenied] = useState(false);
  const generation = useRef(0); const logoutPending = useRef(false); const initialData = useRef(initial);
  const runCommand = useRef<{ revisionId: number; requestKey: string } | null>(null);
  const saveCommand = useRef<{ comparisonKey: string; requestKey: string; runIds: number[] } | null>(null);
  const errorSummary = useRef<HTMLParagraphElement>(null);
  const clear = useCallback(() => { generation.current++; setRuns([]); setOptions(emptyOptions); setSavedKey(null); setObservation(null); runCommand.current = null; saveCommand.current = null; }, []);
  const fail = useCallback((result: { category: string; message: string }) => {
    setError(result.message);
    if (result.category === 'denied') { clear(); setBusy(false); setDenied(true); setStatus('Brak dostępu.'); onDenied?.(); }
    else setStatus('Nie potwierdzono operacji.');
  }, [clear, onDenied]);
  const load = useCallback(async () => {
    if (logoutPending.current) return;
    const request = ++generation.current; setBusy(true); setError('');
    try {
      if (comparisonKey) {
        const preloaded = initialData.current; initialData.current = undefined;
        const result = preloaded ?? await loadComparisonAction(comparisonKey);
        if (request !== generation.current) return;
        if (!result.ok) { fail(result); return; }
        setObservation(null);
        setRuns(result.comparison.runs); setSavedKey(result.comparison.comparisonKey); setStatus('Odczytano dokładnie zapisane przebiegi.');
      } else {
        const result = await listComparisonOptionsAction(inputVersion);
        if (request !== generation.current) return;
        if (!result.ok) { fail(result); return; }
        setOptions(result); setSelectedRevision(revisionId ?? result.revisions[0]?.id ?? 0); setStatus('Wybierz zapisane wersje i przelicz każdą przed dodaniem.');
      }
      setDenied(false);
    } catch { if (request === generation.current) fail({ category: 'source', message: 'Nie potwierdzono odczytu porównania.' }); }
    finally { if (request === generation.current) setBusy(false); }
  }, [comparisonKey, inputVersion, revisionId, fail]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);
  useEffect(() => { if (error) errorSummary.current?.focus(); }, [error]);
  async function select() {
    if (!selectedRevision || busy) return;
    if (runCommand.current?.revisionId !== selectedRevision) runCommand.current = { revisionId: selectedRevision, requestKey: crypto.randomUUID() };
    const request = ++generation.current; setBusy(true); setError(''); setStatus('Przeliczanie i oczekiwanie na potwierdzenie przebiegu…');
    try {
      const result = await prepareComparisonAction(runCommand.current);
      if (request !== generation.current) return;
      if (!result.ok) { fail(result); return; }
      const run = result.run;
      if (run.engineVersion !== (inputVersion === 3 ? ENGINE_V3 : 'investment-scenario/2')) { fail({ category: 'source', message: 'Wybierz zapisaną wersję z tego samego trybu.' }); return; }
      setRuns(previous => [...previous.filter(row => row.scenarioKey !== run.scenarioKey), run]);
      saveCommand.current = null; setSavedKey(null); runCommand.current = null; setStatus('Przebieg potwierdzony i wybrany.');
    } catch { if (request === generation.current) fail({ category: 'persistence', message: 'Nie potwierdzono przebiegu. Ponów przeliczenie z tym samym kluczem.' }); }
    finally { if (request === generation.current) setBusy(false); }
  }
  async function save() {
    if (runs.length < 2 || busy) return;
    saveCommand.current ??= { comparisonKey: crypto.randomUUID(), requestKey: crypto.randomUUID(), runIds: runs.map(run => run.runId) };
    const request = ++generation.current; setBusy(true); setError(''); setStatus('Zapisywanie porównania — oczekiwanie na potwierdzenie…');
    try {
      const result = await saveComparisonAction(saveCommand.current);
      if (request !== generation.current) return;
      if (!result.ok) { fail(result); return; }
      setSavedKey(result.comparisonKey); setStatus('Porównanie zapisane.');
    } catch { if (request === generation.current) fail({ category: 'persistence', message: 'Nie potwierdzono zapisu porównania. Zachowano wybór i klucz ponowienia.' }); }
    finally { if (request === generation.current) setBusy(false); }
  }
  async function observe(runId: number, observation: Observation) {
    if (!comparisonKey || busy || denied || logoutPending.current) return;
    const request = ++generation.current; setBusy(true); setError(''); setObservation(null);
    try {
      const response = await observeComparisonAction({ comparisonKey, runId, observation });
      if (request !== generation.current) return;
      if (!response.ok) { fail(response); return; }
      setObservation(response.result);
    } catch { if (request === generation.current) fail({ category: 'source', message: 'Nie potwierdzono porównania z obserwacją.' }); }
    finally { if (request === generation.current) setBusy(false); }
  }
  async function logout() {
    if (logoutPending.current) return;
    logoutPending.current = true; clear(); setDenied(true); setError(''); setStatus('Wylogowywanie…');
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Unconfirmed logout');
      clear(); setStatus('Brak dostępu.');
    } catch { clear(); setStatus('Brak dostępu.'); setError('Dane usunięto z widoku, ale serwer nie potwierdził wylogowania. Ponów w panelu konta.'); }
    finally { logoutPending.current = false; setBusy(false); }
  }
  const growth = comparisonKey ? runs[0]?.engineVersion === ENGINE_V3 : inputVersion === 3;
  const growthRuns = runs.filter(row => row.engineVersion === ENGINE_V3);
  const openingRuns = runs.filter(row => row.engineVersion === 'investment-scenario/2');
  return <section className={styles.workspace} aria-label="Porównania zapisanych wariantów">
    <h2>{growth ? 'Porównanie wariantów rozwoju' : 'Porównanie wariantów MVP-2'}</h2>
    <p role={comparisonKey ? 'status' : undefined} aria-live="polite">{status}</p>
    {error && <p role="alert" tabIndex={-1} ref={errorSummary}>{error}</p>}
    {denied ? <p><Link href="/recipes">Zaloguj się kontem właściciela</Link></p> : <>
      {!comparisonKey && <>
        <p>Każdy wybór tworzy potwierdzony przebieg wspólnego silnika. Braki danych nie wykluczają wariantu. Kolejność wyboru zostaje zapisana; pierwszy wariant jest podstawą różnic.</p>
        <label className={styles.selectLabel} htmlFor="comparison-revision">Zapisana wersja do porównania<select id="comparison-revision" disabled={busy} value={selectedRevision} onChange={event => { setSelectedRevision(Number(event.target.value)); runCommand.current = null; }}>{!options.revisions.length && <option value={0}>{growth ? 'Brak zapisanych wersji rozwoju' : 'Brak zapisanych wersji MVP-2'}</option>}{options.revisions.map(row => <option key={row.id} value={row.id}>{row.name} · wersja {row.number} · {row.scenarioKey}</option>)}</select></label>
        <div className={styles.commands}><Button disabled={busy || !selectedRevision} onClick={() => void select()}>Przelicz i dodaj do porównania</Button><Button disabled={busy} onClick={() => void load()}>Odśwież zapisane wersje</Button></div>
        <ol className={styles.differences}>{runs.map(run => <li key={run.scenarioKey}>Wybrano: {growth ? run.body.input.input.name : run.scenarioKey} · wersja {run.revisionNumber} · przebieg {run.runId} <Button disabled={busy} onClick={() => { setRuns(previous => previous.filter(row => row.runId !== run.runId)); saveCommand.current = null; setSavedKey(null); }}>Usuń z porównania: {growth ? run.body.input.input.name : run.scenarioKey}</Button></li>)}</ol>
        <Button disabled={busy || runs.length < 2 || !!savedKey} onClick={() => void save()}>Zapisz niezmienne porównanie</Button>
        {runs.length < 2 && <p>Potrzebne są co najmniej dwa różne zapisane warianty.</p>}
        <nav aria-label="Zapisane porównania"><ul>{options.comparisons.map(row => <li key={row.key}><Link href={`/investment-scenarios/comparisons/${row.key}`}>Porównanie z {new Date(row.createdAt).toLocaleString('pl-PL')}</Link></li>)}</ul></nav>
      </>}
      {savedKey && <p><Link href={`/investment-scenarios/comparisons/${savedKey}`}>Otwórz zapisane porównanie</Link> · To niezmienny wybór, nie najnowsze wersje wariantów.</p>}
      {runs.length >= 2 && (growth && growthRuns.length === runs.length ? <><GrowthProjection runs={growthRuns} />{comparisonKey && <GrowthObservationForm runs={growthRuns} busy={busy} result={observation} onSubmit={observe} onEdit={() => setObservation(null)} />}</> : !growth && openingRuns.length === runs.length ? <ComparisonProjection runs={openingRuns} /> : null)}
    </>}
    {comparisonKey && <><Button disabled={busy || logoutPending.current} onClick={() => void load()}>Ponów odczyt porównania</Button><Button onClick={() => void logout()}>Wyloguj i usuń dane z widoku</Button></>}
  </section>;
}
function ComparisonProjection({ runs }: { runs: PinnedRun[] }) {
  const projection = projectComparison(runs);
  return <>
    <h3>Wyniki i odrębne kwalifikacje</h3><p>Nie odejmujemy różnych okresów, jednostek ani podstaw. Brak danych nie oznacza zera. Różnica liczbowa, gdy uprawniona, oznacza drugi wariant minus pierwszy.</p>
    <div className={styles.comparisonGrid}>{projection.variants.map(run => <section className={styles.report} key={run.runId}><h4>{run.body.input.input.name}</h4><p>Wariant {run.scenarioKey} · wersja {run.revisionNumber} (ID {run.revisionId}) · przebieg {run.runId} · {run.engineVersion}</p><p className={styles.fingerprint}>Podpis wejść: {run.fingerprint}</p><ul>{run.labor.map(role => <li key={role.id}>{role.name}: wymagane (znany nakład) {role.requiredHours} h / dostępne {role.availableHours ?? 'brak danych'} h. Nakład i dostępność są odrębne.</li>)}</ul><ComparisonQualifications run={run} /></section>)}</div>
    <dl className={styles.totals}>{projection.metrics.map(row => <div key={row.id}><dt>{row.label}</dt><dd>{row.values.map((value, index) => <p key={index}>{runs[index].scenarioKey}: {value.value ?? 'brak danych'} {value.unit} · {value.period} · {value.basis} · {value.qualified ? 'wartość wyznaczona' : 'niezweryfikowane'}</p>)}{row.comparable ? row.delta !== null ? `Różnica: ${row.delta} ${row.values[0].unit}` : 'Wspólna podstawa; wartości pokazano osobno.' : 'Nieporównywalne liczbowo — różna podstawa lub brak kwalifikacji.'}</dd></div>)}</dl>
    <h3>Różnice wejść i źródeł</h3>{!projection.differences.length && <p>Brak różnic w zapisanych wejściach i źródłach.</p>}
    <ul className={styles.differences}>{projection.differences.map(row => <li key={row.path}><strong>{changes[row.kind]} · {row.path.split('.').map(part => pathLabels[part.replace(/\[.*\]/, '')] ?? part).join(' / ')}</strong><code className={styles.fingerprint}>{row.path}</code><dl>{row.values.map((value, index) => <div key={index}><dt>{runs[index].scenarioKey}</dt><dd className={styles.snapshot}>{evidenceText(value)}</dd></div>)}</dl></li>)}</ul>
    {runs.map(run => <details key={run.runId}><summary>Pełny zapisany raport: {run.scenarioKey} · przebieg {run.runId}</summary><ScenarioReport report={run.body.output} input={run.body.input} revisionNumber={run.revisionNumber} runId={run.runId} changed={false} unsaved={false} inputHref={`/investment-scenarios/${encodeURIComponent(run.scenarioKey)}`} /></details>)}
  </>;
}
function ComparisonQualifications({ run }: { run: PinnedRun }) {
  const report = run.body.output;
  const domains = { people: 'Ludzie', machines: 'Urządzenia', technology: 'Technologia', materials: 'Materiały', finance: 'Finanse' };
  const reasons = [...report.process.qualifications, ...report.stock.qualifications, ...report.economics.qualifications];
  return <>
    {Object.entries(domains).map(([domain, label]) => <section key={domain}><h5>{label}</h5>{reasons.some(row => row.domain === domain) ? <ul>{reasons.filter(row => row.domain === domain).map((row, index) => <li key={index}>{row.identity}: {row.reason}</li>)}</ul> : <p>Sprawdzono wyłącznie podane ograniczenia.</p>}</section>)}
    {report.monthly ? <ul>{(['repeatability', 'ownerNet', 'recurringCash'] as const).map(key => <li key={key}>{report.monthly![key].basis}: {report.monthly![key].status === 'qualified' ? 'zakwalifikowano' : 'niezweryfikowane'}. {report.monthly![key].reasons.join(' ')}</li>)}</ul> : <p>Brak kwalifikacji miesiąca.</p>}
    <p>Prosty zwrot: {report.investment?.payback.status === 'calculated' ? `${report.investment.payback.months} miesięcy` : report.investment?.payback.status === 'no-finite-payback' ? 'brak skończonego zwrotu' : 'niezweryfikowany'}. {report.investment?.payback.reasons.join(' ')}</p>
  </>;
}
function evidenceText(value: ReturnType<typeof projectComparison>['differences'][number]['values'][number]): string {
  if (value === null) return 'Brak pozycji / brak danych';
  if (value && typeof value === 'object' && !Array.isArray(value) && 'status' in value && 'unit' in value) {
    if (value.status === 'missing') return `Brak danych (${value.unit}) — ${value.reason}`;
    return `${value.value} ${value.unit} · ${value.status === 'measured' ? 'pomiar' : 'estymacja'} · źródło: ${value.source} · data: ${value.date} · wersja: ${value.version} · okres: ${value.period} · kontekst: ${value.context}${value.observationRef ? ` · obserwacja: ${value.observationRef}` : ''}`;
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function GrowthProjection({ runs }: { runs: PinnedGrowthRun[] }) {
  const projection = useMemo(() => projectGrowthComparison(runs), [runs]);
  const caseEntries = Object.entries(growthCaseLabels) as [GrowthCase['kind'], string][];
  return <>
    <h3>Wyniki i odrębne kwalifikacje</h3>
    <p>Wykonalne technologicznie: {projection.feasibleCount} z {runs.length}.</p>
    <div className={styles.comparisonGrid}>{runs.map(run => <section key={run.runId} className={styles.report}>
      <h4>{run.body.input.input.name} · {growthFamilies[run.body.input.input.family.kind]}</h4>
      <p>Wariant {run.scenarioKey} · wersja {run.revisionNumber} (ID {run.revisionId}) · przebieg {run.runId} · {run.engineVersion}</p>
      <p className={styles.fingerprint}>Podpis wejść: {run.fingerprint}</p>
      <GrowthBasis input={run.body.input.input} /><GrowthQualification report={run.body.output} input={run.body.input} />
    </section>)}</div>
    <h3>Porównanie miar ekonomicznych</h3>
    <p>Drugi wariant minus pierwszy tylko dla dwóch wyników na zgodnej podstawie. Przy większej liczbie wariantów pokazujemy wyniki osobno.</p>
    {caseEntries.map(([kind, label]) => <GrowthDetails key={kind} summary={`Porównaj: ${label}`}>{() => <>
      {projection.metrics.filter(row => row.kind === kind).map(row => <section className={styles.metricCard} key={row.id}>
        <h4>{metricLabels[row.id.split('.').at(-1) as keyof typeof metricLabels] ?? row.label} · {row.bucket === 'opening' ? 'Okres otwarcia' : localDate(`${row.bucket}-01`).slice(3)}</h4>
        <dl className={`${styles.metricList} ${styles.comparisonValues}`}>{row.values.map((value, i) => <div key={runs[i].runId}>
          <dt>{runs[i].body.input.input.name} · {value.period.split('/').map(localDate).join(' – ')}</dt><dd><GrowthMetricValue row={value} /></dd>
        </div>)}</dl>
        <p>{row.delta !== null ? `Różnica: ${amountText(row.delta, row.values[0].unit)}` : row.comparable ? 'Wspólna podstawa; wartości pokazano osobno.' : 'Nieporównywalne liczbowo — różna podstawa lub brak kwalifikacji.'}</p>
      </section>)}
    </>}</GrowthDetails>)}
    <GrowthDetails summary="Różnice wejść i źródeł">{() => <>
      {!projection.differences.length && <p>Brak różnic w zapisanych wejściach i źródłach.</p>}
      <ul className={styles.differences}>{projection.differences.map(row => <li key={row.path}>
        <strong>{changes[row.kind]} · {row.path.split('.').map(part => growthLabels[part.replace(/\[.*\]/, '')] ?? pathLabels[part.replace(/\[.*\]/, '')] ?? part).join(' / ')}</strong>
        <code>{row.path}</code><dl>{row.values.map((value, index) => <div key={runs[index].runId}><dt>{runs[index].body.input.input.name}</dt><dd className={styles.snapshot}>{evidenceText(value)}</dd></div>)}</dl>
      </li>)}</ul>
    </>}</GrowthDetails>
    {runs.map(run => <GrowthDetails key={run.runId} summary={`Pełny zapisany raport: ${run.body.input.input.name} · przebieg ${run.runId}`}>{() =>
      <ScenarioGrowthReport report={run.body.output} input={run.body.input} revisionNumber={run.revisionNumber} runId={run.runId} showQualification={false} />
    }</GrowthDetails>)}
  </>;
}

function GrowthObservationForm({ runs, busy, result, onSubmit, onEdit }: {
  runs: PinnedGrowthRun[]; busy: boolean; result: ObservationResult | null;
  onSubmit: (runId: number, observation: Observation) => Promise<void>; onEdit: () => void;
}) {
  const id = useId();
  const [runId, setRunId] = useState(runs[0].runId);
  const [periodKey, setPeriodKey] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const summary = useRef<HTMLParagraphElement>(null);
  const run = runs.find(row => row.runId === runId) ?? runs[0];
  const { basis: { baseline, currency, taxBasis }, ranges } = run.body.output.economics;
  const period = (ranges.find(row => row.period.key === periodKey) ?? ranges[0])?.period;
  const invalid = (field: string) => errors[field] ? { 'aria-invalid': true, 'aria-describedby': `${id}-${field}-error` } : {};
  const error = (field: string) => errors[field] && <small id={`${id}-${field}-error`}>{errors[field]}</small>;
  useEffect(() => { if (Object.keys(errors).length) summary.current?.focus(); }, [errors]);
  return <form className={styles.report} noValidate onChange={() => { onEdit(); setErrors({}); setAttempted(false); }} onSubmit={event => {
    event.preventDefault();
    if (busy || !period) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    const parsed = growthObservationSchema.safeParse({
      caseKind: text('caseKind'), metric: text('metric'), period: { start: period.start, end: period.end },
      basis: { baseline: { id: baseline.id, version: baseline.version, period: baseline.period }, currency, taxBasis },
      unit: 'PLN', value: text('value').replace(',', '.') || null, source: text('source'), measuredAt: text('measuredAt'), classification: text('classification'),
    });
    if (!confirmed || !parsed.success || parsed.data.value === null) {
      setErrors({
        ...(!confirmed ? { confirmed: 'Potwierdź zgodność okresu i podstawy obserwacji.' } : {}),
        ...(!text('value') ? { value: 'Podaj zaobserwowaną kwotę.' } : {}),
        ...(!parsed.success ? Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), 'Uzupełnij pole poprawną wartością.'])) : {}),
      });
      return;
    }
    setAttempted(true); void onSubmit(run.runId, parsed.data);
  }}>
    <fieldset disabled={busy}><legend>Zestaw późniejszą obserwację z prognozą</legend>
      <p>Nic nie zapisujemy. Jedno zestawienie nie jest statystycznym potwierdzeniem trafności prognozy. Podaj tylko źródło zagregowanego wyniku, bez danych osobowych.</p>
      {Object.keys(errors).length > 0 && <p role="alert" tabIndex={-1} ref={summary}>Nie porównano obserwacji. Popraw oznaczone pola.</p>}
      <div className={styles.fields}>
        <label className={styles.selectLabel} htmlFor={`${id}-run`}>Przypięty przebieg<select id={`${id}-run`} value={run.runId} onChange={event => { setRunId(Number(event.target.value)); setPeriodKey(''); setConfirmed(false); }}>
          {runs.map(row => <option key={row.runId} value={row.runId}>{row.body.input.input.name} · wersja {row.revisionNumber} · przebieg {row.runId}</option>)}
        </select></label>
        <label className={styles.selectLabel} htmlFor={`${id}-case`}>Przypadek prognozy<select id={`${id}-case`} name="caseKind" defaultValue="base">{Object.entries(growthCaseLabels).map(([kind, label]) => <option value={kind} key={kind}>{label}</option>)}</select></label>
        <label className={styles.selectLabel} htmlFor={`${id}-period`}>Okres prognozy i obserwacji<select id={`${id}-period`} value={period?.key ?? ''} onChange={event => { setPeriodKey(event.target.value); setConfirmed(false); }}>{ranges.map(({ period }) => <option key={period.key} value={period.key}>{periodTitle(period)}</option>)}</select></label>
        <label className={styles.selectLabel} htmlFor={`${id}-metric`}>Miara<select id={`${id}-metric`} name="metric" defaultValue="cashBalance" onChange={() => setConfirmed(false)}>{rangeMetrics.map(metric => <option key={metric} value={metric}>{metricLabels[metric]}</option>)}</select></label>
        <label className={styles.selectLabel} htmlFor={`${id}-classification`}>Rodzaj obserwacji<select id={`${id}-classification`} name="classification"><option value="synthetic">Syntetyczna</option><option value="actual">Rzeczywista</option></select></label>
        <div><InputField id={`${id}-value`} name="value" label="Zaobserwowana kwota (PLN)" inputMode="decimal" {...invalid('value')} />{error('value')}</div>
        <div><InputField id={`${id}-source`} name="source" label="Źródło obserwacji" maxLength={2000} {...invalid('source')} />{error('source')}</div>
        <div><InputField id={`${id}-measuredAt`} name="measuredAt" label="Data pomiaru (po okresie)" type="date" {...invalid('measuredAt')} />{error('measuredAt')}</div>
      </div>
      <GrowthBasis input={run.body.input.input} />
      {period && <p>Okres obserwacji: {localPeriod(period)} · {currency} {taxBasis === 'gross' ? 'brutto' : 'netto'}.</p>}
      <p><label htmlFor={`${id}-confirmed`}><input id={`${id}-confirmed`} type="checkbox" checked={confirmed} {...invalid('confirmed')} onChange={event => setConfirmed(event.target.checked)} /> Obserwacja dotyczy tej samej miary, okresu, jednostki i podstawy odniesienia.</label> {error('confirmed')}</p>
      <Button type="submit" disabled={!period}>Porównaj z obserwacją</Button>
    </fieldset>
    <div aria-live="polite">{result?.status === 'compared' ? <>
      <p>Obserwacja {result.classification === 'synthetic' ? 'syntetyczna' : 'rzeczywista'} · {result.source} · {localDate(result.measuredAt)} · {growthCaseLabels[result.caseKind]} · {metricLabels[result.metric]} · {localPeriod(result.period)}.</p>
      <p>Prognoza: {amountText(result.forecast, result.unit)} · obserwacja: {amountText(result.observed, result.unit)} · różnica (obserwacja minus prognoza): {amountText(result.delta, result.unit)}.</p>
      <p>{result.inRange === null ? 'Nie wyznaczono zapisanego zakresu założeń.' : result.inRange ? 'Obserwacja mieści się w zapisanym zakresie założeń.' : 'Obserwacja poza zapisanym zakresem założeń.'}</p>
    </> : result ? <p>Nie porównano obserwacji. {result.reason}</p> : busy && attempted ? <p>Sprawdzanie podstawy i przypiętego przebiegu…</p> : null}</div>
  </form>;
}
