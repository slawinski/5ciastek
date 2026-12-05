'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useActorRef, useSelector } from '@xstate/react';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import PageLayout from '@/components/PageLayout';
import { createFlowMapFixture, FLOW_MAP_SCENARIOS } from '../fixtures';
import type { FlowMapScenario } from '../fixtures';
import { readFlowMapFile, serializeFlowMapFixture } from '../fixture-json';
import { computeFlowMapGeometry } from '../geometry';
import { playbackMachine, selectPlaybackControls, selectPlaybackProjection } from '../playbackMachine';
import type { FlowMapFixture, ValidatedFlowMapFixture } from '../schema';
import { selectFlowMap } from '../selectors';
import type { FlowMapFilters, FlowMapView } from '../selectors';
import type { FlowMapValidationError } from '../validation';
import { FlowMap } from './FlowMap';
import { FlowList, FlowMapProvenance } from './FlowList';
import { NodeDetails } from './NodeDetails';
import { TransferOverlay } from './TransferOverlay';
import styles from './FlowMapWorkspace.module.css';

// Operate extension: fixed neo-brutalist controls lead into the existing map/list.
// Simulation provenance stays visible; local files never enter an admission flow.
const initialFixture = createFlowMapFixture('A', 1);
type Template = NonNullable<FlowMapFixture['layoutTemplate']>;
interface WorkspaceError { title: string; errors: FlowMapValidationError[]; field?: 'seed' | 'file' }
const stateLabels = { ready: 'Gotowe', playing: 'Odtwarzanie', paused: 'Pauza', ended: 'Koniec' };

