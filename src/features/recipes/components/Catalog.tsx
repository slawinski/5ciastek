'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { z } from 'zod';
import { PageLayout } from '@/components/PageLayout';
import { InputField } from '@/components/InputField';
import Button from '@/components/Button';
import { loginHref } from '@/features/auth/navigation';
import { snapshotSchema } from '../schema';
import RecipeWorkbench from './RecipeWorkbench';
import styles from './Catalog.module.css';

const publicationSchema = z.object({ id: z.number(), recipe: z.number(), version: z.number().int().positive(), snapshot: snapshotSchema });
const responseSchema = z.object({ docs: z.array(publicationSchema) });
export type Publication = z.infer<typeof publicationSchema>;

// Match --laptop in src/media-queries.css.
const desktopQuery = '(min-width: 1024px)';
const narrowScreen = () => false;
const desktopScreen = () => window.matchMedia?.(desktopQuery).matches ?? false;
function subscribeToDesktop(change: () => void) {
  const media = window.matchMedia?.(desktopQuery);
  media?.addEventListener('change', change);
  return () => media?.removeEventListener('change', change);
}

export default function Catalog({ quickStartSite }: { quickStartSite?: string }) {
  const desktop = useSyncExternalStore(subscribeToDesktop, desktopScreen, narrowScreen);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'expired' | 'denied'>('loading');
  const [selected, setSelected] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const returnPoint = useRef<{ top: number; opener: HTMLButtonElement; keyboard: boolean } | null>(null);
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
      const { top, opener, keyboard } = returnPoint.current;
      if (scroll) scroll.scrollTop = top;
      if (keyboard) {
        const target = opener.isConnected ? opener : searchField.current;
        target?.focus({ preventScroll: true });
      }
    }
    wasFocusedScreen.current = focusedScreen;
  }, [desktop, focusedScreen]);

  function openRecipe(event: MouseEvent<HTMLButtonElement>, id: number) {
    const scroll = content.current?.closest<HTMLElement>(`.${styles.scroller}`);
    returnPoint.current = { top: scroll?.scrollTop ?? 0, opener: event.currentTarget, keyboard: event.detail === 0 };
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
      const response = await fetch('/api/publications?limit=0&depth=0&sort=-createdAt', { cache: 'no-store', signal: request.signal });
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
  return <PageLayout title="Receptury" containerClassName={styles.scroller}>
    {state === 'loading' && <p role="status">Pobieranie opublikowanych receptur…</p>}
    {state === 'error' && <section role="alert"><h2>Nie udało się pobrać receptur</h2><p>Nie potwierdzono aktualnych danych.</p><Button onClick={() => void load()}>Spróbuj ponownie</Button></section>}
    {state === 'expired' && <section role="alert"><h2>Sesja wygasła</h2><a href={loginHref('/recipes')}>Zaloguj się ponownie</a></section>}
    {state === 'denied' && <p role="alert">Brak dostępu do katalogu receptur.</p>}
    {state === 'ready' && <div ref={content} className={styles.workspace}>
      <section className={styles.panel} aria-label="Katalog publikacji" hidden={focusedScreen}>
        <InputField ref={searchField} id="recipe-search" name="search" label="Szukaj po nazwie" value={search} onChange={event => setSearch(event.target.value)} type="search" />
        {matching.length === 0 && <p role="status">Brak pasujących opublikowanych receptur.</p>}
        <ul className={styles.list}>{matching.map(doc => <li key={doc.id}>
          <button type="button" className={styles.recipeRow} aria-current={active?.recipe === doc.recipe || undefined} onClick={event => openRecipe(event, doc.id)}>
            <strong>{doc.snapshot.name}</strong>{' '}
            <span className={styles.recipeMeta}>{doc.snapshot.code ? `· ${doc.snapshot.code} ` : ''}· v{doc.version}</span>
            <span className={styles.arrow} aria-hidden="true">→</span>
          </button>
        </li>)}</ul>
        <footer className={styles.catalogLinks}>
          <a href="/api/publications?limit=0&depth=0" download="receptury.json">Eksport dostępnych publikacji (JSON)</a>
          <a href="/admin">Panel redakcyjny</a>
        </footer>
      </section>
      {desktop && !active && matching.length > 0 && <div className={styles.panel}><p>Wybierz recepturę, aby zobaczyć składniki i proces.</p></div>}
      {active && <RecipeWorkbench publication={active} versions={publications.filter(doc => doc.recipe === active.recipe)} quickStartSite={quickStartSite}
        desktop={desktop} headingRef={heading} onVersionChange={changeVersion} onBack={() => window.history.back()} />}
    </div>}
  </PageLayout>;
}
