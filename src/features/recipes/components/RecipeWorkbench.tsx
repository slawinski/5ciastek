import Link from 'next/link';
import type { RecorderSiteOption } from '@/features/production-records/access';
import GuidedStart from '@/features/production-records/GuidedStart';
import { batchStartHref } from '@/features/production-records/start-handoff';
import { useMemo, useState, type ReactNode, type Ref } from 'react';
import Button from '@/components/Button';
import { calculatePortionPlan, type PortionChoices } from '../portion-plan';
import { scaleRecipe, scaleRecipeForPortions } from '../scaling';
import type { Publication } from './Catalog';
import styles from './Catalog.module.css';

type Unit = 'g' | 'kg' | '%';
const formatters = {
  g: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 3 }),
  kg: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 6 }),
};
const number = (value: string, unit: 'g' | 'kg' = 'g') => formatters[unit].format(Number(value) / (unit === 'kg' ? 1000 : 1));
type FormatInput = { quantity: string; division: PortionChoices[number]['division'] };
const emptyFormat: FormatInput = { quantity: '', division: 'manual-remainder' };
const validQuantity = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value));
const hasRemainder = (value: string, capacity?: number) => capacity !== undefined && validQuantity(value) && Number(value) % capacity !== 0;

interface Props {
  startSites: RecorderSiteOption[];
  publication: Publication;
  versions: Publication[];
  desktop: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  onVersionChange: (id: number) => void;
  onBack: () => void;
}

function RecipeSection({ title, desktop, children }: { title: string; desktop: boolean; children: ReactNode }) {
  return desktop
    ? <section><h4>{title}</h4>{children}</section>
    : <details><summary>{title}</summary>{children}</details>;
}

