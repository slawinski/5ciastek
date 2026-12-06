'use client';

import { memo, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@/components/Button';
import type { FlowMapGeometry } from '../geometry';
import type { FlowMapView } from '../selectors';
import { boundViewport, fitViewport, MAX_MAP_ZOOM, MIN_MAP_ZOOM, panViewport, zoomViewport } from '../viewport';
import type { FlowMapViewport } from '../viewport';
import { BatchPaths, FlowMapProvenance, nodeQuantityLabel, statusLabels } from './FlowList';
import type { SelectFlowMapNode, SelectFlowMapPath } from './FlowList';
import styles from './FlowMap.module.css';

/* Operate extension: the fixed SVG topology is a process drawing, not an editor.
 * Existing black borders, hard shadows and yellow/pink state surfaces are inherited.
 * Exploration stays above the drawing; full evidence lives in the list and details.
 */
const GeometryLayer = memo(function GeometryLayer({ geometry }: { geometry: FlowMapGeometry }) {
  return <g aria-hidden="true">
    {geometry.zones.map(zone => <g key={zone.id}>
      <rect {...zone.rect} className={styles.zone} />
      <foreignObject {...zone.labelArea}><div className={styles.zoneLabel}>{zone.label}</div></foreignObject>
    </g>)}
    {geometry.edges.map(edge => <g key={edge.id}>
      <path d={edge.path} className={styles.edge} />
      <path d={edge.arrow.path} className={styles.arrow} />
      {edge.labelArea && <foreignObject {...edge.labelArea}><div className={styles.edgeLabel}>{edge.label}</div></foreignObject>}
    </g>)}
  </g>;
});

export interface FlowMapProps {
  view: FlowMapView;
  /** Host memoizes the full topology geometry, independently of projection and filters. */
  geometry: FlowMapGeometry;
  selectedNodeId?: string | null;
  onSelectNode: SelectFlowMapNode;
  selectedPathBatchId?: string | null;
  onSelectPath?: SelectFlowMapPath;
  /** TransferOverlay belongs here as an SVG group; its animation never updates this component. */
  children?: ReactNode;
}

export function FlowMap({ view, geometry, selectedNodeId, onSelectNode, selectedPathBatchId, onSelectPath, children }: FlowMapProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<FlowMapViewport>({ x: 16, y: 16, zoom: 1 });
  const drag = useRef<{ pointerId: number; x: number; y: number; touch: boolean } | null>(null);
  const pointerFocus = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const clearPointerFocus = () => { pointerFocus.current = null; };
    // Releases outside the node and cancelled touch scrolls must not suppress later keyboard focus.
    const events = ['pointerup', 'pointercancel', 'mouseup', 'keydown', 'blur'] as const;
    events.forEach(event => window.addEventListener(event, clearPointerFocus));
    return () => events.forEach(event => window.removeEventListener(event, clearPointerFocus));
  }, []);
  const size = () => ({ width: viewportRef.current?.clientWidth || 800, height: viewportRef.current?.clientHeight || 480 });
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    // Start at readable type size. Fitting the entire multi-zone graph is an explicit action.
    setViewport(boundViewport({ x: 16, y: 16, zoom: 1 }, geometry.bounds, size()));
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => setViewport(v => boundViewport(v, geometry.bounds, size())));
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [geometry]);
  const pan = (dx: number, dy: number) => setViewport(v => panViewport(v, dx, dy, geometry.bounds, size()));
  const zoom = (factor: number) => setViewport(v => zoomViewport(v, factor, geometry.bounds, size()));
  const filtered = Boolean(view.scope.batchId || view.scope.productId || view.scope.shiftId);
  const revealNode = (id: string) => {
    const rect = geometry.nodes.find(n => n.id === id)?.rect;
    if (!rect) return;
    const available = size();
    setViewport(v => {
      const left = rect.x * v.zoom + v.x; const top = rect.y * v.zoom + v.y;
      if (left >= 0 && top >= 0 && left + rect.width * v.zoom <= available.width && top + rect.height * v.zoom <= available.height) return v;
      return boundViewport({ ...v, x: (available.width - rect.width * v.zoom) / 2 - rect.x * v.zoom, y: (available.height - rect.height * v.zoom) / 2 - rect.y * v.zoom }, geometry.bounds, available);
    });
  };
  return <section className={styles.map} aria-label="Mapa procesu">
    <h2>Mapa procesu</h2>
    <FlowMapProvenance view={view} />
    <p>{view.scope.label}. Stałe pozycje pokazują zależności, nie fizyczne trasy produkcji.</p>
    <div className={styles.controls} aria-label="Widok mapy">
      <Button type="button" aria-label="Powiększ mapę" disabled={viewport.zoom >= MAX_MAP_ZOOM} onClick={() => zoom(1.25)}>Powiększ +</Button>
      <Button type="button" aria-label="Pomniejsz mapę" disabled={viewport.zoom <= MIN_MAP_ZOOM} onClick={() => zoom(0.8)}>Pomniejsz −</Button>
      <Button type="button" onClick={() => setViewport(fitViewport(geometry.bounds, size()))}>Dopasuj mapę</Button>
      <Button type="button" aria-label="Przesuń mapę w lewo" onClick={() => pan(-100, 0)}>← W lewo</Button>
      <Button type="button" aria-label="Przesuń mapę w prawo" onClick={() => pan(100, 0)}>W prawo →</Button>
      <Button type="button" aria-label="Przesuń mapę w górę" onClick={() => pan(0, -100)}>↑ W górę</Button>
      <Button type="button" aria-label="Przesuń mapę w dół" onClick={() => pan(0, 100)}>↓ W dół</Button>
      <output aria-label="Powiększenie mapy">{Math.round(viewport.zoom * 100)}%</output>
    </div>
    <BatchPaths view={view} selectedPathBatchId={selectedPathBatchId} onSelectPath={onSelectPath} />
    <p className={styles.hint}>Przeciągnij tło, aby przesunąć widok. Na ekranie dotykowym: poziomo — mapa, pionowo — strona. Węzły nie są edytowalne.</p>
    {view.empty && <p role="status">Brak partii w wybranym zakresie. Zmień filtry.</p>}
    <div ref={viewportRef} className={styles.viewport} style={{ touchAction: 'pan-y' }} data-testid="flow-map-viewport"
      onPointerDown={e => {
        if (e.button !== 0 || (e.target instanceof Element && e.target.closest('button'))) return;
        drag.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={e => {
        const previous = drag.current;
        if (!previous || previous.pointerId !== e.pointerId) return;
        pan(e.clientX - previous.x, previous.touch ? 0 : e.clientY - previous.y);
        drag.current = { ...previous, x: e.clientX, y: e.clientY };
      }}
      onPointerUp={e => { if (drag.current?.pointerId === e.pointerId) { drag.current = null; e.currentTarget.releasePointerCapture?.(e.pointerId); } }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <div className={styles.transform} data-testid="flow-map-transform" style={{ width: geometry.bounds.width, height: geometry.bounds.height, transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
        <svg width={geometry.bounds.width} height={geometry.bounds.height} className={styles.drawing} aria-hidden="true" focusable="false">
          <GeometryLayer geometry={geometry} />
          {geometry.nodes.map(placed => {
            const node = view.nodes.find(n => n.id === placed.id);
            if (!node) return null;
            const dim = view.empty || (filtered && !node.activities.length && !node.balances.length && !node.transfers.length);
            return <rect key={placed.id} {...placed.rect} className={`${styles.nodeRect} ${styles[node.status]} ${dim ? styles.dim : ''}`} />;
          })}
          {children}
        </svg>
        {!view.empty && geometry.nodes.map(placed => {
          const node = view.nodes.find(n => n.id === placed.id);
          if (!node) return null;
          const dim = filtered && !node.activities.length && !node.balances.length && !node.transfers.length;
          return <button key={placed.id} type="button" data-node-id={placed.id} className={`${styles.nodeButton} ${dim ? styles.dim : ''}`}
            style={{ left: placed.rect.x, top: placed.rect.y, width: placed.rect.width, height: placed.rect.height }}
            aria-label={`Szczegóły: ${node.label}`} aria-pressed={selectedNodeId === node.id}
            onPointerDown={e => { if (e.button === 0) pointerFocus.current = e.currentTarget; }}
            // Touch compatibility mouse events can focus after pointerup has cleared the guard.
            onMouseDown={e => { if (e.button === 0) pointerFocus.current = e.currentTarget; }}
            onBlur={e => { if (pointerFocus.current === e.currentTarget) pointerFocus.current = null; }}
            onFocus={e => { if (pointerFocus.current !== e.currentTarget) revealNode(node.id); }}
            onClick={e => onSelectNode(node.id, e.currentTarget)}>
            <span className={styles.nodeLabel} style={{ width: placed.labelArea.width, height: placed.labelArea.height }}>{node.label}</span>
            <span className={styles.nodeStatus}>{statusLabels[node.status]}</span>
            <span className={styles.nodeQuantity}>{nodeQuantityLabel(node)}</span>
            <span className={styles.nodeScope}>Partie w toku: {node.activeBatchIds.length}</span>
          </button>;
        })}
      </div>
    </div>
    <ul className={styles.legend} aria-label="Legenda stanów">{Object.entries(statusLabels).map(([status, label]) => <li key={status}><span className={`${styles.swatch} ${styles[status]}`} aria-hidden="true" />{label}</li>)}</ul>
    <p className={styles.hint}>Linie ciągłe: możliwe zależności. Linie przerywane: potwierdzone transfery i straty. Przyczyny stanów, pełne nazwy, deklaracje obsady i potwierdzona droga są dostępne w szczegółach oraz w liście procesu.</p>
  </section>;
}
export default FlowMap;
