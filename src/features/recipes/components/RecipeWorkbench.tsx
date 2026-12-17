import Link from 'next/link';
import type { RecorderSiteOption } from '@/features/production-records/access';
import GuidedStart from '@/features/production-records/GuidedStart';
import { batchStartHref } from '@/features/production-records/start-handoff';
import { useMemo, useState, type ReactNode, type Ref } from 'react';
import Button from '@/components/Button';
import { calculatePortionPlan, type PortionChoices } from '../portion-plan';
import { scaleRecipe, scaleRecipeForPortions } from '../scaling';
import type { Publication } from './Catalog';
import BakingProfileSettings from './BakingProfileSettings';
import styles from './Catalog.module.css';

type Unit = 'g' | 'kg' | '%';
const formatters = {
  g: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 3 }),
  kg: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 6 }),
};
const number = (value: string, unit: 'g' | 'kg' = 'g') => formatters[unit].format(Number(value) / (unit === 'kg' ? 1000 : 1));
type FormatSelection = { pieces: number; division: PortionChoices[number]['division'] };
const presets = [5, 10, 20, 30];
const breadPresets = [10, 20, 30];
const toastLoafId = 'brioche-tostowy';
const stepperOnlyFormats = new Set([toastLoafId, 'zytni-100-bochenek', 'zytni-razowy-bochenek']);
const defaultFormat = (pieces: number): FormatSelection => ({ pieces, division: 'manual-remainder' });
const hasRemainder = (pieces: number, capacity?: number) => capacity !== undefined && pieces % capacity !== 0;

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

function PortionStepper({ name, pieces, onStep }: { name: string; pieces: number; onStep: (delta: -1 | 1) => void }) {
  return <div className={styles.portionStepper}>
    <button type="button" aria-label={`${name}: odejmij jedną sztukę`} disabled={pieces === 0} onClick={() => onStep(-1)}>−</button>
    <span className={styles.stepperCount}><strong>{pieces}</strong></span>
    <button type="button" aria-label={`${name}: dodaj jedną sztukę`} disabled={pieces === Number.MAX_SAFE_INTEGER} onClick={() => onStep(1)}>+</button>
  </div>;
}

