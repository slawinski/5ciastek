'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { PageLayout } from '@/components/PageLayout';
import { InputField } from '@/components/InputField';
import Button from '@/components/Button';
import { loadPlanWorkspaceAction, savePlanAction, approvePlanAction } from '../plan.actions';
import { savePlanSchema, type SavePlanCommand, type ApprovePlanCommand } from '../schema';
import { planFailure, type PlanFailure } from '../validation';
import type { PlanRead, PlanRevision } from '../service';
import { scaleRecipe } from '@/features/recipes/scaling';
import type { Snapshot } from '@/features/recipes/schema';
import styles from './PlanWorkspace.module.css';

interface ItemForm { id: string; publicationId: number; quantity: string; local: string; offset: string; zone: string; sku?: string }
type Workspace = Extract<Awaited<ReturnType<typeof loadPlanWorkspaceAction>>, { ok: true }>;
const emptyItem = (): ItemForm => ({ id: crypto.randomUUID(), publicationId: 0, quantity: '20', local: '', offset: '', zone: '' });
const editItems = (revision: PlanRevision): ItemForm[] => revision.body.items.map(item => ({ id: item.id, publicationId: item.publicationId, quantity: String(item.quantity), ...item.deadline, sku: item.sku }));
const inputItems = (items: ItemForm[]) => items.map(item => ({ id: item.id, publicationId: item.publicationId, quantity: Number(item.quantity), deadline: { local: item.local.length === 16 ? `${item.local}:00` : item.local, offset: item.offset, zone: item.zone }, ...(item.sku ? { sku: item.sku } : {}) }));
const massFormatters = {
  g: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 3 }),
  kg: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 6 }),
};
const mass = (grams: string, unit: 'g' | 'kg') => `${massFormatters[unit].format(Number(grams) / (unit === 'g' ? 1 : 1000))} ${unit}`;

function Weighing({ snapshot, quantity, unit, saved }: { snapshot: Snapshot; quantity: number; unit: 'g' | 'kg'; saved?: PlanRevision['body']['items'][number]['scaled'] }) {
  const scaled = saved ?? (Number.isSafeInteger(quantity) && quantity > 0 ? scaleRecipe(snapshot, quantity) : null);
  if (!scaled) return <p>Podaj dodatnią całkowitą liczbę sztuk, aby zobaczyć masy.</p>;
  return <div><p><strong>{quantity} szt. · {mass(scaled.totalGrams, unit)} ciasta</strong></p>
    <ul className={styles.weighing}>{scaled.ingredients.map((ingredient, index) => <li key={index}><span>{ingredient.name}</span><strong>{mass(ingredient.grams, unit)}</strong></li>)}</ul>
    {scaled.missing.length > 0 && <p>Niepełne dane kompozycji: {scaled.missing.join('; ')}. Znane masy pozostają dostępne; procenty i hydracja nie są potwierdzone.</p>}
  </div>;
}

