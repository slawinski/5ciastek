import Link from 'next/link';
import GuidedStart from '@/features/production-records/GuidedStart';
import { useMemo, useState, type ReactNode, type Ref } from 'react';
import Button from '@/components/Button';
import { scaleRecipe } from '../scaling';
import type { Publication } from './Catalog';
import styles from './Catalog.module.css';

type Unit = 'g' | 'kg' | '%';
const formatters = {
  g: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 3 }),
  kg: new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 6 }),
};
const number = (value: string, unit: 'g' | 'kg' = 'g') => formatters[unit].format(Number(value) / (unit === 'kg' ? 1000 : 1));

interface Props {
  quickStartSite?: string;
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

export default function RecipeWorkbench({ publication, versions, desktop, headingRef, onVersionChange, onBack, quickStartSite }: Props) {
  const [target, setTarget] = useState(10);
  const [unit, setUnit] = useState<Unit>('g');
  const { snapshot, version } = publication;
  const result = useMemo(() => scaleRecipe(snapshot, target), [snapshot, target]);
  const weightUnit = unit === 'g' ? 'g' : 'kg';

  return <article className={styles.workbench} aria-label="Szczegóły receptury">
    {!desktop && <button type="button" className={styles.back} onClick={onBack}><span aria-hidden="true">← </span>Wróć do katalogu</button>}
    <div className={`${styles.panel} ${styles.recipePanel}`}>
      <header className={styles.recipeHeader}>
        <h3 ref={headingRef} tabIndex={-1} aria-describedby="active-recipe-version">{snapshot.name}</h3>
        <p id="active-recipe-version">Opublikowana wersja <strong>v{version}</strong></p>
      </header>
      <div className={styles.ingredients}>
      <fieldset className={styles.fieldset}>
        <legend>Docelowa liczba sztuk</legend>
        <div className={styles.controls}>{[10, 15, 20, 30].map(count =>
          <Button key={count} type="button" aria-pressed={target === count} onClick={() => setTarget(count)}>{count} szt.</Button>)}
        </div>
      </fieldset>
      <div className={styles.result} role="status" aria-atomic="true">
        <strong>{target} szt. · {number(result.totalGrams, 'kg')} kg ciasta</strong>
        <span>Porcja ciasta: {number(result.portionGrams)} g</span>
      </div>
      {quickStartSite ? <GuidedStart siteId={quickStartSite} publicationId={String(publication.id)} plannedPieces={target} className={styles.createBatch} />
        : <Link className={styles.createBatch} href={`/production-records?${new URLSearchParams({ publicationId: String(publication.id), plannedPieces: String(target) })}`}
          prefetch={false}>Utwórz partię <span aria-hidden="true">→</span></Link>}
      <section className={styles.weighing} aria-labelledby="recipe-weighing">
        <h4 id="recipe-weighing">Składniki do odważenia</h4>
        <fieldset className={styles.fieldset}>
          <legend>Jednostka i widok</legend>
          <div className={styles.controls}>{(['g', 'kg', '%'] as const).map(value =>
            <Button key={value} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)}>{value === '%' ? '% piekarskie' : value}</Button>)}
          </div>
        </fieldset>
        <div className={styles.tableScroll}>
        <table className={styles.table} aria-labelledby="recipe-weighing">
          <thead><tr><th scope="col">Surowiec</th><th scope="col">Masa dla {target} szt.</th>{unit === '%' && <th scope="col">%</th>}<th scope="col">Baza (g)</th></tr></thead>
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
