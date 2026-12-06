'use client';

import Button from '@/components/Button';
import type { FlowMapView } from '../selectors';
import type { FlowMapStatus, FlowMapTransfer } from '../projection';
import { quantityUnits } from '../../stock-inventory/quantity';
import styles from './FlowMap.module.css';

export type FlowMapNodeView = FlowMapView['nodes'][number];
export type SelectFlowMapNode = (nodeId: string, trigger: HTMLButtonElement) => void;
export type SelectFlowMapPath = (batchId: string, trigger: HTMLButtonElement) => void;
export const statusLabels: Record<FlowMapStatus, string> = {
  blocked: 'Zablokowane', active: 'W toku', waiting: 'Oczekiwanie', unknown: 'Niezweryfikowane', complete: 'Zakończone', idle: 'Bezczynne',
};
const reasonLabels: Record<string, string> = {
  predecessor_incomplete: 'Poprzednik nie został zakończony', resource_busy: 'Zasób zajęty', outside_availability: 'Poza zadeklarowaną dostępnością',
  insufficient_constraints: 'Brak danych do weryfikacji ograniczeń', awaiting_start_fact: 'Brak potwierdzenia rozpoczęcia',
  before_ready: 'Start przed gotowością', window_exceeded: 'Przekroczone okno technologiczne', deadline_missed: 'Przekroczony termin', capacity_exceeded: 'Przekroczona pojemność',
};
const numberText = (value: string | number) => String(value).replace('.', ',');
const qualified = (value: string | number | null, unit = '') => value === null ? 'niezweryfikowane' : `${numberText(value)}${unit ? ` ${unit}` : ''}`;

/** Exact decimal scaling using the shared fixed-point quantity helpers, never Number/rounding. */
export function formatFlowMapQuantity(quantity: { value: string; unit: string }): string {
  if (quantity.unit !== 'g') return `${numberText(quantity.value)} ${quantity.unit === 'piece' ? 'szt.' : quantity.unit === 'person' ? 'os.' : quantity.unit}`;
  const gramsInMilliunits = quantityUnits(quantity.value);
  const whole = gramsInMilliunits / 1000000n;
  const fraction = (gramsInMilliunits % 1000000n).toString().padStart(6, '0').replace(/0+$/, '');
  return `${whole}${fraction ? `,${fraction}` : ''} kg`;
}
export function nodeQuantityLabel(node: FlowMapNodeView): string {
  const known = node.quantities.map(formatFlowMapQuantity).join(' + ');
  return [known, node.quantityMissing || !known ? 'Ilość: niezweryfikowana' : ''].filter(Boolean).join(' · ');
}

export function FlowMapProvenance({ view }: { view: FlowMapView }) {
  return <div className={styles.provenance}>
    <strong>SYMULACJA</strong><span>Projekcja v{view.version}: <time>{view.asOf}</time></span>
    <span>Ostatnie zdarzenie: {view.provenance.lastEventAt ?? 'brak zdarzeń'}</span>
    <span>Potwierdzenie lokalnego odczytu: {view.provenance.lastSourceReadAt ?? 'niepotwierdzone'}</span>
  </div>;
}

export function FlowMapTotals({ view }: { view: FlowMapView }) {
  return <section className={styles.totals} aria-label={`Podsumowanie — ${view.scope.label}`}>
    <strong>{view.scope.label}</strong>
    <span>Ilości: {view.aggregates.quantities.map(formatFlowMapQuantity).join(' + ') || 'niezweryfikowane'}{view.aggregates.quantityMissing ? ' · część ilości niezweryfikowana' : ''}</span>
    <span>Partie w toku: {view.aggregates.wipBatchCount}</span>
    <span>Suma deklaracji obsady operacji: {qualified(view.aggregates.declaredOperationWorkers)} (nie unikalne osoby)</span>
    <span>Unikalne osoby: {qualified(view.aggregates.uniquePeople)}</span>
    <span>Dokładny koszt: {qualified(view.aggregates.exactCost)}</span>
    {view.sharedWork.map(pool => <div key={pool.id}>
      <strong>{pool.label}</strong>: {pool.personMinutes.replace('.', ',')} osobomin — {pool.poolScopeLabel}; {view.scope.label}.
      {!pool.reconciled && <span> Koszt wspólnej pracy nieuzgodniony.</span>}
      <ul>{pool.allocations.map(a => <li key={a.batchId}>{view.batches.find(b => b.id === a.batchId)?.label ?? a.batchId}: {a.personMinutes.replace('.', ',')} osobomin</li>)}</ul>
    </div>)}
  </section>;
}

