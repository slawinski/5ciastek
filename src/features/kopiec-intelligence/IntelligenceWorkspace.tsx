'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import {
  analyzeIntelligenceAction, captureIntelligenceAction, loadIntelligenceAction,
  reopenIntelligenceDraftAction, reviewIntelligenceAction, saveIntelligenceDraftAction,
} from './intelligence.actions';
import { CitationResults, EvidenceDetails, RunResult } from './IntelligenceResults';
import type { RunPin } from './schema';
import styles from './IntelligenceWorkspace.module.css';

type Success<T> = { ok: true; data: T };
type Failure = Extract<Awaited<ReturnType<typeof loadIntelligenceAction>>, { ok: false }>;
type Data<T extends (...args: never[]) => Promise<Success<unknown> | Failure>> = Extract<Awaited<ReturnType<T>>, { ok: true }>['data'];
type Workspace = Data<typeof loadIntelligenceAction>;
const statusLabels = { pending: 'Oczekuje na ocenę', approved: 'Zatwierdzone', rejected: 'Odrzucone', withdrawn: 'Wycofane' };
const eventLabels = { approve: 'Zatwierdzenie', reject: 'Odrzucenie', withdraw: 'Wycofanie' };
const errors = {
  denied: 'Brak dostępu. Zaloguj się ponownie kontem właściciela.',
  validation: 'Sprawdź wymagane pola, ich długość i format. Adres źródła musi zaczynać się od http:// lub https:// i nie może zawierać danych logowania.',
  unavailable: 'Zapis lub przypięty przebieg jest niedostępny.',
  conflict: 'Dane zmieniły się od ostatniego odczytu. Odśwież źródła lub ponów wyszukiwanie przed zapisem.',
  error: 'Nie potwierdzono operacji. Spróbuj ponownie.',
};
const date = (value: string) => new Date(value).toLocaleString('pl-PL');

type WorkspaceProps = { binding: string; pin?: RunPin; invalidPin: boolean };
type AccessState = { generation: number; workspace: Workspace } | { failure: Failure['category'] };

export default function IntelligenceWorkspace(props: WorkspaceProps) {
  const { binding, pin } = props;
  const [access, setAccess] = useState<AccessState>();
  const [retry, setRetry] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    function clear() {
      generation.current++;
      setAccess(undefined);
    }
    function revalidate() {
      clear();
      if (document.visibilityState === 'hidden') return;
      const current = generation.current;
      const publish = (next: AccessState) => {
        if (generation.current === current && document.visibilityState !== 'hidden') setAccess(next);
      };
      void loadIntelligenceAction(binding, pin).then(result => {
        publish(result.ok ? { generation: current, workspace: result.data } : { failure: result.category });
      }).catch(() => publish({ failure: 'error' }));
    }
    document.addEventListener('visibilitychange', revalidate);
    window.addEventListener('focus', revalidate);
    window.addEventListener('pagehide', clear);
    function restore(event: PageTransitionEvent) { if (event.persisted) revalidate(); }
    window.addEventListener('pageshow', restore);
    revalidate();
    return () => {
      generation.current++;
      document.removeEventListener('visibilitychange', revalidate);
      window.removeEventListener('focus', revalidate);
      window.removeEventListener('pagehide', clear);
      window.removeEventListener('pageshow', restore);
    };
  }, [binding, pin, retry]);

  if (access && 'workspace' in access) {
    const isCurrent = () => generation.current === access.generation && document.visibilityState !== 'hidden';
    return <PrivateWorkspace key={access.generation} {...props} initial={access.workspace} isCurrent={isCurrent}
      onDenied={() => { generation.current++; setAccess({ failure: 'denied' }); }} />;
  }
  return <div className={styles.workspace}>
    {access ? <>
      <p role="alert">{errors[access.failure]} {access.failure === 'denied' && <Link href="/recipes" prefetch={false}>Przejdź do katalogu receptur</Link>}</p>
      {access.failure !== 'denied' && <Button type="button" onClick={() => setRetry(value => value + 1)}>Ponów odczyt</Button>}
    </> : <p role="status">Pobieranie danych…</p>}
  </div>;
}