/** Omit planKey for a new plan; revisionId selects immutable, read-only history. */
export default function PlanWorkspace({ planKey = null, revisionId = null }: { planKey?: string | null; revisionId?: number | null }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [plan, setPlan] = useState<PlanRead | null>(null);
  const [items, setItems] = useState<ItemForm[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<PlanFailure | null>(null);
  const [notice, setNotice] = useState('');
  const [unit, setUnit] = useState<'g' | 'kg'>('g');
  const [savedKey, setSavedKey] = useState<string | null>(planKey);
  const generation = useRef(0);
  const newKey = useRef<string | null>(null);
  const pendingSave = useRef<{ content: string; command: SavePlanCommand } | null>(null);
  const pendingApproval = useRef<ApprovePlanCommand | null>(null);
  const load = useCallback(async () => {
    const current = ++generation.current; setLoading(true); setFailure(null); setNotice(''); setWorkspace(null); setPlan(null); setItems([]); setBusy(false);
    pendingSave.current = null; pendingApproval.current = null; newKey.current = null; setSavedKey(planKey);
    try {
      const result = await loadPlanWorkspaceAction(planKey);
      if (current !== generation.current) return;
      if (!result.ok) { setFailure(result); return; }
      setWorkspace(result); setPlan(result.plan); setItems(result.plan ? editItems(result.plan.revisions[0]) : [emptyItem()]);
    } catch { if (current === generation.current) setFailure(planFailure(new Error())); }
    finally { if (current === generation.current) setLoading(false); }
  }, [planKey]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load, revisionId]);
  const head = plan?.revisions[0];
  const selected = revisionId === null ? head : plan?.revisions.find(row => row.id === revisionId);
  const currentRevision = plan?.revisions.find(row => row.id === plan.current?.revisionId);
  const dirty = !head || JSON.stringify(inputItems(items)) !== JSON.stringify(inputItems(editItems(head)));
  function showFailure(result: PlanFailure) {
    setFailure(result);
    const path = result.fields[0]?.path;
    if (path) document.getElementById(`plan-${path}`)?.focus();
  }
  function update(index: number, patch: Partial<ItemForm>) { setItems(previous => previous.map((item, position) => position === index ? { ...item, ...patch } : item)); setFailure(null); setNotice(''); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNotice(''); setFailure(null);
    newKey.current ??= crypto.randomUUID();
    const base = { planKey: savedKey ?? newKey.current, expectedVersion: head?.version ?? 0, items: inputItems(items) };
    const content = JSON.stringify(base);
    if (pendingSave.current?.content !== content) pendingSave.current = { content, command: { ...base, requestKey: crypto.randomUUID() } };
    const command = pendingSave.current.command;
    const parsed = savePlanSchema.safeParse(command);
    if (!parsed.success) { showFailure(planFailure(parsed.error)); return; }
    const current = generation.current; setBusy(true);
    try {
      const result = await savePlanAction(command); if (current !== generation.current) return;
      if (!result.ok) { showFailure(result); return; }
      setPlan(result.plan); setSavedKey(command.planKey); setItems(editItems(result.plan.revisions[0])); pendingSave.current = null; pendingApproval.current = null;
      setNotice(`Zapisano szkic v${result.revision.version}. Zapis nie jest zatwierdzeniem.`);
    } catch { if (current === generation.current) showFailure(planFailure(new Error())); }
    finally { if (current === generation.current) setBusy(false); }
  }
  async function approve() {
    if (!head || !savedKey || dirty) return;
    pendingApproval.current ??= { planKey: savedKey, revisionId: head.id, expectedApprovalId: plan?.current?.id ?? null, requestKey: crypto.randomUUID() };
    const current = generation.current; setBusy(true); setNotice(''); setFailure(null);
    try {
      const result = await approvePlanAction(pendingApproval.current); if (current !== generation.current) return;
      if (!result.ok) { showFailure(result); return; }
      setPlan(result.plan); setItems(editItems(result.plan.revisions[0])); pendingSave.current = null; pendingApproval.current = null;
      setNotice(`Potwierdzono zatwierdzenie zapisanej wersji #${result.approval.revisionId}. Aktualna zatwierdzona wersja jest wskazana osobno.`);
    } catch { if (current === generation.current) showFailure(planFailure(new Error())); }
    finally { if (current === generation.current) setBusy(false); }
  }
  return <PageLayout title="Plany produkcji"><div className={styles.workspace}>
    <p>Zapisz ilości i terminy, następnie zatwierdź konkretną wersję. Zatwierdzenie nie potwierdza wykonalności, nie tworzy wykonania, grafiku ani zakupu.</p>
    <nav aria-label="Plany produkcji" className={styles.links}><Link href="/production-plans" onClick={event => { if (planKey === null && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); void load(); } }}>Nowy plan</Link>{workspace?.plans.map(row => <Link key={row.planKey} href={`/production-plans/${encodeURIComponent(row.planKey)}`}>Plan {row.planKey} · v{row.version}</Link>)}</nav>
    {loading && <p role="status">Pobieranie planów i publikacji…</p>}
    {failure && <section role="alert" className={styles.error}><p>{failure.message}</p>{failure.fields.map(field => <p key={field.path} id={`error-${field.path}`}>{field.path}: {field.message}</p>)}<Button onClick={() => void load()} disabled={busy}>Otwórz aktualny stan (odrzuca lokalne zmiany)</Button>{failure.category === 'denied' && <p><Link href="/recipes">Zaloguj się w katalogu receptur</Link></p>}</section>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {workspace && !loading && <>
      <section className={styles.approved} data-testid="current-approval" aria-label="Aktualna zatwierdzona wersja"><h3>Aktualna zatwierdzona wersja</h3>
        {currentRevision ? <><p>Plan {currentRevision.planKey} · v{currentRevision.version} · zatwierdzenie #{plan?.current?.id}</p><ul>{currentRevision.body.items.map(item => <li key={item.id}>{item.snapshot.name} · {item.quantity} szt. · {item.deadline.local} {item.deadline.offset} · {item.deadline.zone}</li>)}</ul></> : <p>Brak zatwierdzonej wersji. Szkic nie jest poleceniem wykonania.</p>}
      </section>
      <div className={styles.links}><label htmlFor="plan-unit">Jednostka masy</label><select id="plan-unit" value={unit} onChange={event => setUnit(event.target.value === 'kg' ? 'kg' : 'g')}><option value="g">g</option><option value="kg">kg</option></select></div>
      {plan && <nav className={styles.links} aria-label="Historia planu"><Link href={`/production-plans/${encodeURIComponent(savedKey ?? '')}`}>Edytuj następcę</Link>{plan.revisions.map(row => <Link key={row.id} href={`/production-plans/${encodeURIComponent(row.planKey)}?revision=${row.id}`}>Historia v{row.version}{plan.current?.revisionId === row.id ? ' — aktualna zatwierdzona' : plan.approvals.some(approval => approval.revisionId === row.id) ? ' — zastąpiona' : ' — szkic'}</Link>)}</nav>}
      {revisionId !== null ? selected ? <article className={styles.editor}><h3>Historia — wersja v{selected.version} (tylko odczyt)</h3>{selected.body.items.map(item => <section key={item.id}><h4>{item.snapshot.name} · publikacja {item.versionKey}</h4><p>Pozycja {item.id} · {item.deadline.local} {item.deadline.offset} · {item.deadline.zone} · UTC {item.deadline.instant} · SKU: {item.sku ?? 'brak mapowania'}</p><Weighing snapshot={item.snapshot} quantity={item.quantity} saved={item.scaled} unit={unit} /></section>)}</article> : <p role="alert">Nie znaleziono wskazanej wersji. Historia nie została zastąpiona najnowszym szkicem.</p> : <form noValidate onSubmit={save} className={styles.editor}>
        <h3>{head ? `Zapisana wersja v${head.version} / szkic następcy` : 'Nowy szkic'}</h3><p>{dirty ? 'Niezapisane zmiany — nie podlegają zatwierdzeniu.' : 'Formularz odpowiada zapisanej wersji.'}</p>
        {!workspace.publications.length && <p role="status">Brak dostępnych publikacji. Opublikuj recepturę lub sprawdź uprawnienia.</p>}
        {items.map((item, index) => {
          const source = workspace.publications.find(row => row.id === item.publicationId);
          const error = (field: string) => failure?.fields.some(row => row.path === `items.${index}.${field}`) ?? false;
          const fieldId = (field: string) => `plan-items.${index}.${field}`;
          return <fieldset key={item.id} disabled={busy} className={styles.item}><legend>Pozycja {index + 1}</legend>
            <label htmlFor={fieldId('publicationId')}>Publikacja — pozycja {index + 1}</label><select id={fieldId('publicationId')} value={item.publicationId} aria-invalid={error('publicationId')} aria-describedby={error('publicationId') ? `error-items.${index}.publicationId` : undefined} onChange={event => update(index, { publicationId: Number(event.target.value) })}><option value={0}>Wybierz opublikowaną wersję</option>{workspace.publications.map(row => <option key={row.id} value={row.id}>{row.snapshot.name} · {row.versionKey}</option>)}</select>
            <div className={styles.fields}><InputField id={fieldId('quantity')} name={`quantity-${index}`} label={`Liczba sztuk — pozycja ${index + 1}`} type="number" step="1" min="1" value={item.quantity} aria-invalid={error('quantity')} aria-describedby={error('quantity') ? `error-items.${index}.quantity` : undefined} onChange={event => update(index, { quantity: event.target.value })} />
              <InputField id={fieldId('deadline.local')} name={`deadline-${index}`} label={`Gotowość lokalna — pozycja ${index + 1}`} type="datetime-local" step="1" value={item.local} aria-invalid={error('deadline.local')} aria-describedby={error('deadline.local') ? `error-items.${index}.deadline.local` : undefined} onChange={event => update(index, { local: event.target.value })} />
              <InputField id={fieldId('deadline.zone')} name={`zone-${index}`} label={`Strefa zakładu (IANA) — pozycja ${index + 1}`} placeholder="Europe/Warsaw" value={item.zone} aria-invalid={error('deadline.zone')} aria-describedby={error('deadline.zone') ? `error-items.${index}.deadline.zone` : undefined} onChange={event => update(index, { zone: event.target.value })} />
              <InputField id={fieldId('deadline.offset')} name={`offset-${index}`} label={`Offset / wystąpienie — pozycja ${index + 1}`} placeholder="+01:00" value={item.offset} aria-invalid={error('deadline.offset')} aria-describedby={error('deadline.offset') ? `error-items.${index}.deadline.offset` : undefined} onChange={event => update(index, { offset: event.target.value })} />
            </div><p>Podaj strefę i offset jawnie. Jesienne 02:30 +02:00 i +01:00 to różne chwile; wiosenna luka jest niedozwolona.</p>
            {source && <Weighing snapshot={source.snapshot} quantity={Number(item.quantity)} unit={unit} />}
            <p>SKU: {item.sku ?? 'brak mapowania'}</p><Button type="button" disabled={items.length === 1} onClick={() => setItems(previous => previous.filter((_, position) => position !== index))}>Usuń pozycję {index + 1}</Button>
          </fieldset>;
        })}
        <div className={styles.links}><Button type="button" disabled={busy || items.length >= 200} onClick={() => setItems(previous => [...previous, emptyItem()])}>Dodaj pozycję</Button><Button type="submit" disabled={busy || !workspace.publications.length}>{busy ? 'Oczekiwanie na potwierdzenie…' : 'Zapisz nową wersję szkicu'}</Button></div>
        {workspace.canApprove && head && <Button type="button" disabled={busy || dirty} onClick={() => void approve()}>Zatwierdź zapisaną wersję v{head.version}</Button>}
        {!workspace.canApprove && <p>Zatwierdzenie wymaga konta kierownika (administratora).</p>}
        {savedKey && <p><Link href={`/production-plans/${encodeURIComponent(savedKey)}`}>Otwórz zapisany plan</Link></p>}
      </form>}
    </>}
  </div></PageLayout>;
}