export function TransferHistory({ transfers, view }: { transfers: readonly FlowMapTransfer[]; view: FlowMapView }) {
  const nodeLabel = (id: string) => view.nodes.find(n => n.id === id)?.label ?? id;
  return transfers.length ? <ol className={styles.history}>{transfers.map(t => <li key={t.eventId}>
    <strong>{view.batches.find(b => b.id === t.batchId)?.label ?? t.batchId}</strong>: {nodeLabel(t.from.nodeId)} → {nodeLabel(t.to.nodeId)} — {formatFlowMapQuantity(t.quantity)}.
    {' '}<time>{t.occurredAt}</time> · zdarzenie {t.sequence}
    {t.reason && <span> · Przyczyna straty: {t.reason}</span>}
    <span> · Okno pomiaru: {t.measurementWindow ? `${t.measurementWindow.start} – ${t.measurementWindow.end}` : 'niezweryfikowane'}</span>
    <span> · Przepływ/h: {t.ratePerHour === null ? 'niezweryfikowany' : `${numberText(t.ratePerHour)} ${t.quantity.unit === 'piece' ? 'szt.' : 'g'}/h`}</span>
  </li>)}</ol> : <p>Brak potwierdzonych transferów w tym zakresie.</p>;
}

export function BatchPaths({ view, selectedPathBatchId, onSelectPath }: { view: FlowMapView; selectedPathBatchId?: string | null; onSelectPath?: SelectFlowMapPath }) {
  if (!onSelectPath || view.empty) return null;
  return <div className={styles.controls} aria-label="Drogi partii">
    {view.batches.map(batch => <Button key={batch.id} type="button" aria-pressed={selectedPathBatchId === batch.id} onClick={e => onSelectPath(batch.id, e.currentTarget)}>Droga partii: {batch.label}</Button>)}
  </div>;
}

