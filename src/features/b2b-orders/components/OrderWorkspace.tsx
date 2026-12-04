'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import { loadOrderAction, loadOrderMetadataAction, saveOrderAction, verifyOrderAction, confirmOrderAction } from '../order.actions';
import type { OrderDetail, OrderSelection } from '../read';
import type { SaveOrderCommand, VerifyOrderCommand, ConfirmOrderCommand } from '../commands';
import type { OrderFailure } from '../failures';
import type { FieldIssue } from '../validation';
import { rawDraftSchema, rawDraftShapeSchema, withinCommandBound, type RawDraft } from '../schema';
import CustomerSourceForm from './CustomerSourceForm';
import ContractForm from './ContractForm';
import OrderItemsForm from './OrderItemsForm';
import CapacityChecksForm from './CapacityChecksForm';
import OrderEvidence, { CapacityEvidence } from './OrderEvidence';
import { emptyDraft, Field, FieldErrors, issueFieldId, issueLabel } from './controls';
import styles from './OrderWorkspace.module.css';

type Pending = { kind: 'save'; command: SaveOrderCommand } | { kind: 'verify'; command: VerifyOrderCommand } | { kind: 'confirm'; command: ConfirmOrderCommand };
type Props = { initial: Awaited<ReturnType<typeof loadOrderAction>>; initialMetadata: Awaited<ReturnType<typeof loadOrderMetadataAction>>; selection?: OrderSelection };
const business = (draft: RawDraft) => JSON.stringify({ ...draft, checks: null });
const getChecks = (order: OrderDetail | null) => order?.headVerification?.body.checks ?? order?.head.body.input.checks ?? emptyDraft().checks;
const currentDraft = (order: OrderDetail | null) => order ? { ...order.head.body.input, checks: getChecks(order) } : emptyDraft();
const issuesOf = (issues: { path: PropertyKey[]; message: string }[]): FieldIssue[] => issues.map(issue => ({ path: issue.path.map(p => typeof p === 'number' ? p : String(p)), code: 'structure', message: issue.message.includes('KiB') ? issue.message : 'Sprawdź wartość pola i dozwolony zakres.' }));

