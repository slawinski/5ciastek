import type { FlowMapProjection, FlowMapStatus } from './projection';
import { quantityText, quantityUnits } from '../stock-inventory/quantity';

export interface FlowMapFilters { batchId?: string; productId?: string; shiftId?: string }
const precedence: FlowMapStatus[] = ['blocked', 'active', 'waiting', 'unknown', 'complete', 'idle'];
export function summarizeStatus(statuses: readonly FlowMapStatus[]): FlowMapStatus {
  for (const status of precedence) if (statuses.includes(status)) return status;
  return 'idle';
}
function sumQuantities(rows: FlowMapProjection['balances']) {
  const amounts = new Map<'g' | 'piece', bigint>();
  for (const row of rows) if (row.quantity) amounts.set(row.quantity.unit, (amounts.get(row.quantity.unit) ?? 0n) + quantityUnits(row.quantity.value));
  return [...amounts].map(([unit, amount]) => ({ value: quantityText(amount), unit }));
}

/** One scope for map, list, details, path and totals. No geometry input or mutation. */
export function selectFlowMap(projection: FlowMapProjection, filters: FlowMapFilters = {}) {
  const batches = projection.batches.filter(b => (!filters.batchId || b.id === filters.batchId) && (!filters.productId || b.productId === filters.productId) && (!filters.shiftId || b.shiftId === filters.shiftId));
  const ids = new Set(batches.map(b => b.id));
  const activities = projection.activities.filter(a => ids.has(a.batchId));
  const balances = projection.balances.filter(b => ids.has(b.batchId));
  const reservations = projection.reservations.filter(r => ids.has(r.batchId));
  const transfers = projection.transfers.filter(t => ids.has(t.batchId));
  const labels = [filters.batchId ? projection.batches.find(b => b.id === filters.batchId)?.label ?? filters.batchId : null,
    filters.productId ? projection.products.find(p => p.id === filters.productId)?.label ?? filters.productId : null,
    filters.shiftId ? projection.shifts.find(s => s.id === filters.shiftId)?.label ?? filters.shiftId : null].filter(Boolean);
  const scope = { ...filters, label: labels.length ? `Zakres: ${labels.join(' / ')}` : 'Zakres: wszystkie partie', batchIds: [...ids] };
  const nodes = projection.topology.nodes.map(node => {
    const rows = activities.filter(a => a.nodeId === node.id);
    const stock = balances.filter(b => b.nodeId === node.id);
    const runs = new Set(rows.map(a => a.activityRunId).filter(Boolean));
    const occupancy = reservations.filter(r => runs.has(r.activityRunId));
    const nodeResources = projection.resources.filter(r => occupancy.some(o => o.resourceId === r.id) || rows.some(a => a.demands.some(d => d.resourceId === r.id)));
    const activeRows = rows.filter(a => a.startedAt !== null && a.completedAt === null);
    const activeBatchIds = [...new Set(rows.filter(a => a.startedAt !== null && a.completedAt === null).map(a => a.batchId))];
    return { ...node, scope, source: projection.provenance.source, asOf: projection.asOf, status: summarizeStatus(rows.map(a => a.status)), activeBatchIds,
      quantities: sumQuantities(stock), quantityMissing: stock.some(b => b.quantity === null), balances: stock, activities: rows,
      workerCount: !activeRows.length || activeRows.some(a => a.workerCount === null) ? null : activeRows.reduce((sum, a) => sum + (a.workerCount ?? 0), 0),
      staffingLabel: 'Suma deklaracji obsady operacji — nie unikalne osoby', uniquePeople: null,
      reservations: occupancy, occupancyKnown: occupancy.length > 0,
      resources: nodeResources,
      transfers: transfers.filter(t => t.from.nodeId === node.id || t.to.nodeId === node.id),
      qualifications: projection.qualifications.filter(q => q.identity === node.id || rows.some(a => a.operationId === q.identity) || stock.some(b => b.partId === q.identity) || occupancy.some(r => r.reservationId === q.identity) || nodeResources.some(r => r.id === q.identity)),
    };
  });
  return { version: projection.version, asOf: projection.asOf, provenance: projection.provenance, scope, empty: batches.length === 0,
    batches, nodes, activities, balances, reservations, transfers,
    batchPaths: batches.map(b => ({ batchId: b.id, transfers: transfers.filter(t => t.batchId === b.id) })),
    aggregates: { scope, quantities: sumQuantities(balances), quantityMissing: balances.some(b => b.quantity === null),
      wipBatchCount: batches.filter(b => activities.some(a => a.batchId === b.id && (a.status === 'waiting' || (a.startedAt !== null && a.completedAt === null))) || balances.some(row => row.batchId === b.id && projection.topology.nodes.some(n => n.id === row.nodeId && n.kind === 'stage') && (row.quantity === null || row.quantity.value !== '0'))).length,
      declaredOperationWorkers: !activities.some(a => a.startedAt !== null && a.completedAt === null) || activities.some(a => a.startedAt !== null && a.completedAt === null && a.workerCount === null) ? null : activities.reduce((sum, a) => sum + (a.workerCount ?? 0), 0), uniquePeople: null, exactCost: null },
    sharedWork: projection.sharedWork.map(pool => ({ ...pool, scope, allocations: pool.allocations.filter(a => ids.has(a.batchId)), poolScopeLabel: 'Nakład całej puli liczony raz; alokacje w wybranym zakresie' })),
    qualifications: projection.qualifications,
  };
}
export type FlowMapView = ReturnType<typeof selectFlowMap>;