/** Shared fact rows for the accessible list and inline details; no projection or fixture reads. */
export function NodeFacts({ node, view }: { node: FlowMapNodeView; view: FlowMapView }) {
  return <div className={styles.facts}>
    <p><strong>{statusLabels[node.status]}</strong> · {nodeQuantityLabel(node)}</p>
    <p>{node.scope.label} · Partie w toku: {node.activeBatchIds.length}</p>
    <p>{node.staffingLabel}: {qualified(node.workerCount)}. Unikalne osoby: {qualified(node.uniquePeople)}.</p>
    {node.balances.length > 0 && <ul>{node.balances.map((b, i) => <li key={`${b.partId}-${b.nodeId}-${i}`}>
      {view.batches.find(batch => batch.id === b.batchId)?.label ?? b.batchId} · {b.partId}: {b.quantity ? formatFlowMapQuantity(b.quantity) : 'Ilość: niezweryfikowana'}
      {b.parentPartIds.length > 0 && <span> · Pochodzenie: {b.parentPartIds.join(', ')}</span>}
    </li>)}</ul>}
    {node.activities.length ? <ul className={styles.activities}>{node.activities.map(a => <li key={a.operationId}>
      <strong>{view.batches.find(b => b.id === a.batchId)?.label ?? a.batchId} — {a.label}</strong>
      <p>{statusLabels[a.status]} · {a.activityType === 'phase' ? 'Faza' : 'Zadanie'} · {a.kind === 'passive' ? 'pasywne' : a.kind === 'active' ? 'aktywne' : 'pomocnicze'}</p>
      <ul>{a.reasons.map(reason => <li key={reason}>{reasonLabels[reason] ?? reason}</li>)}</ul>
      <dl className={styles.measurements}>
        <div><dt>Rozpoczęcie</dt><dd>{a.startedAt ?? 'brak potwierdzenia'}</dd></div>
        <div><dt>Zakończenie</dt><dd>{a.completedAt ?? 'brak potwierdzenia'}</dd></div>
        <div><dt>Czas od rozpoczęcia</dt><dd>{qualified(a.elapsedMinutes, 'min')}</dd></div>
        <div><dt>Pozostały czas (estymata)</dt><dd>{qualified(a.remainingEstimatedMinutes, 'min')}</dd></div>
        <div><dt>Deklaracja obsady operacji</dt><dd>{qualified(a.workerCount)}</dd></div>
        <div><dt>Nakład operacji</dt><dd>{qualified(a.personMinutes, 'osobomin')}</dd></div>
      </dl>
    </li>)}</ul> : <p>Brak czynności w wybranym zakresie.</p>}
    <h4>Zasoby i zajęcie</h4>
    {!node.occupancyKnown && <p>Zajęcie: niezweryfikowane — brak jawnej rezerwacji.</p>}
    <ul>{node.resources.map(r => <li key={r.id}>{r.label} · Pojemność: {r.capacity ? formatFlowMapQuantity(r.capacity) : 'niezweryfikowana'} · Dostępność: {r.availability ? r.availability.map(w => `${w.start} – ${w.end}`).join('; ') : 'niezweryfikowana'}</li>)}</ul>
    <ul>{node.reservations.map(r => <li key={r.reservationId}>{r.reservationId}: {r.quantity ? formatFlowMapQuantity(r.quantity) : 'Ilość zajęcia: niezweryfikowana'} · {r.reservedAt} → {r.releasedAt ?? 'nie zwolniono'}</li>)}</ul>
    {node.qualifications.length > 0 && <ul aria-label="Ograniczenia weryfikacji">{node.qualifications.map((q, i) => <li key={`${q.identity}-${q.code}-${i}`}>{q.reason}</li>)}</ul>}
  </div>;
}

export interface FlowListProps {
  view: FlowMapView;
  selectedNodeId?: string | null;
  onSelectNode: SelectFlowMapNode;
  selectedPathBatchId?: string | null;
  onSelectPath?: SelectFlowMapPath;
}
export function FlowList({ view, selectedNodeId, onSelectNode, selectedPathBatchId, onSelectPath }: FlowListProps) {
  return <section className={styles.list} aria-label="Lista procesu — alternatywa mapy">
    <h2>Proces w liście</h2>
    <FlowMapProvenance view={view} />
    <FlowMapTotals view={view} />
    {view.empty ? <p role="status">Brak partii w wybranym zakresie. Zmień filtry.</p> : <>
      <BatchPaths view={view} selectedPathBatchId={selectedPathBatchId} onSelectPath={onSelectPath} />
      <ol className={styles.nodeList}>{view.nodes.map(node => <li key={node.id}>
        <h3>{node.label}</h3>
        <Button type="button" aria-pressed={selectedNodeId === node.id} onClick={e => onSelectNode(node.id, e.currentTarget)}>Szczegóły: {node.label}</Button>
        <NodeFacts node={node} view={view} />
      </li>)}</ol>
      <h3>{selectedPathBatchId ? `Potwierdzona droga partii: ${view.batches.find(b => b.id === selectedPathBatchId)?.label ?? selectedPathBatchId}` : 'Historia potwierdzonych transferów'}</h3>
      <p>{view.scope.label}. Droga obejmuje tylko transfery i straty, nie wszystkie możliwe krawędzie procesu.</p>
      <TransferHistory view={view} transfers={selectedPathBatchId ? view.batchPaths.find(p => p.batchId === selectedPathBatchId)?.transfers ?? [] : view.transfers} />
    </>}
  </section>;
}
export default FlowList;