function PrivateWorkspace({ binding, pin, invalidPin, initial, isCurrent, onDenied }: WorkspaceProps & {
  initial: Workspace; isCurrent: () => boolean; onDenied: () => void;
}) {
  const [workspace, setWorkspace] = useState(initial);
  const [analysis, setAnalysis] = useState<Data<typeof analyzeIntelligenceAction>>();
  const [opened, setOpened] = useState<Data<typeof reopenIntelligenceDraftAction>['draft']>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure['category']>();
  const [notice, setNotice] = useState('');
  const [question, setQuestion] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [measurementPlan, setMeasurementPlan] = useState('');
  const savingKey = useRef<string | undefined>(undefined);
  const pending = useRef(false);

  function invalidateAnalysis() {
    setAnalysis(undefined);
    savingKey.current = undefined;
  }

  async function perform<T>(request: () => Promise<Success<T> | Failure>, success: (value: T) => void, failed?: (category: Failure['category']) => void) {
    if (pending.current || !isCurrent()) return;
    pending.current = true;
    setBusy(true);
    setFailure(undefined);
    setNotice('');
    try {
      const result = await request();
      if (!isCurrent()) return;
      if (result.ok) success(result.data);
      else if (result.category === 'denied') onDenied();
      else {
        setFailure(result.category);
        failed?.(result.category);
      }
    } catch { if (isCurrent()) setFailure('error'); }
    finally { pending.current = false; if (isCurrent()) setBusy(false); }
  }

  function updateSource(source: Workspace['evidence'][number]) {
    setWorkspace(current => current && ({ ...current, evidence: [...current.evidence.filter(row => row.id !== source.id), source].sort((a, b) => a.id - b.id) }));
    invalidateAnalysis();
    setOpened(undefined);
  }

  function capture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const url = data.get('url');
    void perform(() => captureIntelligenceAction(binding, {
      kind: data.get('kind'), title: data.get('title'), url: typeof url === 'string' && url.trim() ? url : undefined,
      text: data.get('text'), locator: data.get('locator'), coverage: data.get('coverage'), claim: data.get('claim'),
      limits: data.get('limits'), rightsAttested: data.get('rightsAttested') === 'on',
    }), source => {
      updateSource(source); form.reset();
      setNotice(`Źródło nr ${source.id}: ${statusLabels[source.status]}.`);
    });
  }

  function lifecycle(event: FormEvent<HTMLFormElement>, evidenceId: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const action = data.get('action');
    const reason = data.get('reason');
    void perform(() => reviewIntelligenceAction(binding, { evidenceId, action, reason: reason === '' && action === 'withdraw' ? undefined : reason }), source => {
      updateSource(source); form.reset();
      setNotice(`Źródło nr ${source.id}: ${statusLabels[source.status]}. Przed zapisem szkicu ponów wyszukiwanie.`);
    });
  }

  return <div className={styles.workspace} aria-busy={busy}>
    <p>Sprawdź, co wiadomo o założeniu, i zapisz, jak je zmierzysz we własnej piekarni.</p>
    {failure && <p role="alert">{errors[failure]}</p>}
    <p role="status">{busy ? 'Trwa operacja…' : notice}</p>
      <section className={styles.panel} aria-labelledby="ki-review">
        <h3 id="ki-review">Sprawdź założenie</h3>
        {invalidPin ? <p role="alert">Niepoprawne przypięcie. Wróć do raportu lub <Link href="/kopiec-intelligence" prefetch={false}>otwórz przegląd bez scenariusza</Link>.</p>
          : <RunResult run={analysis?.run ?? workspace.run} />}
        {pin && <p><Link href="/kopiec-intelligence" prefetch={false}>Otwórz przegląd bez scenariusza</Link></p>}
        <form className={styles.form} method="post" onSubmit={event => {
          event.preventDefault();
          invalidateAnalysis();
          void perform(() => analyzeIntelligenceAction(binding, { question, runPin: pin }), setAnalysis);
        }}>
          <InputField id="ki-question" name="question" label="Temat lub pytanie decyzyjne" required maxLength={1000} value={question} disabled={busy || invalidPin}
            onChange={event => { setQuestion(event.target.value); invalidateAnalysis(); }} />
          <Button type="submit" disabled={busy || invalidPin}>Szukaj dopasowań w zatwierdzonych źródłach</Button>
        </form>
        {analysis && <CitationResults citations={analysis.citations} />}
        <h4>Szkic decyzji</h4>
        <p>Wpisz własną hipotezę i sposób pomiaru (co, kiedy i z czym porównasz). Nie kopiuj fragmentów źródeł do pytania ani szkicu.</p>
        {!analysis && <p>Wyszukiwanie dopasowuje słowa z pytania do tytułów i twierdzeń. Nie weryfikuje twierdzeń. Przed zapisem wyszukaj źródła; brak dopasowań nie blokuje szkicu.</p>}
        <form className={styles.form} method="post" onSubmit={event => {
          event.preventDefault();
          if (!analysis || analysis.run.status === 'unavailable') return;
          const requestKey = savingKey.current ??= crypto.randomUUID();
          void perform(() => saveIntelligenceDraftAction(binding, { requestKey, draft: {
            question: analysis.question, citationIds: analysis.citations.map(({ id }) => id), runPin: pin, hypothesis, measurementPlan,
          } }), saved => {
            setWorkspace(current => current && ({ ...current, drafts: [...current.drafts.filter(row => row.id !== saved.id), saved] }));
            setHypothesis(''); setMeasurementPlan(''); savingKey.current = undefined;
            setNotice(`Zapisano szkic nr ${saved.id}. Otwórz go w sekcji zapisanych szkiców.`);
          }, category => { if (category === 'conflict' || category === 'unavailable') invalidateAnalysis(); });
        }}>
          <label htmlFor="ki-hypothesis">Hipoteza<textarea id="ki-hypothesis" name="hypothesis" required maxLength={2000} value={hypothesis} disabled={busy}
            onChange={event => { setHypothesis(event.target.value); savingKey.current = undefined; }} /></label>
          <label htmlFor="ki-measurement">Plan pomiaru<textarea id="ki-measurement" name="measurement" required maxLength={2000} value={measurementPlan} disabled={busy}
            onChange={event => { setMeasurementPlan(event.target.value); savingKey.current = undefined; }} /></label>
          <Button type="submit" disabled={busy || !analysis || analysis.run.status === 'unavailable'}>Zapisz szkic</Button>
        </form>
      </section>

      <section className={styles.panel} aria-labelledby="ki-drafts">
        <h3 id="ki-drafts">Zapisane szkice</h3>
        {workspace.drafts.length === 0 ? <p>Brak zapisanych szkiców.</p> : <ul>{[...workspace.drafts].reverse().map(({ id, createdAt }) => <li key={id}>
          <Button type="button" disabled={busy} onClick={() => {
            setOpened(undefined); invalidateAnalysis();
            void perform(() => reopenIntelligenceDraftAction(binding, id), ({ draft, evidence }) => {
              setWorkspace(current => current && ({ ...current, evidence }));
              setOpened(draft);
              setNotice(`Otworzono szkic nr ${draft.id}.`);
            });
          }}>Otwórz szkic nr {id}</Button> <time dateTime={createdAt}>{date(createdAt)}</time>
        </li>)}</ul>}
        {opened && <article aria-label={`Szkic nr ${opened.id}`}>
          <h4>Szkic nr {opened.id}</h4>
          <dl className={styles.facts}>
            <dt>Pytanie</dt><dd>{opened.content.question}</dd>
            <dt>Hipoteza</dt><dd>{opened.content.hypothesis}</dd>
            <dt>Plan pomiaru</dt><dd>{opened.content.measurementPlan}</dd>
          </dl>
          <RunResult run={opened.run} /><CitationResults citations={opened.citations} />
        </article>}
      </section>

      <section className={styles.panel} aria-labelledby="ki-sources">
        <h3 id="ki-sources">Źródła i historia oceny</h3>
        <p>Źródło po zapisie jest niezmienne. Korekta wymaga zapisania nowego źródła i wycofania poprzedniego.</p>
        <form className={styles.form} method="post" onSubmit={capture}>
          <fieldset disabled={busy} className={styles.form}>
            <legend>Dodaj źródło</legend>
            <label htmlFor="ki-kind">Rodzaj źródła<select id="ki-kind" name="kind"><option value="note">Notatka</option><option value="excerpt">Fragment tekstu</option></select></label>
            <InputField id="ki-title" name="title" label="Tytuł źródła" required maxLength={200} />
            <InputField id="ki-url" name="url" label="Adres HTTP(S) źródła (opcjonalny, bez pobierania)" type="url" maxLength={2048} />
            <InputField id="ki-locator" name="locator" label="Miejsce w źródle (np. strona lub sekcja)" required maxLength={300} />
            <InputField id="ki-coverage" name="coverage" label="Zakres źródła (np. okres, skala)" required maxLength={1000} />
            <label htmlFor="ki-text">Treść źródła<textarea id="ki-text" name="text" required maxLength={8000} /></label>
            <InputField id="ki-claim" name="claim" label="Twierdzenie do oceny" required maxLength={1000} />
            <InputField id="ki-limits" name="limits" label="Ograniczenia zastosowania" required maxLength={1000} />
            <label className={styles.checkbox}><input type="checkbox" name="rightsAttested" required /> Mam prawo zapisać tę treść.</label>
            <Button type="submit">Zapisz źródło</Button>
          </fieldset>
        </form>
        <Button type="button" disabled={busy} onClick={() => {
          invalidateAnalysis(); setOpened(undefined);
          void perform(() => loadIntelligenceAction(binding, pin), data => { setWorkspace(data); setNotice('Odświeżono źródła i listę szkiców.'); });
        }}>Odśwież źródła</Button>
        {workspace.evidence.length === 0 ? <p>Brak zapisanych źródeł.</p> : <ul className={styles.cards}>{[...workspace.evidence].reverse().map(source => <li key={source.id}>
          <h4>Źródło nr {source.id} · {statusLabels[source.status]}</h4>
          {source.content && <EvidenceDetails content={source.content} />}
          <details><summary>Historia oceny</summary>
            {source.history.length === 0 ? <p>Brak decyzji.</p> : <ol>{source.history.map(event => <li key={event.id}>
              {eventLabels[event.action]} · <time dateTime={event.at}>{date(event.at)}</time> · konto nr {event.actorId}{event.reason && ` — ${event.reason}`}
            </li>)}</ol>}
          </details>
          {source.status !== 'withdrawn' && <form className={styles.form} method="post" onSubmit={event => lifecycle(event, source.id)}>
            <fieldset disabled={busy} className={styles.form}>
              <legend>Decyzja o źródle nr {source.id}</legend>
              <label htmlFor={`ki-action-${source.id}`}>Działanie<select id={`ki-action-${source.id}`} name="action">
                {source.status === 'pending' && <><option value="approve">Zatwierdź</option><option value="reject">Odrzuć</option></>}
                <option value="withdraw">Wycofaj</option>
              </select></label>
              <InputField id={`ki-reason-${source.id}`} name="reason" label="Uzasadnienie (wymagane przy zatwierdzeniu lub odrzuceniu; bez cytatów)" maxLength={500} />
              <Button type="submit">Zapisz decyzję o źródle</Button>
            </fieldset>
          </form>}
        </li>)}</ul>}
      </section>
  </div>;
}
