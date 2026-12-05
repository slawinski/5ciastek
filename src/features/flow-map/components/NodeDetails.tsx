'use client';

import { useEffect, useId, useRef } from 'react';
import Button from '@/components/Button';
import type { FlowMapView } from '../selectors';
import { FlowMapProvenance, NodeFacts, TransferHistory } from './FlowList';
import styles from './FlowMap.module.css';

export interface NodeDetailsProps {
  view: FlowMapView;
  selectedNodeId: string | null;
  onClose: () => void;
  returnFocusTo?: HTMLButtonElement | null;
}

/** Inline region, not a dialog: no focus trap. The host owns selection/replacement. */
export function NodeDetails({ view, selectedNodeId, onClose, returnFocusTo }: NodeDetailsProps) {
  const headingId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const node = view.nodes.find(n => n.id === selectedNodeId);
  useEffect(() => { if (selectedNodeId) closeRef.current?.focus(); }, [selectedNodeId, returnFocusTo]);
  if (!node || view.empty) return null;
  const close = () => {
    onClose();
    if (returnFocusTo?.isConnected) returnFocusTo.focus();
  };
  return <section className={styles.details} role="region" aria-labelledby={headingId} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
    <div className={styles.detailsHeader}><h2 id={headingId}>Szczegóły: {node.label}</h2><Button ref={closeRef} type="button" onClick={close}>Zamknij szczegóły</Button></div>
    <FlowMapProvenance view={view} />
    <NodeFacts node={node} view={view} />
    <h3>Potwierdzone transfery i straty</h3>
    <TransferHistory transfers={node.transfers} view={view} />
  </section>;
}
export default NodeDetails;