export default function OrderWorkspace({ initial, initialMetadata, selection }: Props) {
  const [order, setOrder] = useState(initial.ok ? initial.order : null);
  const [draft, setDraft] = useState(() => currentDraft(initial.ok ? initial.order : null));
  const [metadata, setMetadata] = useState(initialMetadata);
  const [publicationOptions, setPublicationOptions] = useState(initialMetadata.ok ? initialMetadata.metadata.options : []);
  const [busy, setBusy] = useState(false), [pending, setPending] = useState<Pending | null>(null);
  const [failure, setFailure] = useState<OrderFailure | null>(null), [issues, setIssues] = useState<FieldIssue[]>([]);
  const [issueInput, setIssueInput] = useState('');
  const [message, setMessage] = useState(''), [reason, setReason] = useState(''), [acknowledgments, setAcknowledgments] = useState<string[]>([]), [note, setNote] = useState(order?.headVerification?.body.note ?? '');
  const [preview, setPreview] = useState(order?.confirmationPreview ?? null);
  const lock = useRef(false), alive = useRef(true), key = useRef(order?.orderKey ?? selection?.orderKey ?? crypto.randomUUID());
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const readOnly = order?.readOnly ?? false, blocked = busy || !!pending;
  const dirty = business(draft) !== business(order?.head.body.input ?? emptyDraft());
  const checksDirty = JSON.stringify(draft.checks) !== JSON.stringify(getChecks(order)) || note !== (order?.headVerification?.body.note ?? '');
  const canConfirm = !!order?.headVerification && order.headVerification.body.snapshot.commercial.status === 'passed' && !!preview && !dirty && !checksDirty && !!reason.trim() && preview.requiredAcknowledgments.every(token => acknowledgments.includes(token));
  const validationInput = JSON.stringify([draft, note, reason]);
  const currentIssues = issueInput === validationInput ? issues : [];
  const displayIssues = currentIssues.length ? currentIssues : readOnly || dirty ? [] : order?.selectedVerification?.body.snapshot.commercial.issues ?? [];
  const issueDraft = currentIssues.length ? draft : order?.selectedRevision.body.input ?? draft;
  const fieldErrors: Record<string, string[]> = {};
  const linkedIssues = displayIssues.map(issue => {
    const id = issueFieldId(issue.path, issueDraft);
    const errors = fieldErrors[id] ??= [];
    const errorId = `${id}-error-${errors.length + 1}`;
    errors.push(errorId);
    return { issue, id, errorId };
  });
  function reportIssues(next: FieldIssue[]) {
    setIssues(next); setIssueInput(validationInput);
    const first = next[0];
    if (first) requestAnimationFrame(() => {
      if (!alive.current) return;
      const target = document.getElementById(issueFieldId(first.path, draft));
      if (target) { target.closest('details')?.setAttribute('open', ''); target.focus(); }
      else document.getElementById('b2b-errors')?.focus();
    });
  }
  function synchronize(next: OrderDetail) {
    key.current = next.orderKey; setOrder(next); setDraft(currentDraft(next)); setPreview(next.confirmationPreview);
    setNote(next.headVerification?.body.note ?? ''); setAcknowledgments([]); setReason('');
  }
  async function execute(intent: Pending, retry = false) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFailure(null); setMessage(''); setIssues([]);
    try {
      const result = intent.kind === 'save' ? await saveOrderAction(intent.command) : intent.kind === 'verify' ? await verifyOrderAction(intent.command) : await confirmOrderAction(intent.command);
      if (!alive.current) return;
      if (result.ok) {
        synchronize(result.order); setPending(null);
        setMessage(`${intent.kind === 'save' ? 'Odczytano zapis szkicu' : intent.kind === 'verify' ? 'Odczytano zapis weryfikacji' : 'Odczytano potwierdzenie'} #${result.result.id}. Poniżej aktualny stan zamówienia.`);
        if (intent.kind === 'verify') reportIssues(result.order.headVerification?.body.snapshot.commercial.issues ?? []);
      } else {
        setFailure(result);
        if (result.category === 'unconfirmed') setPending(intent);
        else if (result.category === 'conflict' && result.kind === 'qualification') {
          setPending(null); setAcknowledgments([]);
          setPreview({ revisionId: order!.head.id, verificationId: order!.headVerification!.id, capacity: result.capacity, requiredAcknowledgments: result.requiredAcknowledgments });
        } else {
          // A denied retry cannot disprove the earlier ambiguous write.
          if (!retry) setPending(null);
          if (result.category === 'validation') reportIssues(result.issues);
        }
      }
    } catch {
      if (alive.current) { setPending(intent); setFailure({ ok: false, category: 'unconfirmed', message: 'Nie potwierdzono odpowiedzi zapisu. Ponów dokładnie tę operację lub odczytaj historię.' }); }
    } finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  function submit(kind: Pending['kind']) {
    if (blocked || readOnly || (kind !== 'save' && dirty)) return;
    const common = { orderKey: key.current, requestKey: crypto.randomUUID(), expectedRevisionId: order?.head.id ?? null, expectedVerificationId: order?.latestVerification?.id ?? null, expectedConfirmationId: order?.confirmation?.id ?? null };
    let intent: Pending;
    if (kind === 'save') {
      const parsed = rawDraftSchema.safeParse(draft);
      if (!parsed.success) { reportIssues(issuesOf(parsed.error.issues)); return; }
      const identityIssues = (['namespace', 'customerReference', 'orderReference'] as const).filter(field => !draft.source[field].trim()).map(field => ({ path: ['source', field], code: 'required', message: 'Uzupełnij identyfikator przyjęcia.' }));
      if (identityIssues.length) { reportIssues(identityIssues); return; }
      intent = { kind, command: { ...common, input: parsed.data } };
    } else if (kind === 'verify' && order) {
      if (note.trim().length > 2000) { reportIssues([{ path: ['verification', 'note'], code: 'size', message: 'Notatka może mieć najwyżej 2000 znaków.' }]); return; }
      const parsed = rawDraftShapeSchema.shape.checks.safeParse(draft.checks);
      if (!parsed.success) { reportIssues(issuesOf(parsed.error.issues.map(issue => ({ ...issue, path: ['checks', ...issue.path] })))); return; }
      intent = { kind, command: { ...common, revisionId: order.head.id, checks: parsed.data, note: note.trim() } };
    } else if (kind === 'confirm' && order?.headVerification && canConfirm) {
      if (reason.trim().length > 2000) { reportIssues([{ path: ['decision', 'reason'], code: 'size', message: 'Uzasadnienie może mieć najwyżej 2000 znaków.' }]); return; }
      intent = { kind, command: { ...common, revisionId: order.head.id, verificationId: order.headVerification.id, decision: { intent: 'confirm', reason: reason.trim(), acknowledgments } } };
    } else return;
    if (!withinCommandBound(JSON.stringify(intent.command))) { reportIssues([{ path: [], code: 'size', message: 'Całe polecenie przekracza 256 KiB UTF-8.' }]); return; }
    void execute(intent);
  }
  async function reload() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const result = await loadOrderAction(readOnly && selection ? selection : { orderKey: key.current });
      if (!alive.current) return;
      if (result.ok && result.order) { synchronize(result.order); setPending(null); setFailure(null); setIssues([]); setMessage('Odczytano historię. Odrzucono lokalne zmiany.'); }
      else if (!result.ok) setFailure(result);
    } catch { if (alive.current) setFailure({ ok: false, category: 'unconfirmed', message: 'Nie potwierdzono odczytu historii. Zachowano lokalne dane i tożsamość operacji.' }); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  async function metadataPage(page: number) {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const result = await loadOrderMetadataAction(page);
      if (alive.current) {
        setMetadata(result);
        if (result.ok) setPublicationOptions(previous => [...previous.filter(option => draft.agreement.rows.some(row => row.publicationId === option.id) && !result.metadata.options.some(next => next.id === option.id)), ...result.metadata.options]);
      }
    }
    catch { if (alive.current) setMetadata({ ok: false, category: 'source', message: 'Nie udało się odczytać źródła.' }); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  const path = `/b2b-orders/${encodeURIComponent(order?.orderKey ?? key.current)}`;
  function historyHref(patch: Record<string, number>) {
    const query = new URLSearchParams();
    if (selection?.revisionId != null) query.set('revision', String(selection.revisionId));
    if (selection?.verificationId != null) query.set('verification', String(selection.verificationId));
    query.set('revisionPage', String(selection?.revisionPage ?? order?.revisions.page ?? 1));
    query.set('verificationPage', String(selection?.verificationPage ?? order?.verifications.page ?? 1));
    for (const [name, value] of Object.entries(patch)) query.set(name, String(value));
    return `${path}?${query}`;
  }
  if (!initial.ok) return <section role="alert"><h3>{initial.category === 'denied' ? 'Brak dostępu' : initial.category === 'not-found' ? 'Nie znaleziono historii' : 'Nie udało się odczytać zamówień'}</h3><p>{initial.message}</p><Link href="/b2b-orders">Wróć do zamówień B2B</Link></section>;
  return <FieldErrors value={fieldErrors}><div className={styles.workspace} aria-busy={busy}>
    <p className={styles.notice}>Przyjęcie → weryfikacja → jawna decyzja. Sam zapis nie jest potwierdzeniem. Rzeczywiste dane klientów i umów wymagają zatwierdzonego dopuszczenia prywatności i wdrożenia (R9).</p>
    <nav aria-label="Zamówienia B2B"><Link href="/b2b-orders">Nowe przyjęcie</Link>{order && <Link href={path}>Aktualne zamówienie {order.orderKey}</Link>}</nav>
    <div role="status" aria-live="polite">{busy ? 'Trwa operacja…' : message}</div>
    {(failure || displayIssues.length > 0) && <section id="b2b-errors" role="alert" tabIndex={-1} className={styles.notice}>
      {failure && <p>{failure.message}</p>}
      {failure?.category === 'conflict' && failure.kind === 'intake-identity' && <Link href={failure.existingOrderHref}>Otwórz istniejące zamówienie</Link>}
      {displayIssues.length > 0 && <><h3>Sprawdź wskazane pola</h3>{!currentIssues.length && <p>Błędy zapisanej weryfikacji; poprawki wymagają zapisania i ponownej weryfikacji.</p>}<ul>{linkedIssues.map(({ issue, id, errorId }) => {
        return <li key={errorId} id={errorId}><a href={`#${id}`} onClick={event => { const target = document.getElementById(id); if (target) { event.preventDefault(); target.closest('details')?.setAttribute('open', ''); target.focus(); } }}>{issueLabel(issue.path)}: {issue.message}</a></li>;
      })}</ul></>}
    </section>}
    {pending && <section className={styles.notice}><h3>Wynik operacji nie jest potwierdzony</h3><p>Zachowano dokładną treść i klucz {pending.command.requestKey}. Edycja oraz nowe operacje są wstrzymane.</p><Button disabled={busy} onClick={() => void execute(pending, true)}>Ponów dokładnie tę operację</Button></section>}
    {(order || pending || failure?.category === 'conflict') && <Button disabled={busy} onClick={() => void reload()}>Odczytaj historię i odrzuć lokalne zmiany</Button>}
    {readOnly ? <p className={styles.notice}>Tylko do odczytu — {order?.confirmation ? 'zamówienie potwierdzone' : 'przypięta historia'}. Bez zmian, anulowania ani przekazania do produkcji.</p> : <>
      <section><h3>Publikacje produktów</h3>{metadata.ok ? <><p>{metadata.metadata.emptyMessage ?? `Dostępne publikacje: ${metadata.metadata.totalDocs}. Wybierz właściwą wersję w warunkach SKU.`}</p><nav aria-label="Strony publikacji">{metadata.metadata.hasPrevPage && <Button disabled={blocked} onClick={() => void metadataPage(metadata.metadata.page - 1)}>Poprzednia strona publikacji</Button>}{metadata.metadata.hasNextPage && <Button disabled={blocked} onClick={() => void metadataPage(metadata.metadata.page + 1)}>Następna strona publikacji</Button>}</nav></> : <><p role="alert">{metadata.message}</p><Button disabled={blocked} onClick={() => void metadataPage(1)}>Ponów odczyt publikacji</Button></>}</section>
      <form onSubmit={event => { event.preventDefault(); submit('save'); }} noValidate>
        <fieldset disabled={blocked} className={styles.form}><legend>Przyjęcie zamówienia</legend>
          <CustomerSourceForm draft={draft} identityLocked={!!order} onChange={setDraft} />
          <ContractForm draft={draft} onChange={setDraft} publications={publicationOptions} />
          <OrderItemsForm draft={draft} onChange={setDraft} />
          {dirty && <p className={styles.notice}>Niezapisane zmiany danych zamówienia — najpierw zapisz szkic. Weryfikacja i potwierdzenie są wstrzymane.</p>}
          <div className={styles.actions}><Button type="submit">Zapisz szkic</Button>{(dirty || checksDirty) && <Button type="button" onClick={() => { setDraft(currentDraft(order)); setNote(order?.headVerification?.body.note ?? ''); setIssues([]); setAcknowledgments([]); }}>Odrzuć niezapisane zmiany</Button>}</div>
        </fieldset>
      </form>
      <fieldset disabled={blocked} className={styles.form}><legend>Weryfikacja zapisanej wersji {order ? `v${order.head.version}` : '— najpierw zapisz szkic'}</legend>
        <CapacityChecksForm checks={draft.checks} items={draft.items} onChange={checks => { setDraft({ ...draft, checks }); setAcknowledgments([]); }} />
        <Field label="Notatka weryfikatora" path={['verification', 'note']} multiline max={2000} value={note} onChange={setNote} />
        <p>Weryfikacja użyje zapisanych danych handlowych oraz powyższych, jawnie podanych sprawdzeń.</p>
        <Button type="button" disabled={!order || dirty} onClick={() => submit('verify')}>Zapisz weryfikację</Button>
      </fieldset>
    </>}
    {order && <OrderEvidence order={order} />}
    {!readOnly && <fieldset disabled={blocked} className={styles.form}><legend>7. Jawne potwierdzenie zobowiązania</legend>
      {preview && order && <><p>Decyzja dotyczy wersji #{preview.revisionId}, weryfikacji #{preview.verificationId} oraz dokładnych zapisanych warunków powyżej.</p><CapacityEvidence capacity={preview.capacity} items={order.head.body.input.items} /></>}
      {checksDirty && <p>Sprawdzenia lub notatka zostały zmienione. Zapisz nową weryfikację przed decyzją.</p>}
      <Field label="Uzasadnienie decyzji" path={['decision', 'reason']} multiline max={2000} value={reason} onChange={setReason} />
      {preview?.requiredAcknowledgments.map((token, index) => {
        const check = preview.capacity.checks.filter(check => check.state !== 'supported' || !check.fullMix)[index];
        const state = check ? { supported: 'zakres potwierdzony ręcznie', limited: 'ograniczenie', missing: 'brak danych', unverified: 'niezweryfikowane', failed: 'błąd źródła', stale: 'nieaktualne' }[check.state] : '';
        return <label key={token}><input type="checkbox" checked={acknowledgments.includes(token)} onChange={event => setAcknowledgments(event.target.checked ? [...acknowledgments, token] : acknowledgments.filter(value => value !== token))} />Przyjmuję kwalifikacje {check?.kind}: {state}; zakres {check?.lineIds.join(', ') || 'niezweryfikowany'}. {check?.reasons.join(' ')}</label>;
      })}
      <Button type="button" disabled={!canConfirm} onClick={() => submit('confirm')}>Potwierdź zamówienie</Button>
    </fieldset>}
    {order && <section className={styles.section}><h3>Historia wersji i weryfikacji</h3>
      <ul>{order.revisions.docs.map(row => <li key={row.id}><Link href={`${path}?revision=${row.id}`}>Wersja v{row.version} · {row.createdAt}</Link></li>)}</ul>
      <nav aria-label="Strony wersji">{order.revisions.hasPrevPage && <Link href={historyHref({ revisionPage: order.revisions.page - 1 })}>Poprzednia strona wersji</Link>}{order.revisions.hasNextPage && <Link href={historyHref({ revisionPage: order.revisions.page + 1 })}>Następna strona wersji</Link>}</nav>
      <ul>{order.verifications.docs.map(row => <li key={row.id}><Link href={`${path}?revision=${row.revisionId}&verification=${row.id}`}>Weryfikacja #{row.id} · wersja #{row.revisionId} · {row.createdAt}</Link></li>)}</ul>
      <nav aria-label="Strony weryfikacji">{order.verifications.hasPrevPage && <Link href={historyHref({ verificationPage: order.verifications.page - 1 })}>Poprzednia strona weryfikacji</Link>}{order.verifications.hasNextPage && <Link href={historyHref({ verificationPage: order.verifications.page + 1 })}>Następna strona weryfikacji</Link>}</nav>
    </section>}
    <section className={styles.section}><h3>Ostatnie zapisane wersje</h3>{!initial.recent.docs.length && <p>Brak wersji na tej stronie.</p>}
      <ul>{initial.recent.docs.map(row => <li key={row.id}><Link href={`/b2b-orders/${encodeURIComponent(row.orderKey)}?revision=${row.id}`}>Zamówienie {row.orderKey} v{row.version}</Link></li>)}</ul>
      <nav aria-label="Strony ostatnich wersji">{initial.recent.hasPrevPage && <Link href={`${order ? historyHref({ recentPage: initial.recent.page - 1 }) : `/b2b-orders?recentPage=${initial.recent.page - 1}`}`}>Poprzednia strona ostatnich wersji</Link>}{initial.recent.hasNextPage && <Link href={`${order ? historyHref({ recentPage: initial.recent.page + 1 }) : `/b2b-orders?recentPage=${initial.recent.page + 1}`}`}>Następna strona ostatnich wersji</Link>}</nav>
    </section>
  </div></FieldErrors>;
}