export default function RecipeWorkbench({ publication, versions, desktop, headingRef, onVersionChange, onBack, startSites }: Props) {
  const [target, setTarget] = useState(10);
  const [unit, setUnit] = useState<Unit>('g');
  const [selectedSite, setSelectedSite] = useState('');
  const { snapshot, version } = publication;
  const [selection, setSelection] = useState({ publicationId: publication.id, rows: new Map<string, FormatInput>() });
  if (selection.publicationId !== publication.id) setSelection({ publicationId: publication.id, rows: new Map() });
  const formats = snapshot.formats;
  const { portions, plan, result, error } = useMemo(() => {
    if (!formats?.length) return { result: scaleRecipe(snapshot, target) };
    const portions: PortionChoices = [];
    for (const format of formats) {
      const { quantity, division } = selection.rows.get(format.id) ?? emptyFormat;
      if (quantity === '') continue;
      if (!validQuantity(quantity)) return { error: 'Wpisz nieujemną, całkowitą liczbę sztuk dla każdego formatu.' };
      const pieces = Number(quantity);
      if (pieces > 0) portions.push({ formatId: format.id, pieces,
        division: hasRemainder(quantity, format.dividerCapacity) ? division : 'manual-remainder' });
    }
    if (!portions.length) return {};
    try {
      const plan = calculatePortionPlan(snapshot, portions);
      return { portions, plan, result: scaleRecipeForPortions(snapshot, plan) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Nie można przeliczyć planu podziału.' };
    }
  }, [formats, selection.rows, snapshot, target]);
  const start = result && { publicationId: String(publication.id), plannedPieces: result.target, ...(portions && { portions }) };
  const formatted = Boolean(formats?.length);
  const siteId = startSites.length === 1 ? startSites[0].id
    : formatted ? startSites.find(site => site.id === selectedSite)?.id : undefined;
  const legacyHref = !formatted && !siteId && start ? batchStartHref(start) : undefined;
  const weightUnit = unit === 'g' ? 'g' : 'kg';

  function updateFormat(id: string, input: FormatInput) {
    setSelection(previous => ({ ...previous, rows: new Map(previous.rows).set(id, input) }));
  }

  return <article className={styles.workbench} aria-label="Szczegóły receptury">
    {!desktop && <button type="button" className={styles.back} onClick={onBack}><span aria-hidden="true">← </span>Wróć do katalogu</button>}
    <div className={`${styles.panel} ${styles.recipePanel}`}>
      <header className={styles.recipeHeader}>
        <h3 ref={headingRef} tabIndex={-1} aria-describedby="active-recipe-version">{snapshot.name}</h3>
        <p id="active-recipe-version">Opublikowana wersja <strong>v{version}</strong></p>
      </header>
      <div className={styles.ingredients}>
      {formats?.length ? <fieldset className={styles.fieldset}>
        <legend>Formaty produktu</legend>
        <p>Wpisz zamówioną liczbę sztuk. Puste pole pomija format.</p>
        <div className={styles.portionFormats}>{formats.map(format => {
          const input = selection.rows.get(format.id) ?? emptyFormat;
          return <div key={format.id} className={styles.portionFormat}>
            <label>{format.name} · {number(format.doughGrams)} g/szt.
              <input aria-label={`Liczba sztuk: ${format.name}`} type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="1" inputMode="numeric"
                value={input.quantity} onChange={event => updateFormat(format.id, { ...input, quantity: event.target.value })} />
            </label>
            {hasRemainder(input.quantity, format.dividerCapacity) && <label className={styles.cycleSwitch}>
              <input type="checkbox" role="switch" aria-label={`Pełny dodatkowy cykl: ${format.name}`} checked={input.division === 'extra-cycle'}
                onChange={event => updateFormat(format.id, { ...input, division: event.target.checked ? 'extra-cycle' : 'manual-remainder' })} />
              <span className={styles.cycleTrack} aria-hidden="true" />
              Pełny dodatkowy cykl
            </label>}
          </div>;
        })}</div>
      </fieldset> : <fieldset className={styles.fieldset}>
        <legend>Docelowa liczba sztuk</legend>
        <div className={styles.controls}>{[10, 15, 20, 30].map(count =>
          <Button key={count} type="button" aria-pressed={target === count} onClick={() => setTarget(count)}>{count} szt.</Button>)}
        </div>
      </fieldset>}
      <div className={styles.result}>
        <div role="status" aria-atomic="true">
        {result ? <>
          <div className={styles.resultTotals}>
            <strong>{result.target} szt.{plan ? ' zamówionych' : ''}</strong>{' '}
            <strong>{number(result.totalGrams, 'kg')} kg ciasta</strong>
          </div>
          {plan ? plan.rows.filter(row => row.excessPieces > 0).map(row => <p key={row.formatId} className={styles.resultNote}>
            <b>Nadmiar:</b> {row.excessPieces} szt. / {number(row.excessGrams)} g{plan.rows.length > 1 && ` · ${row.name}`}
          </p>) : <p className={styles.resultNote}>Porcja ciasta: {number(result.portionGrams)} g</p>}
        </> : <span>{error ?? 'Wpisz liczbę sztuk, aby przeliczyć masę ciasta.'}</span>}
        </div>
        {plan && <details className={styles.resultDetails}>
          <summary>Szczegóły podziału</summary>
          <ul>{plan.rows.map(row => <li key={row.formatId}>
            {row.name}: {row.pieces} szt. zamówionych
            {row.dividerCapacity !== undefined && ` · Cykle: ${row.cycles} po ${row.dividerCapacity} szt.`}
            {' · '}Ręcznie: {row.manualPieces} szt.
            {row.excessPieces > 0 && ` · Nadmiar: ${row.excessPieces} szt. / ${number(row.excessGrams)} g`}
          </li>)}</ul>
        </details>}
      </div>
      {formatted && startSites.length > 1 && <label className={styles.startSite}>Zakład produkcyjny
        <select value={siteId ?? ''} onChange={event => setSelectedSite(event.target.value)}>
          <option value="">Wybierz zakład</option>
          {startSites.map(site => <option key={site.id} value={site.id}>{site.label}</option>)}
        </select>
      </label>}
      <GuidedStart siteId={siteId} payload={start} className={styles.createBatch} fallback={
        legacyHref ? <Link className={styles.createBatch} href={legacyHref} prefetch={false}>Utwórz partię <span aria-hidden="true">→</span></Link>
          : formatted && !startSites.length ? <p>To konto nie ma dostępnych zakładów do utworzenia partii.</p> : undefined
      } />
      {result && <><section className={styles.weighing} aria-labelledby="recipe-weighing">
        <h4 id="recipe-weighing">Składniki do odważenia</h4>
        <fieldset className={styles.fieldset}>
          <legend>Jednostka i widok</legend>
          <div className={styles.controls}>{(['g', 'kg', '%'] as const).map(value =>
            <Button key={value} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)}>{value === '%' ? '% piekarskie' : value}</Button>)}
          </div>
        </fieldset>
        <div className={styles.tableScroll}>
        <table className={styles.table} aria-labelledby="recipe-weighing">
          <thead><tr><th scope="col">Surowiec</th><th scope="col">{plan ? 'Masa dla planu' : `Masa dla ${target} szt.`}</th>{unit === '%' && <th scope="col">%</th>}<th scope="col">Baza (g)</th></tr></thead>
          <tbody>{result.ingredients.map((row, index) => <tr key={`${row.ingredientId}-${index}`}>
            <th scope="row">{row.name}</th>
            <td><strong>{number(row.grams, weightUnit)} {weightUnit}</strong></td>
            {unit === '%' && <td>{row.percent === null ? 'Brak danych' : `${row.percent}%`}</td>}
            <td>{number(row.mass)}</td>
          </tr>)}</tbody>
        </table>
        </div>
      </section>
      {result.missing.length > 0 && <section className={styles.notice} role="status"><h4>Niepełne dane kompozycji</h4><ul>{result.missing.map(item => <li key={item}>{item}</li>)}</ul><p>Procenty, mąka łącznie i hydracja nie są potwierdzone. Znane masy do odważenia pozostają widoczne.</p></section>}
      {unit === '%' && result.flourGrams && <section className={styles.notice}><h4>Mąka łącznie: {number(result.flourGrams, 'kg')} kg</h4><p>Hydracja: {result.hydration}%</p><ul>{result.flours.map(flour => <li key={flour.name}>{flour.name}: {flour.percent}% · {number(flour.grams, 'kg')} kg</li>)}</ul><p>Podział analityczny obejmuje mąkę w zakwasie. Nie jest dodatkową listą ważenia.</p></section>}
      </>}
      </div>
      <div className={styles.secondary}>
        <RecipeSection title="Proces" desktop={desktop}>
          <ol>{snapshot.process.map((step, index) => <li key={index}>{step.instruction}</li>)}</ol>
        </RecipeSection>
        <RecipeSection title="Wersja i opis receptury" desktop={desktop}>
          <label htmlFor="recipe-version">Opublikowana wersja</label>
          <select id="recipe-version" value={publication.id} onChange={event => onVersionChange(Number(event.target.value))}>
            {versions.map(doc => <option key={doc.id} value={doc.id}>v{doc.version}</option>)}
          </select>
          <p>{snapshot.description}</p>
          <p>Baza: {snapshot.yield} szt. · {number(snapshot.totalGrams)} g ciasta</p>
        </RecipeSection>
      </div>
      <p className={styles.note}>Przeliczenie nie zapisuje receptury, planu ani partii.</p>
    </div>
  </article>;
}