/** Public synthetic workspace. Timing belongs exclusively to playbackMachine. */
export function FlowMapWorkspace() {
  const actor = useActorRef(playbackMachine, { input: { fixture: initialFixture } });
  const snapshot = useSelector(actor, state => state);
  const controls = selectPlaybackControls(snapshot);
  const { fixture, cursor, generation, speed } = snapshot.context;
  const playing = snapshot.matches('playing');
  const projection = useMemo(() => selectPlaybackProjection(snapshot), [snapshot]);
  const [scenario, setScenario] = useState<FlowMapScenario>('A');
  const [seed, setSeed] = useState('1');
  const [template, setTemplate] = useState<Template>('rows-v1');
  const [filters, setFilters] = useState<FlowMapFilters>({});
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedPathBatchId, setSelectedPathBatchId] = useState<string | null>(null);
  const returnFocusTo = useRef<HTMLButtonElement | null>(null);
  const [error, setError] = useState<WorkspaceError | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const readGeneration = useRef(0);
  const [importing, setImporting] = useState(false);
  const downloadUrl = useRef<string | null>(null);
  const revokeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const view: FlowMapView = useMemo(() => selectFlowMap(projection, filters), [projection, filters]);
  const geometry = useMemo(() => computeFlowMapGeometry(fixture.topology, fixture.layoutVersion, template), [fixture.topology, fixture.layoutVersion, template]);

  // Only newly consumed explicit movement facts enter the visual queue. Leave
  // particle lifetime to the overlay: ordinary ticks must not flash/erase it.
  const previous = useRef({ generation, cursor });
  const [cueQueue, setCueQueue] = useState<{ generation: number; ids: string[] }>({ generation, ids: [] });
  const cueEventIds = cueQueue.generation === generation ? cueQueue.ids : [];
  useEffect(() => {
    const before = previous.current;
    previous.current = { generation, cursor };
    if (before.generation !== generation) { setCueQueue({ generation, ids: [] }); return; }
    if (cursor <= before.cursor) return;
    const ids = fixture.events.slice(before.cursor, cursor)
      .filter(event => event.type === 'quantity_moved' || event.type === 'loss_recorded').map(event => event.eventId);
    if (ids.length) setCueQueue({ generation, ids });
  }, [fixture, generation, cursor]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => {
    // Filtering away the selected facts cannot leave stale details/path content.
    if (selectedPathBatchId && !view.batches.some(batch => batch.id === selectedPathBatchId)) setSelectedPathBatchId(null);
    if (selectedNodeId && (view.empty || !view.nodes.some(node => node.id === selectedNodeId))) setSelectedNodeId(null);
  }, [view, selectedNodeId, selectedPathBatchId]);

  const revokeDownload = () => {
    if (revokeTimer.current !== null) clearTimeout(revokeTimer.current);
    revokeTimer.current = null;
    if (downloadUrl.current !== null) URL.revokeObjectURL(downloadUrl.current);
    downloadUrl.current = null;
  };
  useEffect(() => () => {
    readGeneration.current++;
    if (revokeTimer.current !== null) clearTimeout(revokeTimer.current);
    if (downloadUrl.current !== null) URL.revokeObjectURL(downloadUrl.current);
  }, []);
  const invalidateRead = () => { readGeneration.current++; setImporting(false); };
  const install = (next: ValidatedFlowMapFixture) => {
    actor.send({ type: 'LOAD', fixture: next, lastSourceReadAt: new Date().toISOString() });
    setTemplate(next.layoutTemplate ?? 'rows-v1');
    setFilters({}); setSelectedNodeId(null); setSelectedPathBatchId(null); returnFocusTo.current = null;
    setError(null);
  };
  const applyScenario = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d+$/.test(seed) || !Number.isSafeInteger(Number(seed)) || Number(seed) > 4294967295) {
      setError({ title: 'Niepoprawny Seed', field: 'seed', errors: [{ path: '$.seed', message: 'Seed musi być liczbą całkowitą od 0 do 4294967295.' }] });
      return;
    }
    invalidateRead();
    install(createFlowMapFixture(scenario, Number(seed)));
  };
  const pauseForPicker = () => {
    actor.send({ type: 'PAUSE' });
    invalidateRead();
  };
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    actor.send({ type: 'PAUSE' });
    const token = ++readGeneration.current;
    const candidate = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!candidate) { setImporting(false); return; }
    setImporting(true); setError(null);
    const result = await readFlowMapFile(candidate);
    if (token !== readGeneration.current) return;
    setImporting(false);
    if (!result.success) {
      setError({ title: 'Nie można otworzyć demonstracji. Poprzedni przebieg zachowano.', field: 'file', errors: result.errors });
      return;
    }
    install(result.fixture);
    setSeed(String(result.fixture.seed));
    const generatedScenario = FLOW_MAP_SCENARIOS.find(value => result.fixture.scenarioId === `sim:map:${value}:scenario`);
    if (generatedScenario) setScenario(generatedScenario);
  };
  const exportFile = () => {
    let anchor: HTMLAnchorElement | null = null;
    try {
      revokeDownload();
      const blob = new Blob([serializeFlowMapFixture(fixture, template)], { type: 'application/json;charset=utf-8' });
      downloadUrl.current = URL.createObjectURL(blob);
      anchor = document.createElement('a');
      anchor.href = downloadUrl.current;
      anchor.download = 'mapa-procesu-v1.json';
      document.body.append(anchor);
      anchor.click();
      // Revoke after the browser has accepted the click, not before navigation.
      revokeTimer.current = setTimeout(revokeDownload, 0);
      setError(null);
    } catch {
      revokeDownload();
      setError({ title: 'Nie udało się pobrać lokalnego JSON. Spróbuj ponownie.', errors: [{ path: '$', message: 'Przebieg nie został zmieniony.' }] });
    } finally { anchor?.remove(); }
  };
  const changeFilter = (key: keyof FlowMapFilters, value: string) => {
    setFilters(current => ({ ...current, [key]: value || undefined }));
    setSelectedNodeId(null); setSelectedPathBatchId(null); returnFocusTo.current = null;
  };
  const selectNode = (id: string, trigger: HTMLButtonElement) => { returnFocusTo.current = trigger; setSelectedNodeId(id); };
  const selectPath = (id: string) => setSelectedPathBatchId(current => current === id ? null : id);
  const historyEventIds = selectedPathBatchId ? view.batchPaths.find(path => path.batchId === selectedPathBatchId)?.transfers.map(transfer => transfer.eventId) ?? [] : undefined;

  return <PageLayout title="Mapa procesu — demo" className={styles.workspace} containerClassName={styles.page}>
    <p className={styles.intro}>Przykładowa produkcja chleba. Wszystkie dane i czasy są syntetyczne. Mapa służy do odtwarzania i wyjaśniania procesu, nie do planowania rzeczywistej produkcji.</p>
    <section className={styles.controls} aria-label="Sterowanie demonstracją">
      <form className={styles.generator} onSubmit={applyScenario} noValidate>
        <h2>Wybierz przykład</h2>
        <div className={styles.fields}>
          <label className={styles.field} htmlFor="map-scenario">Scenariusz
            <select id="map-scenario" value={scenario} onChange={event => { invalidateRead(); setScenario(event.target.value as FlowMapScenario); }}>
              <option value="A">A — pełny proces i wspólna praca</option><option value="B">B — dwie partie, wspólny piec</option>
              <option value="C">C — bilans i droga straty</option><option value="D">D — faza pasywna i brak obsady</option>
            </select>
          </label>
          <InputField id="map-seed" name="seed" label="Seed (0–4294967295)" inputMode="numeric" value={seed}
            aria-invalid={error?.field === 'seed'} aria-describedby={error?.field === 'seed' ? 'map-error' : 'map-seed-help'}
            onChange={event => { invalidateRead(); setSeed(event.target.value); }} />
        </div>
        <p id="map-seed-help">Zastosowanie tworzy nowy kompletny przykład i ustawia początek. Seed nie zmienia zdarzeń otwartego pliku.</p>
        <Button type="submit">Zastosuj scenariusz i seed</Button>
      </form>
      <fieldset className={styles.playback}>
        <legend>Odtwarzanie</legend>
        <div className={styles.actions}>
          <Button type="button" disabled={importing || !controls.canPlay} onClick={() => actor.send({ type: 'PLAY' })}>Odtwarzaj</Button>
          <Button type="button" disabled={importing || !controls.canPause} onClick={() => actor.send({ type: 'PAUSE' })}>Pauza</Button>
          <Button type="button" disabled={importing || !controls.canStep} onClick={() => actor.send({ type: 'STEP' })}>Krok</Button>
          <Button type="button" disabled={importing} onClick={() => { actor.send({ type: 'RESTART' }); setSelectedNodeId(null); setSelectedPathBatchId(null); }}>Restart</Button>
        </div>
        <div className={styles.fields}>
          <label className={styles.field} htmlFor="map-speed">Prędkość
            <select id="map-speed" value={speed} disabled={importing} onChange={event => actor.send({ type: 'SET_SPEED', speed: event.target.value === '60' ? 60 : 1 })}><option value="1">1×</option><option value="60">60×</option></select>
          </label>
          <label className={styles.field} htmlFor="map-template">Szablon układu
            <select id="map-template" value={template} onChange={event => setTemplate(event.target.value as Template)}><option value="rows-v1">Rzędy</option><option value="columns-v1">Kolumny</option></select>
          </label>
        </div>
        <label className={styles.toggle}><input type="checkbox" checked={motionEnabled} onChange={event => setMotionEnabled(event.target.checked)} />Ruch transferów</label>
        <p>Ruch jest dekoracją potwierdzonych transferów. Wyłączenie ruchu nie zmienia historii ani wyników.</p>
      </fieldset>
    </section>
    <section className={styles.provenance} aria-label="Stan i pochodzenie demonstracji">
      <div className={styles.actions}><strong aria-label="Stan odtwarzania">{stateLabels[snapshot.value as keyof typeof stateLabels]}</strong><span>Zdarzenia: <output aria-label="Postęp zdarzeń">{cursor} / {fixture.events.length}</output></span></div>
      <FlowMapProvenance view={view} />
      <p>Przykład: {fixture.id} · format v{fixture.schemaVersion} · generator {fixture.generatorVersion} · seed {fixture.seed}. Potwierdzenie lokalnego odczytu oznacza wyłącznie poprawne załadowanie przykładu w tej przeglądarce — nie odczyt LIVE.</p>
      {fixture.events.length === 0 && <p role="status">Historia nie zawiera zdarzeń.</p>}
    </section>
    <section className={styles.files} aria-label="Lokalne pliki demonstracji">
      <h2>Przekaż ten sam przebieg</h2>
      <p>JSON zawiera wersje, topologię i pełną historię zdarzeń oraz wybrany szablon. Otwarcie rozpoczyna od początku. Tylko dane syntetyczne; plik pozostaje lokalnie i nie jest wysyłany na serwer. Limit: 1 MiB, UTF-8.</p>
      <div className={styles.actions}>
        <Button type="button" onClick={() => fileRef.current?.click()}>Otwórz lokalny JSON</Button>
        <Button type="button" disabled={importing} onClick={exportFile}>Eksportuj JSON</Button>
      </div>
      <input ref={fileRef} id="map-file" className={styles.fileInput} type="file" accept=".json,application/json" aria-label="Plik demonstracji JSON"
        aria-invalid={error?.field === 'file'} aria-describedby={error?.field === 'file' ? 'map-error' : undefined}
        onClick={pauseForPicker} onChange={importFile} />
      {importing && <p role="status">Odczyt i walidacja lokalnego pliku…</p>}
    </section>
    {error && <div id="map-error" ref={errorRef} tabIndex={-1} role="alert" className={styles.error}>
      <strong>{error.title}</strong><ul>{error.errors.map((item, index) => <li key={`${item.path}-${index}`}>{item.path}: {item.message}</li>)}</ul>
    </div>}
    <fieldset className={styles.filters}>
      <legend>Zakres mapy, listy i podsumowań</legend>
      <div className={styles.fields}>
        <label className={styles.field} htmlFor="map-batch">Filtr partii<select id="map-batch" value={filters.batchId ?? ''} onChange={event => changeFilter('batchId', event.target.value)}><option value="">Wszystkie partie</option>{fixture.batches.map(batch => <option key={batch.id} value={batch.id}>{batch.label}</option>)}</select></label>
        <label className={styles.field} htmlFor="map-product">Filtr produktu<select id="map-product" value={filters.productId ?? ''} onChange={event => changeFilter('productId', event.target.value)}><option value="">Wszystkie produkty</option>{fixture.products.map(product => <option key={product.id} value={product.id}>{product.label}</option>)}</select></label>
        <label className={styles.field} htmlFor="map-shift">Filtr zmiany<select id="map-shift" value={filters.shiftId ?? ''} onChange={event => changeFilter('shiftId', event.target.value)}><option value="">Wszystkie zmiany</option>{fixture.shifts.map(shift => <option key={shift.id} value={shift.id}>{shift.label}</option>)}</select></label>
      </div>
      <p>{view.scope.label}. Zmiana filtrów nie zmienia położeń ani zdarzeń.</p>
    </fieldset>
    <FlowMap view={view} geometry={geometry} selectedNodeId={selectedNodeId} onSelectNode={selectNode} selectedPathBatchId={selectedPathBatchId} onSelectPath={selectPath}>
      <TransferOverlay key={generation} geometry={geometry} transfers={view.transfers} cueEventIds={cueEventIds} historyEventIds={historyEventIds} motionEnabled={motionEnabled} paused={!playing} />
    </FlowMap>
    <NodeDetails view={view} selectedNodeId={selectedNodeId} onClose={() => setSelectedNodeId(null)} returnFocusTo={returnFocusTo.current} />
    <FlowList view={view} selectedNodeId={selectedNodeId} onSelectNode={selectNode} selectedPathBatchId={selectedPathBatchId} onSelectPath={selectPath} />
  </PageLayout>;
}
export default FlowMapWorkspace;
