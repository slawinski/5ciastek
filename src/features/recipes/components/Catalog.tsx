'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { z } from 'zod';
import { PageLayout } from '@/components/PageLayout';
import { InputField } from '@/components/InputField';
import Button from '@/components/Button';
import { loginHref } from '@/features/auth/navigation';
import { snapshotSchema } from '../schema';
import { bakingProfileSchema } from '../baking-profile';
import { directFlourBlend, scaleRecipeCard } from '../scaling';
import RecipeWorkbench from './RecipeWorkbench';
import type { RecorderSiteOption } from '@/features/production-records/access';
import styles from './Catalog.module.css';

const publicationSchema = z.object({ id: z.number(), recipe: z.number(), version: z.number().int().positive(), snapshot: snapshotSchema,
  bakingProfile: bakingProfileSchema.optional() });
const responseSchema = z.object({ docs: z.array(publicationSchema) });
const catalogUrl = '/api/publications/catalog';
export type Publication = z.infer<typeof publicationSchema>;
const cardsPerPage = 4;
const cardAccents = ['pink', 'yellow', 'sky-blue', 'apricot', 'lavender', 'green'] as const;

// Match --laptop in src/media-queries.css.
const desktopQuery = '(min-width: 1024px)';
const narrowScreen = () => false;
const desktopScreen = () => window.matchMedia?.(desktopQuery).matches ?? false;
function subscribeToDesktop(change: () => void) {
  const media = window.matchMedia?.(desktopQuery);
  media?.addEventListener('change', change);
  return () => media?.removeEventListener('change', change);
}

function CardName({ id, name }: { id: string; name: string }) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const title = ref.current;
    if (!title) return;
    let active = true;
    function fit() {
      if (!title || !active || !title.clientWidth) return;
      title.style.removeProperty('--card-name-size');
      for (const size of ['1.0625rem', '.9375rem', '.875rem']) {
        if (title.scrollWidth <= title.clientWidth) break;
        title.style.setProperty('--card-name-size', size);
      }
    }
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(title);
    void document.fonts?.ready.then(fit);
    return () => { active = false; observer?.disconnect(); };
  }, [name]);

  return <strong ref={ref} id={id} title={name} className={styles.cardName}>{name}</strong>;
}

