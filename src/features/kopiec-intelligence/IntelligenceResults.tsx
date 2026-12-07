import type { Citation, RunReview } from './analysis';
import type { EvidenceContent } from './schema';
import styles from './IntelligenceWorkspace.module.css';

export function EvidenceDetails({ content }: { content: EvidenceContent }) {
  const { kind, title, url, text, locator, coverage, claim, limits } = content;
  return <dl className={styles.facts}>
    <dt>Źródło</dt><dd>{title} — {kind === 'note' ? 'notatka' : 'fragment'}</dd>
    {url && <><dt>Adres źródła (informacyjnie)</dt><dd>{url}</dd></>}
    <dt>Miejsce w źródle</dt><dd>{locator}</dd>
    <dt>Zakres</dt><dd>{coverage}</dd>
    <dt>Prawo do zapisu</dt><dd>Zadeklarowane przez właściciela</dd>
    <dt>Twierdzenie</dt><dd>{claim}</dd>
    <dt>Ograniczenia zastosowania</dt><dd>{limits}</dd>
    <dt>Treść źródła</dt><dd>{text}</dd>
  </dl>;
}

export function CitationResults({ citations }: { citations: Citation[] }) {
  return <>
    <p>Dopasowanie słów nie potwierdza prawdziwości twierdzenia. Zestaw źródła i ich ograniczenia; mogą się ze sobą nie zgadzać.</p>
    {citations.length ? <ul className={styles.cards}>{citations.map(citation => <li key={citation.id}>
      {citation.status === 'available' ? <EvidenceDetails content={citation.content} /> : <p>Cytowanie niedostępne.</p>}
    </li>)}</ul> : <p>Brak pasujących zatwierdzonych źródeł. Nie można wyciągnąć wniosku na ich podstawie.</p>}
  </>;
}

export function RunResult({ run }: { run: RunReview }) {
  if (run.status === 'not-pinned') return <p>Bez przypiętego przebiegu scenariusza.</p>;
  if (run.status === 'unavailable') return <p>Przypięty przebieg jest niedostępny lub nie należy do wskazanej wersji. Nie zastąpiono go innym przebiegiem.</p>;
  const { revisionId, runId } = run.pin;
  return <>
    <p>Przypięta wersja (ID): {revisionId} · przebieg: {runId}. To wynik hipotetyczny, nie obserwacja z piekarni.</p>
    {run.status === 'unsupported' ? <p>Ten przebieg nie udostępnia obsługiwanego wyniku prostego zwrotu.</p> : <>
      <p>Podstawa: {run.basis}. Okres miesięczny: {run.period ?? 'brak danych'}.</p>
      <p><strong>Prosty zwrot: {run.payback.status === 'calculated' ? `${run.payback.months} miesięcy`
        : run.payback.status === 'no-finite-payback' ? 'brak skończonego zwrotu' : 'niezweryfikowany'}</strong></p>
      <dl className={styles.facts}>{([
        ['Nakład początkowy', run.outlay], ['Powtarzalna nadwyżka miesięczna', run.recurringCash], ['Powtarzalność', run.repeatability],
      ] as const).map(([label, row]) => <div key={label}>
        <dt>{label}</dt><dd>{!row ? 'Brak podstawy' : <>
          {row.status !== 'qualified' || row.value === null ? 'Niezweryfikowana podstawa' : row.unit === 'qualification' ? 'Sprawdzono podane warunki' : `${row.value} ${row.unit}`}.
          {' '}{row.basis} · okres: {row.period}.
          {row.reasons.length > 0 && <ul>{row.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>}
        </>}</dd>
      </div>)}</dl>
      {run.payback.reasons.length > 0 && <ul>{run.payback.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
    </>}
  </>;
}