export default function RecipeWorkbench({ publication, versions, desktop, headingRef, onVersionChange, onBack, startSites }: Props) {
  const [target, setTarget] = useState(10);
  const [unit, setUnit] = useState<Unit>('g');
  const [selectedSite, setSelectedSite] = useState('');
  const { snapshot, version } = publication;
  const quantityPresets = /^chleb\b/i.test(snapshot.name) ? breadPresets : presets;
  const [selection, setSelection] = useState({ publicationId: publication.id, rows: new Map<string, FormatSelection>() });
  if (selection.publicationId !== publication.id) setSelection({ publicationId: publication.id, rows: new Map() });
  const formats = snapshot.formats;
  const defaultPieces = formats?.length === 1 ? 10 : 0;
  const defaultPiecesFor = (id: string) => id === toastLoafId ? 0 : defaultPieces;
  const { portions, plan, result, error } = useMemo(() => {
    if (!formats?.length) return { result: scaleRecipe(snapshot, target) };
    const portions: PortionChoices = [];
    for (const format of formats) {
      const { pieces, division } = selection.rows.get(format.id) ?? defaultFormat(format.id === toastLoafId ? 0 : defaultPieces);
      if (pieces > 0) portions.push({ formatId: format.id, pieces,
        division: hasRemainder(pieces, format.dividerCapacity) ? division : 'manual-remainder' });
    }
    if (!portions.length) return {};
    try {
      const plan = calculatePortionPlan(snapshot, portions);
      return { portions, plan, result: scaleRecipeForPortions(snapshot, plan) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Nie można przeliczyć planu podziału.' };
    }
  }, [defaultPieces, formats, selection.rows, snapshot, target]);
  const start = result && { publicationId: String(publication.id), plannedPieces: result.target, ...(portions && { portions }) };
  const formatted = Boolean(formats?.length);
  const siteId = startSites.length === 1 ? startSites[0].id
    : formatted ? startSites.find(site => site.id === selectedSite)?.id : undefined;
  const legacyHref = !formatted && !siteId && start ? batchStartHref(start) : undefined;
  const weightUnit = unit === 'g' ? 'g' : 'kg';

  function updateFormat(id: string, input: FormatSelection) {
    setSelection(previous => ({ ...previous, rows: new Map(previous.rows).set(id, input) }));
  }

  function stepFormat(id: string, delta: -1 | 1) {
    setSelection(previous => {
      const current = previous.rows.get(id) ?? defaultFormat(defaultPiecesFor(id));
      const pieces = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, current.pieces + delta));
      return { ...previous, rows: new Map(previous.rows).set(id, { ...current, pieces }) };
    });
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
         <div className={styles.portionFormats}>{formats.map(format => {
           const input = selection.rows.get(format.id) ?? defaultFormat(defaultPiecesFor(format.id));
           const counts = stepperOnlyFormats.has(format.id) ? [] : format.id === 'zurawina-bochenek' ? [7, 14]
             : formats.length > 1 && format.dividerCapacity === undefined ? [1, ...quantityPresets] : quantityPresets;
           return <fieldset key={format.id} className={styles.portionFormat}>
             <legend>{format.name} · {number(format.doughGrams)} g/szt.</legend>
             <div className={`${styles.controls} ${styles.portionControls}`}>
               <PortionStepper name={format.name} pieces={input.pieces} onStep={delta => stepFormat(format.id, delta)} />
               {counts.map(count =>
                <Button key={count} type="button" className={styles.portionPreset} aria-label={`${count} szt.`} aria-pressed={input.pieces === count}
                  onClick={() => updateFormat(format.id, { ...input, pieces: count })}>{count}</Button>)}
               {counts.length > 0 && formats.length > 1 && input.pieces > 0 && <Button type="button" onClick={() => updateFormat(format.id, defaultFormat(0))}>Pomiń</Button>}
             </div>
             {hasRemainder(input.pieces, format.dividerCapacity) && <label className={styles.cycleSwitch}>
              <input type="checkbox" role="switch" aria-label={`Pełny dodatkowy cykl: ${format.name}`} checked={input.division === 'extra-cycle'}
                onChange={event => updateFormat(format.id, { ...input, division: event.target.checked ? 'extra-cycle' : 'manual-remainder' })} />
              <span className={styles.cycleTrack} aria-hidden="true" />
              Pełny dodatkowy cykl
            </label>}
           </fieldset>;
        })}</div>
      </fieldset> : <fieldset className={styles.fieldset}>
        <legend>Docelowa liczba sztuk</legend>
         <div className={styles.controls}>{quantityPresets.map(count =>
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
        </> : <span>{error ?? 'Wybierz liczbę sztuk, aby przeliczyć masę ciasta.'}</span>}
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
       <GuidedStart siteId={siteId} payload={start} className={styles.createBatch} startLabel="Rozpocznij partię" fallback={
        legacyHref ? <Link className={styles.createBatch} href={legacyHref} prefetch={false}>Utwórz partię <span aria-hidden="true">→</span></Link>
          : formatted && !startSites.length ? <p>To konto nie ma dostępnych zakładów do utworzenia partii.</p> : undefined
      } />
       <section className={styles.weighing} aria-labelledby="recipe-weighing">
         <h4 id="recipe-weighing">Składniki do odważenia</h4>
         {result && <fieldset className={styles.fieldset}>
          <legend>Jednostka i widok</legend>
           <div className={`${styles.controls} ${styles.unitControls}`}>{(['g', 'kg', '%'] as const).map(value =>
             <Button key={value} type="button" aria-label={value === '%' ? '% piekarskie' : undefined}
               aria-pressed={unit === value} onClick={() => setUnit(value)}>{value.toUpperCase()}</Button>)}
          </div>
         </fieldset>}
        <div className={styles.tableScroll}>
        <table className={styles.table} aria-labelledby="recipe-weighing">
           <thead><tr><th scope="col">Surowiec</th>{result && <th scope="col">{plan ? 'Masa dla planu' : `Masa dla ${target} szt.`}</th>}{result && unit === '%' && <th scope="col">%</th>}<th scope="col">Baza (g)</th></tr></thead>
           <tbody>{snapshot.ingredients.map((row, index) => {
             const scaled = result?.ingredients[index];
             return <tr key={`${row.ingredientId}-${index}`}>
               <th scope="row">{row.name}</th>
               {scaled && <td><strong>{number(scaled.grams, weightUnit)} {weightUnit}</strong></td>}
               {scaled && unit === '%' && <td>{scaled.percent === null ? 'Brak danych' : `${scaled.percent}%`}</td>}
               <td>{number(row.mass)}</td>
             </tr>;
           })}</tbody>
        </table>
        </div>
      </section>
       {result && result.missing.length > 0 && <section className={styles.notice} role="status"><h4>Niepełne dane kompozycji</h4><ul>{result.missing.map(item => <li key={item}>{item}</li>)}</ul><p>Procenty, mąka łącznie i hydracja nie są potwierdzone. Znane masy do odważenia pozostają widoczne.</p></section>}
       {unit === '%' && result?.flourGrams && <section className={styles.notice}><h4>Mąka łącznie: {number(result.flourGrams, 'kg')} kg</h4><p>Hydracja: {result.hydration}%</p><ul>{result.flours.map(flour => <li key={flour.name}>{flour.name}: {flour.percent}% · {number(flour.grams, 'kg')} kg</li>)}</ul><p>Podział analityczny obejmuje mąkę w zakwasie. Nie jest dodatkową listą ważenia.</p></section>}
      </div>
      <div className={styles.secondary}>
        <RecipeSection title="Proces" desktop={desktop}>
          <ol>{snapshot.process.map((step, index) => <li key={index}>{step.instruction}</li>)}</ol>
        </RecipeSection>
        {snapshot.bakingProfileId !== undefined && <RecipeSection title="Nastawy wypieku" desktop={desktop}>
          {publication.bakingProfile ? <>
            <BakingProfileSettings profile={publication.bakingProfile} />
            <p>Aktualne nastawy przypisanego profilu. Wersję użytą przy wypieku znajdziesz na karcie partii.</p>
          </> : <p>Nastawy przypisanego profilu są niedostępne.</p>}
        </RecipeSection>}
        <section className={styles.recipeNotes} aria-labelledby="recipe-description">
          <h4 id="recipe-description">Opis receptury</h4>
          <p className={styles.recipeReference}><strong>v{version}</strong> · Baza: {snapshot.yield} szt. / {number(snapshot.totalGrams)} g ciasta</p>
          <p className={styles.recipeDescription}>{snapshot.description}</p>
          <details className={styles.publicationHistory}>
            <summary>Historia publikacji</summary>
            <div className={styles.controls} role="group" aria-label="Wybierz wersję">
              {versions.map(doc => <Button key={doc.id} type="button" aria-pressed={doc.id === publication.id}
                onClick={() => onVersionChange(doc.id)}>v{doc.version}</Button>)}
            </div>
          </details>
        </section>
      </div>
      <p className={styles.note}>Przeliczenie nie zapisuje receptury, planu ani partii.</p>
    </div>
  </article>;
}