export default function Catalog({ startSites = [] }: { startSites?: RecorderSiteOption[] }) {
  const desktop = useSyncExternalStore(subscribeToDesktop, desktopScreen, narrowScreen);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'expired' | 'denied'>('loading');
  const [selected, setSelected] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState(0);
  const returnPoint = useRef<{ top: number; left: number; opener: HTMLButtonElement; keyboard: boolean } | null>(null);
  const wasFocusedScreen = useRef(false);
  const active = publications.find(doc => doc.id === selected);
  const focusedScreen = !desktop && Boolean(active);

  useEffect(() => {
    function onNavigate(event: PopStateEvent) {
      const id: unknown = event.state?.recipeWorkbench;
      const point = returnPoint.current;
      if (point && typeof id === 'number') {
        const scroll = content.current?.closest<HTMLElement>(`.${styles.scroller}`);
        point.top = scroll?.scrollTop ?? 0;
        point.keyboard = document.activeElement === point.opener;
        setSelected(id);
      } else {
        setSelected(null);
      }
    }
    window.addEventListener('popstate', onNavigate);
    return () => window.removeEventListener('popstate', onNavigate);
  }, []);

  useLayoutEffect(() => {
    const scroll = content.current?.closest<HTMLElement>(`.${styles.scroller}`);
    if (focusedScreen) {
      if (scroll) scroll.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    } else if (!desktop && wasFocusedScreen.current && returnPoint.current) {
      const { top, left, opener, keyboard } = returnPoint.current;
      if (scroll) scroll.scrollTop = top;
      if (cards.current) cards.current.scrollLeft = left;
      if (keyboard) {
        const target = opener.isConnected ? opener : searchField.current;
        target?.focus({ preventScroll: true });
      }
    }
    wasFocusedScreen.current = focusedScreen;
  }, [desktop, focusedScreen]);

  function openRecipe(event: MouseEvent<HTMLButtonElement>, id: number) {
    const scroll = content.current?.closest<HTMLElement>(`.${styles.scroller}`);
    returnPoint.current = { top: scroll?.scrollTop ?? 0, left: cards.current?.scrollLeft ?? 0, opener: event.currentTarget, keyboard: event.detail === 0 };
    if (desktop && active) {
      changeVersion(id);
    } else {
      window.history.pushState({ recipeWorkbench: id }, '');
      setSelected(id);
    }
  }

  function changeVersion(id: number) {
    window.history.replaceState({ recipeWorkbench: id }, '');
    setSelected(id);
  }
  const generation = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const beginRequest = useCallback(() => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const current = ++generation.current;
    return { signal: controller.signal, isCurrent: () => generation.current === current && !controller.signal.aborted };
  }, []);
  const load = useCallback(async () => {
    const request = beginRequest();
    setState('loading');
    try {
      const response = await fetch(catalogUrl, { cache: 'no-store', signal: request.signal });
      if (!request.isCurrent()) return;
      if (response.status === 401 || response.status === 403) {
        setPublications([]);
        setSelected(null);
        setState(response.status === 401 ? 'expired' : 'denied');
        return;
      }
      if (!response.ok) throw new Error('Błąd pobrania');
      const body = await response.json();
      if (!request.isCurrent()) return;
      const { docs } = responseSchema.parse(body);
      setPublications(docs);
      setSelected(previous => request.isCurrent() && !docs.some(doc => doc.id === previous) ? null : previous);
      setState('ready');
    } catch { if (request.isCurrent()) setState('error'); }
  }, [beginRequest]);
  useEffect(() => {
    void load();
    return () => { generation.current++; activeRequest.current?.abort(); };
  }, [load]);
  const latest = new Map<number, Publication>();
  for (const publication of publications) {
    const previous = latest.get(publication.recipe);
    if (!previous || previous.version < publication.version) latest.set(publication.recipe, publication);
  }
  const query = search.toLocaleLowerCase('pl');
  const matching = [...latest.values()].filter(doc => doc.snapshot.name.toLocaleLowerCase('pl').includes(query));
  const pages = Math.ceil(matching.length / cardsPerPage);
  function movePage(index: number) {
    const rail = cards.current;
    const first = rail?.children.item(index * cardsPerPage);
    if (!rail || !first || index < 0 || index >= pages) return;
    rail.scrollLeft += first.getBoundingClientRect().left - rail.getBoundingClientRect().left - rail.clientLeft;
  }
  return <PageLayout title="Receptury" containerClassName={styles.scroller}>
    {state === 'loading' && <p role="status">Pobieranie opublikowanych receptur…</p>}
    {state === 'error' && <section role="alert"><h2>Nie udało się pobrać receptur</h2><p>Nie potwierdzono aktualnych danych.</p><Button onClick={() => void load()}>Spróbuj ponownie</Button></section>}
    {state === 'expired' && <section role="alert"><h2>Sesja wygasła</h2><a href={loginHref('/recipes')}>Zaloguj się ponownie</a></section>}
    {state === 'denied' && <p role="alert">Brak dostępu do katalogu receptur.</p>}
    {state === 'ready' && <div ref={content} className={`${styles.workspace} ${desktop && active ? styles.split : ''}`}>
      <section className={styles.catalog} aria-label="Katalog publikacji" hidden={focusedScreen}>
        <div className={styles.catalogToolbar}>
          <InputField ref={searchField} id="recipe-search" name="search" label="Szukaj po nazwie" value={search} onChange={event => {
            setSearch(event.target.value);
            setPage(0);
            if (cards.current) cards.current.scrollLeft = 0;
          }} type="search" />
          <p>Opublikowane receptury <strong>{matching.length}</strong></p>
        </div>
        {matching.length === 0 && <p role="status">Brak pasujących opublikowanych receptur.</p>}
        {matching.length > 0 && <ul id="recipe-cards" ref={cards} className={styles.cards} onScroll={event => {
          const rail = event.currentTarget;
          const step = (rail.children.item(cardsPerPage)?.getBoundingClientRect().left ?? 0) - (rail.firstElementChild?.getBoundingClientRect().left ?? 0);
          if (step > 0) setPage(Math.min(pages - 1, Math.round(rail.scrollLeft / step)));
        }}>{matching.map(doc => {
          const { hydration, inoculation } = scaleRecipeCard(doc.snapshot);
          const showHydration = doc.snapshot.ingredients.some(row => row.kind === 'water' || row.kind === 'starter');
          const blend = directFlourBlend(doc.snapshot.ingredients).sort((a, b) => Number(b.percent) - Number(a.percent))
            .map(({ name, percent }) => `${percent.replace('.', ',')}% ${name}`).join(' · ');
          const metricDescription = showHydration ? `recipe-hydration-${hydration === null ? 'unknown-' : ''}${doc.id} ` : '';
          return <li key={doc.id}>
            <button type="button" className={styles.recipeCard} data-accent={cardAccents[doc.recipe % cardAccents.length]}
              aria-labelledby={`recipe-name-${doc.id}`}
              aria-describedby={`${metricDescription}recipe-blend-${blend ? '' : 'unknown-'}${doc.id}`}
              aria-current={active?.recipe === doc.recipe || undefined} onClick={event => openRecipe(event, doc.id)}>
              <span className={styles.cardTitle}>
                {doc.snapshot.code && <span className={styles.cardCode}>{doc.snapshot.code}</span>}
                <CardName id={`recipe-name-${doc.id}`} name={doc.snapshot.name} />
              </span>
              <span id={`recipe-hydration-${doc.id}`} className={styles.cardHydration} data-known={!showHydration || hydration !== null}>
                {showHydration && <span className={styles.cardMetric}>
                  <strong>{hydration === null ? '??%' : `${Math.round(Number(hydration))}%`}</strong>
                  <span>Hydracja</span>
                </span>}
                {inoculation !== null && <span className={styles.cardMetric}>
                  <strong>{Math.round(Number(inoculation))}%</strong>
                  <span>Inokulacja</span>
                </span>}
              </span>
              <span id={`recipe-blend-${doc.id}`} className={styles.cardBlend}>{blend || '?? · ?? · ??'}</span>
              {showHydration && hydration === null && <span id={`recipe-hydration-unknown-${doc.id}`} hidden>Brak danych o hydracji.</span>}
              {!blend && <span id={`recipe-blend-unknown-${doc.id}`} hidden>Brak danych o proporcjach mąk dodanych bezpośrednio.</span>}
            </button>
          </li>;
        })}</ul>}
        {pages > 1 && <div className={styles.pager} aria-label="Strony katalogu">
          <Button type="button" aria-label="Poprzednie receptury" aria-controls="recipe-cards" aria-disabled={page === 0} onClick={() => movePage(page - 1)}>←</Button>
          <span aria-live="polite">{Math.min(page + 1, pages)} / {pages}</span>
          <Button type="button" aria-label="Następne receptury" aria-controls="recipe-cards" aria-disabled={page >= pages - 1} onClick={() => movePage(page + 1)}>→</Button>
        </div>}
        <footer className={styles.catalogLinks}>
          <a href={catalogUrl} download="receptury.json">Eksport dostępnych publikacji (JSON)</a>
          <a href="/admin">Panel redakcyjny</a>
        </footer>
      </section>
      {active && <RecipeWorkbench publication={active} versions={publications.filter(doc => doc.recipe === active.recipe)} startSites={startSites}
        desktop={desktop} headingRef={heading} onVersionChange={changeVersion} onBack={() => window.history.back()} />}
    </div>}
  </PageLayout>;
}
