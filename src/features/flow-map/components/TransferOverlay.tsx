'use client';

import { memo, useEffect, useRef } from 'react';
import type { FlowMapGeometry } from '../geometry';
import type { FlowMapTransfer } from '../projection';
import styles from './FlowMap.module.css';

export interface TransferOverlayProps {
  geometry: FlowMapGeometry;
  transfers: readonly FlowMapTransfer[];
  /** Newly consumed explicit quantity_moved/loss_recorded event IDs, never activity IDs. */
  cueEventIds: readonly string[];
  /** Static history to emphasize. Omit to show all supplied transfers. */
  historyEventIds?: readonly string[];
  motionEnabled: boolean;
  paused: boolean;
}

/** A group inside the host SVG, not another renderer. CSS paints frames; React never ticks. */
export const TransferOverlay = memo(function TransferOverlay({ geometry, transfers, cueEventIds, historyEventIds, motionEnabled, paused }: TransferOverlayProps) {
  const layer = useRef<SVGGElement>(null);
  const seen = useRef(new Set<string>());
  const pending = useRef(new Map<string, { circle: SVGCircleElement; timer: ReturnType<typeof setTimeout> }>());
  const clear = () => {
    for (const { circle, timer } of pending.current.values()) { clearTimeout(timer); circle.remove(); }
    pending.current.clear();
  };
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => { if (query?.matches) clear(); };
    query?.addEventListener('change', onChange);
    return () => { query?.removeEventListener('change', onChange); clear(); };
  }, [geometry]);
  useEffect(() => {
    const fresh = cueEventIds.filter(id => !seen.current.has(id));
    for (const id of cueEventIds) seen.current.add(id);
    if (!motionEnabled || paused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { clear(); return; }
    for (const id of fresh.slice(-128)) {
      const transfer = transfers.find(t => t.eventId === id);
      const edge = transfer && geometry.edges.find(e => e.from === transfer.from.nodeId && e.to === transfer.to.nodeId);
      if (!edge || !layer.current) continue;
      if (pending.current.size >= 128) {
        const oldest = pending.current.entries().next().value;
        if (oldest) { clearTimeout(oldest[1].timer); oldest[1].circle.remove(); pending.current.delete(oldest[0]); }
      }
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('r', '7');
      circle.setAttribute('data-transfer-cue', id);
      circle.setAttribute('class', styles.particle);
      circle.style.offsetPath = `path("${edge.path}")`;
      layer.current.append(circle);
      const timer = setTimeout(() => { circle.remove(); pending.current.delete(id); }, 850);
      pending.current.set(id, { circle, timer });
    }
  }, [cueEventIds, geometry, motionEnabled, paused, transfers]);
  const history = historyEventIds ? transfers.filter(t => historyEventIds.includes(t.eventId)) : transfers;
  const confirmedEdges = new Set(history.map(t => geometry.edges.find(e => e.from === t.from.nodeId && e.to === t.to.nodeId)?.id));
  return <g aria-hidden="true" pointerEvents="none">
    <g className={styles.transferHistory}>{geometry.edges.filter(edge => confirmedEdges.has(edge.id)).map(edge =>
      <g key={edge.id} data-transfer-history={edge.id}><path d={edge.path} /><path d={edge.arrow.path} className={styles.arrow} /></g>
    )}</g>
    <g ref={layer} />
  </g>;
});
export default TransferOverlay;
