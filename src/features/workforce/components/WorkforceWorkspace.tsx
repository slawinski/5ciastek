'use client';
// Operate: inherit the bakery's borders/yellow notices. People and shifts are
// edited as typed rows; saved draft, official publication and history stay separate.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { loadWorkforceAction, saveWorkforceAction, publishWorkforceAction } from '../workforce.actions';
import { freezeSchedule, type ScheduleSnapshot } from '../snapshot';
import { scheduleInputSchema, type ScheduleInput, type SaveScheduleCommand, type PublicationCommand } from '../schema';
import WorkerForm, { emptyPoint, fieldId, fieldLabel } from './WorkerForm';
import ShiftForm from './ShiftForm';
import ScheduleCalendar from './ScheduleCalendar';
import styles from './WorkforceWorkspace.module.css';
type Loaded = Extract<Awaited<ReturnType<typeof loadWorkforceAction>>, { ok: true }>;
type Plan = Loaded['plan'];
export default function WorkforceWorkspace({ initial, scheduleKey, pinned = false }: { initial: Loaded; scheduleKey: string | null; pinned?: boolean }) {
  const router = useRouter(), [plan, setPlan] = useState<Plan>(initial.plan);
  const [draft, setDraft] = useState<ScheduleInput>(initial.plan?.head.body.input ?? { name: '', zone: 'Europe/Warsaw', workers: [], shifts: [] });
  const [preview, setPreview] = useState<ScheduleSnapshot | null>(null), [source, setSource] = useState<'draft' | 'official'>('draft');
  const [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [failure, setFailure] = useState<{ message: string; fields: { path: string; message: string }[] } | null>(null);
  const generation = useRef(0), key = useRef(crypto.randomUUID()), pendingSave = useRef<SaveScheduleCommand | null>(null), pendingPublication = useRef<PublicationCommand | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => { generation.current++; }, []);
  useEffect(() => { if (failure) { const path = failure.fields[0]?.path; const input = path ? document.getElementById(fieldId(path)) ?? document.getElementById(fieldId(`${path}.local`)) ?? document.getElementById(fieldId(`${path}.start.local`)) : null; (input ?? errorRef.current)?.focus(); } }, [failure]);
  const dirty = !plan || JSON.stringify(draft) !== JSON.stringify(plan.head.body.input);
  function edit(value: ScheduleInput) { setDraft(value); setPreview(null); setFailure(null); setNotice(''); pendingSave.current = null; pendingPublication.current = null; }
  function apply(value: NonNullable<Plan>) { setPlan(value); setDraft(value.head.body.input); setPreview(null); pendingSave.current = null; pendingPublication.current = null; }
  async function save() {
    if (busy) return;
    const checked = scheduleInputSchema.safeParse(draft);
    if (!checked.success) { setFailure({ message: 'Sprawdź pola osób, zmian i przerw.', fields: checked.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.code === 'custom' ? issue.message : 'Niepoprawna wartość pola.' })) }); return; }
    const command = pendingSave.current ?? { scheduleKey: scheduleKey ?? key.current, requestKey: crypto.randomUUID(), expectedVersion: plan?.head.version ?? 0, expectedReceiptId: plan?.current?.id ?? null, input: checked.data };
    pendingSave.current = command; const current = generation.current; setBusy(true); setFailure(null);
    try { const result = await saveWorkforceAction(command); if (current !== generation.current) return; if (!result.ok) setFailure(result); else { apply(result.plan); setNotice(`Potwierdzono zapis wersji ${result.result.version}. Publikacja jest osobną czynnością.`); if (scheduleKey === null) router.replace(`/workforce/${encodeURIComponent(command.scheduleKey)}`); } } catch { if (current === generation.current) setFailure({ message: 'Nie potwierdzono zapisu. Ponów tę samą operację lub otwórz historię.', fields: [] }); } finally { if (current === generation.current) setBusy(false); }
  }
  async function publish(kind: 'publish' | 'cancel') {
    if (!plan || busy || dirty) return;
    const command: PublicationCommand = { scheduleKey: plan.head.scheduleKey, requestKey: pendingPublication.current?.requestKey ?? crypto.randomUUID(), expectedVersion: plan.head.version, expectedReceiptId: plan.current?.id ?? null, revisionId: kind === 'publish' ? plan.head.id : plan.official?.id ?? 0, kind, reason: kind === 'cancel' ? reason : '' };
    if (pendingPublication.current && JSON.stringify({ ...pendingPublication.current, requestKey: '' }) !== JSON.stringify({ ...command, requestKey: '' })) command.requestKey = crypto.randomUUID();
    pendingPublication.current = command; const current = generation.current; setBusy(true); setFailure(null);
    try { const result = await publishWorkforceAction(command); if (current !== generation.current) return; if (!result.ok) setFailure(result); else { apply(result.plan); setNotice(`Potwierdzono ${result.result.kind === 'publish' ? 'publikację' : 'anulowanie'} rekordu wersji #${result.result.revisionId}. Aktualny stan wskazano oddzielnie.`); } } catch { if (current === generation.current) setFailure({ message: 'Nie potwierdzono publikacji/anulowania. Sprawdź historię lub ponów tę samą operację.', fields: [] }); } finally { if (current === generation.current) setBusy(false); }
  }
  const body = pinned ? plan?.selected?.body : source === 'official' ? plan?.official?.body : preview ?? plan?.head.body;
  const historyHref = (page: number) => plan ? `/workforce/${encodeURIComponent(plan.head.scheduleKey)}?page=${page}${pinned && plan.selected ? `&revision=${plan.selected.id}` : ''}` : '/workforce';
  return <div className={styles.workspace}>
    <p className={styles.notice}>Plan operacyjny, nie obecność, płace ani formalna ewidencja. Zastosowanie prawa, norm, odpoczynku i form współpracy pozostaje niezweryfikowaną bramką rzeczywistego użycia. Reguła płatności przerwy jest jawnym założeniem.</p>
    <nav aria-label="Grafiki"><Link href="/workforce">Nowy grafik / ostatnie wersje</Link>{initial.recent.docs.map(row => <Link key={row.id} href={`/workforce/${encodeURIComponent(row.scheduleKey)}?revision=${row.id}`}>Grafik {row.scheduleKey} v{row.version}</Link>)}
      {initial.recent.page > 1 && <Link href={`/workforce?page=${initial.recent.page - 1}`}>Poprzednia strona ostatnich wersji</Link>}
      {initial.recent.page < initial.recent.totalPages && <Link href={`/workforce?page=${initial.recent.page + 1}`}>Następna strona ostatnich wersji</Link>}
    </nav>
    {notice && <p role="status">{notice}</p>}
    {failure && <div ref={errorRef} tabIndex={-1} role="alert" className={styles.notice}><p>{failure.message}</p><ul>{failure.fields.map((field, index) => <li key={index}>{fieldLabel(field.path)}: {field.message}</li>)}</ul><a href={scheduleKey ? `/workforce/${encodeURIComponent(scheduleKey)}` : '/workforce'}>Otwórz potwierdzony stan (odrzuca lokalne zmiany)</a></div>}
    {plan && <section className={styles.section}><h2>Stan zapisany</h2><p>Szkic: v{plan.head.version}. {plan.official ? `Aktualny opublikowany grafik: v${plan.official.version}.` : 'Brak aktualnego opublikowanego grafiku.'}</p>{plan.current?.kind === 'cancel' && <p>Anulowano wersję #{plan.current.revisionId}: {plan.current.reason}. Autor #{plan.current.actor}, {plan.current.createdAt}.</p>}
      {!pinned && <div className={styles.actions}><Button type="button" onClick={() => setSource('draft')}>Pokaż zapisany szkic</Button><Button type="button" disabled={!plan.official} onClick={() => setSource('official')}>Pokaż aktualną publikację</Button></div>}
      {pinned && <p>Historia tylko do odczytu. <Link href={`/workforce/${encodeURIComponent(plan.head.scheduleKey)}`}>Wróć do szkicu i aktualnego stanu</Link></p>}
    </section>}
    {!pinned && <form onSubmit={event => { event.preventDefault(); void save(); }}><fieldset disabled={busy}><legend>Ręczny szkic {dirty ? '— zmiany niezapisane' : '— zgodny z zapisem'}</legend>
      <InputField id={fieldId('name')} name="name" label="Nazwa grafiku" value={draft.name} onChange={event => edit({ ...draft, name: event.target.value })} /><InputField id={fieldId('zone')} name="zone" label="Strefa zakładu" value={draft.zone} onChange={event => edit({ ...draft, zone: event.target.value })} />
      {draft.workers.map((worker, index) => <WorkerForm key={worker.id} worker={worker} index={index} onChange={value => edit({ ...draft, workers: draft.workers.map(row => row.id === value.id ? value : row) })} onRemove={() => edit({ ...draft, workers: draft.workers.filter(row => row.id !== worker.id), shifts: draft.shifts.filter(row => row.workerId !== worker.id) })} />)}
      <Button type="button" onClick={() => edit({ ...draft, workers: [...draft.workers, { id: crypto.randomUUID(), label: '', role: '', engagement: 'unknown', skills: [], availability: { known: false, intervals: [] } }] })}>Dodaj osobę</Button>
      {draft.shifts.map((shift, index) => <ShiftForm key={shift.id} shift={shift} index={index} workers={draft.workers} onChange={value => edit({ ...draft, shifts: draft.shifts.map(row => row.id === value.id ? value : row) })} onRemove={() => edit({ ...draft, shifts: draft.shifts.filter(row => row.id !== shift.id) })} />)}
      <Button type="button" disabled={!draft.workers.length} onClick={() => edit({ ...draft, shifts: [...draft.shifts, { id: crypto.randomUUID(), workerId: draft.workers[0].id, start: emptyPoint(), end: emptyPoint(), breaks: [], positionLabel: '' }] })}>Dodaj zmianę</Button><Button type="submit">Zapisz następną wersję szkicu</Button>
      <Button type="button" onClick={() => { const parsed = scheduleInputSchema.safeParse(draft); if (parsed.success) { setPreview(freezeSchedule(parsed.data)); setSource('draft'); } else setFailure({ message: 'Sprawdź formularz przed obliczeniem.', fields: parsed.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.code === 'custom' ? issue.message : 'Niepoprawna wartość pola.' })) }); }}>Przelicz bez zapisu</Button>
    </fieldset></form>}
    {!pinned && plan && <fieldset disabled={busy}><legend>Jawna publikacja / anulowanie</legend><p>Niezapisane zmiany nie mogą być publikowane. Ponowna aktywacja anulowanej wersji wymaga zapisu następnej wersji.</p><Button type="button" disabled={dirty || plan.headPublished} onClick={() => void publish('publish')}>Opublikuj zapisaną wersję</Button><InputField id={fieldId('reason')} name="reason" label="Powód anulowania aktualnej publikacji" value={reason} onChange={event => setReason(event.target.value)} /><Button type="button" disabled={dirty || !plan.official || !reason.trim()} onClick={() => void publish('cancel')}>Anuluj aktualną publikację</Button></fieldset>}
    {busy && <p role="status">Oczekiwanie na potwierdzenie serwera…</p>}
    {body && <ScheduleCalendar key={`${source}-${pinned ? plan?.selected?.id : preview ? 'local' : source === 'official' ? plan?.official?.id : plan?.head.id}`} body={body} label={pinned ? `Historyczna wersja ${plan?.selected?.version}` : preview && source === 'draft' ? 'Podgląd niezapisanego szkicu' : source === 'official' ? `Opublikowana wersja ${plan?.official?.version}` : `Zapisany szkic v${plan?.head.version}`} />}
    {plan && <section className={styles.section}><h2>Historia</h2><ul>{plan.history.docs.map(row => <li key={row.id}><Link href={`/workforce/${encodeURIComponent(plan.head.scheduleKey)}?revision=${row.id}`}>Wersja {row.version}</Link> · autor #{row.actor}, {row.createdAt}</li>)}</ul><ul>{plan.receipts.docs.map(row => <li key={row.id}>{row.kind === 'publish' ? 'Publikacja' : 'Anulowanie'} #{row.id}, rekord wersji #{row.revisionId}, autor #{row.actor}, {row.createdAt} {row.reason}</li>)}</ul>{plan.history.page > 1 && <Link href={historyHref(plan.history.page - 1)}>Poprzednia strona historii</Link>} {plan.history.page < Math.max(plan.history.totalPages, plan.receipts.totalPages) && <Link href={historyHref(plan.history.page + 1)}>Następna strona historii</Link>}</section>}
  </div>;
}
