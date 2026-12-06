import type { FlowMapEvent, FlowMapFixture, FlowMapOperation, FlowMapQualification, FlowMapQuantity, ValidatedFlowMapFixture } from './schema';
import { quantityText, quantityUnits } from '../stock-inventory/quantity';
import { add, compare, decimal, divide, fixed, ratio, subtract, times } from '../economics-investment/money';
import { allocatePool } from '../economics-investment/allocation';
import type { Rational } from '../recipes/precision';

export type FlowMapStatus = 'blocked' | 'active' | 'waiting' | 'unknown' | 'complete' | 'idle';
export interface FlowMapProjectionOptions { cursor: number; asOf: string; lastSourceReadAt?: string | null }
export interface FlowMapBalance {
  batchId: string; partId: string; nodeId: string; unit: 'g' | 'piece' | null;
  quantity: { value: string; unit: 'g' | 'piece' } | null; parentPartIds: string[];
}
export interface FlowMapLaborSegment { start: string; end: string; workerCount: number | null; personMinutes: string | null }
export interface FlowMapActivity {
  operationId: string; batchId: string; nodeId: string; label: string; activityType: FlowMapOperation['activityType']; kind: FlowMapOperation['kind'];
  parentOperationId: string | null; sharedWorkId: string | null; activityRunId: string | null;
  demands: FlowMapOperation['demands'];
  status: FlowMapStatus; reasons: string[]; startedAt: string | null; completedAt: string | null;
  elapsedMinutes: string | null; remainingEstimatedMinutes: string | null; workerCount: number | null;
  personMinutes: string | null; laborSegments: FlowMapLaborSegment[];
}
export interface FlowMapReservation {
  reservationId: string; batchId: string; activityRunId: string; operationId: string; resourceId: string;
  quantity: FlowMapFixture['resources'][number]['capacity'] | null; reservedAt: string; releasedAt: string | null;
}
type TransferEvent = Extract<FlowMapEvent, { type: 'quantity_moved' | 'loss_recorded' }>;
export interface FlowMapTransfer {
  eventId: string; type: TransferEvent['type']; batchId: string; occurredAt: string; sequence: number;
  from: TransferEvent['payload']['from']; to: TransferEvent['payload']['to']; quantity: FlowMapQuantity;
  reason: string | null; measurementWindow: TransferEvent['payload']['measurementWindow'] | null;
  ratePerHour: string | null;
}

// Strings are display values (nine fractional places); all integration/comparison is exact rational.
const text = (value: Rational) => fixed(value, 9).replace(/\.?0+$/, '');
const duration = (start: string, end: string) => ratio(BigInt(Date.parse(end) - Date.parse(start)), 60000n);
const maximumZero = (value: Rational) => compare(value, ratio(0n)) < 0n ? ratio(0n) : value;

/** A complete U1-validated fixture plus an explicit prefix. asOf never consumes tied events. */
export function projectFlowMap(fixture: ValidatedFlowMapFixture, options: FlowMapProjectionOptions) {
  const { cursor, asOf } = options;
  const time = Date.parse(asOf);
  if (!Number.isInteger(cursor) || cursor < 0 || cursor > fixture.events.length || !Number.isFinite(time) || time < Date.parse(fixture.interval.start) || time > Date.parse(fixture.interval.end) || (cursor > 0 && Date.parse(fixture.events[cursor - 1].occurredAt) > time)) throw Error('Niepoprawny prefiks lub czas projekcji.');
  const events = fixture.events.slice(0, cursor);
  const historyCodes = new Set(['before_ready', 'predecessor_incomplete', 'window_exceeded', 'deadline_missed', 'capacity_exceeded', 'outside_availability', 'unknown_occupancy', 'unknown_balance', 'missing_measurement_window']);
  // Whole-file validation may know future violations. Authored descriptions of those violations
  // also wait for their evidence; the unfiltered declarations remain in the source fixture.
  const qualifications: FlowMapQualification[] = (fixture.qualifications ?? []).filter(q => !historyCodes.has(q.code));
  const qualify = (identity: string, domain: FlowMapQualification['domain'], code: string, reason: string) => {
    if (!qualifications.some(q => q.identity === identity && q.code === code && q.reason === reason)) qualifications.push({ identity, domain, code, reason });
    for (const authored of fixture.qualifications ?? []) if (authored.identity === identity && authored.code === code && !qualifications.some(q => q.identity === identity && q.code === code && q.reason === authored.reason)) qualifications.push(authored);
  };
  const resources = new Map(fixture.resources.map(r => [r.id, r]));
  const operations = new Map(fixture.operations.map(o => [o.id, o]));
  const parts = new Map(fixture.parts.map(p => [p.id, p]));
  const created = new Set<string>();
  const balances = new Map<string, { batchId: string; partId: string; nodeId: string; unit: 'g' | 'piece' | null; amount: bigint | null }>();
  const key = (partId: string, nodeId: string, unit: string | null) => `${partId}|${nodeId}|${unit}`;
  const transfers: FlowMapTransfer[] = [];
  const reservations = new Map<string, FlowMapReservation>();
  const reservationAmounts = new Map<string, Rational | null>();
  const runs = new Map<string, { operationId: string; startedAt: string; completedAt: string | null; changes: { at: string; workers: number | null }[] }>();
  const runByOperation = new Map<string, string>();

  function amountFor(quantity: FlowMapFixture['resources'][number]['capacity'], resourceId: string, conversion?: FlowMapFixture['operations'][number]['demands'][number]['conversion']): Rational | null {
    const capacity = resources.get(resourceId)?.capacity;
    if (!quantity || !capacity) return null;
    if (quantity.unit === capacity.unit) return decimal(quantity.value);
    return conversion ? times(decimal(quantity.value), divide(decimal(conversion.to.value), decimal(conversion.from.value))) : null;
  }
  function missingConversion(owner: string, resourceId: string, quantity: FlowMapFixture['resources'][number]['capacity'], conversion: FlowMapFixture['operations'][number]['demands'][number]['conversion']) {
    const capacity = resources.get(resourceId)?.capacity;
    if (quantity && capacity && quantity.unit !== capacity.unit && !conversion) qualify(owner, 'machines', 'missing_conversion', 'Brak jawnej konwersji jednostek; ograniczenie niezweryfikowane.');
  }
  function checkAvailability(reservation: FlowMapReservation, until: string) {
    const resource = resources.get(reservation.resourceId)!;
    if (resource.availability && !resource.availability.some(w => Date.parse(w.start) <= Date.parse(reservation.reservedAt) && Date.parse(w.end) >= Date.parse(until))) qualify(reservation.reservationId, resource.kind === 'role' ? 'people' : 'machines', 'outside_availability', 'Zajęcie poza zadeklarowaną dostępnością.');
  }
  for (const resource of fixture.resources) {
    const domain = resource.kind === 'role' ? 'people' : 'machines';
    if (!resource.capacity) qualify(resource.id, domain, 'missing_capacity', 'Brak pojemności lub liczebności zasobu.');
    if (!resource.availability) qualify(resource.id, domain, 'missing_availability', 'Brak przedziałów dostępności.');
  }
  for (const op of fixture.operations) {
    if (op.waitWindowMinutes === undefined) qualify(op.id, 'technology', 'missing_window', 'Brak okna technologicznego.');
    if (op.expectedDurationMinutes === undefined) qualify(op.id, 'technology', 'missing_duration', 'Brak estymaty czasu trwania.');
    for (const demand of op.demands) {
      if (!demand.quantity) qualify(op.id, resources.get(demand.resourceId)?.kind === 'role' ? 'people' : 'machines', 'missing_quantity', `Brak ilości zapotrzebowania: ${demand.resourceId}.`);
      missingConversion(op.id, demand.resourceId, demand.quantity, demand.conversion);
    }
  }
  for (const event of events) {
    if (event.type === 'batch_created') {
      created.add(event.batchId);
      for (const opening of event.payload.parts) {
        const unit = opening.quantity?.unit ?? null;
        balances.set(key(opening.partId, opening.nodeId, unit), { batchId: event.batchId, partId: opening.partId, nodeId: opening.nodeId, unit, amount: opening.quantity ? quantityUnits(opening.quantity.value) : null });
        if (!opening.quantity) qualify(opening.partId, 'materials', 'missing_quantity', 'Brak ilości otwarcia.');
      }
    } else if (event.type === 'quantity_moved' || event.type === 'loss_recorded') {
      const { from, to, quantity, measurementWindow } = event.payload;
      const source = balances.get(key(from.partId, from.nodeId, quantity.unit)) ?? balances.get(key(from.partId, from.nodeId, null))!;
      if (source.amount !== null) source.amount -= quantityUnits(quantity.value);
      else qualify(from.partId, 'materials', 'unknown_balance', 'Nieznana ilość źródła uniemożliwia potwierdzenie bilansu.');
      const targetKey = key(to.partId, to.nodeId, quantity.unit);
      const target = balances.get(targetKey) ?? { batchId: parts.get(to.partId)!.batchId, partId: to.partId, nodeId: to.nodeId, unit: quantity.unit, amount: 0n };
      if (target.amount !== null) target.amount += quantityUnits(quantity.value);
      balances.set(targetKey, target);
      if (!measurementWindow) qualify(event.eventId, 'materials', 'missing_measurement_window', 'Brak okna pomiaru przepływu.');
      transfers.push({ eventId: event.eventId, type: event.type, batchId: event.batchId, occurredAt: event.occurredAt, sequence: event.sequence, from, to, quantity, reason: event.type === 'loss_recorded' ? event.payload.reason : null, measurementWindow: measurementWindow ?? null,
        ratePerHour: measurementWindow ? text(times(divide(decimal(quantity.value), duration(measurementWindow.start, measurementWindow.end)), ratio(60n))) : null });
    } else if (event.type === 'activity_started') {
      const op = operations.get(event.payload.operationId)!;
      if (Date.parse(event.occurredAt) < Date.parse(op.requestedStart)) qualify(op.id, 'technology', 'before_ready', 'Start przed zadeklarowaną gotowością.');
      const predecessors = op.predecessors.map(predecessor => runs.get(runByOperation.get(predecessor) ?? ''));
      if (predecessors.some(p => !p?.completedAt)) qualify(op.id, 'technology', 'predecessor_incomplete', 'Start bez zakończenia poprzednika.');
      if (op.waitWindowMinutes !== undefined && predecessors.length && predecessors.every(p => p?.completedAt) && compare(duration(new Date(Math.max(...predecessors.map(p => Date.parse(p!.completedAt!)))).toISOString(), event.occurredAt), decimal(op.waitWindowMinutes)) > 0n) qualify(op.id, 'technology', 'window_exceeded', 'Przekroczone okno technologiczne.');
      const workers = event.payload.workerCount ?? op.workerCount ?? null;
      if (workers === null) qualify(op.id, 'people', 'missing_worker_count', 'Brak deklaracji obsady operacji.');
      runs.set(event.activityRunId, { operationId: op.id, startedAt: event.occurredAt, completedAt: null, changes: [{ at: event.occurredAt, workers }] });
      runByOperation.set(op.id, event.activityRunId);
    } else if (event.type === 'worker_count_changed') {
      runs.get(event.activityRunId)!.changes.push({ at: event.occurredAt, workers: event.payload.workerCount });
    } else if (event.type === 'activity_completed') {
      const run = runs.get(event.activityRunId)!; run.completedAt = event.occurredAt;
      const op = operations.get(run.operationId)!;
      if (op.readyBy && Date.parse(event.occurredAt) > Date.parse(op.readyBy)) qualify(op.id, 'technology', 'deadline_missed', 'Zakończenie po zadeklarowanym terminie.');
    } else if (event.type === 'resource_reserved') {
      const { reservationId, resourceId, quantity, conversion } = event.payload;
      const run = runs.get(event.activityRunId)!;
      const resource = resources.get(resourceId)!;
      const domain = resource.kind === 'role' ? 'people' : 'machines';
      if (!quantity) qualify(reservationId, domain, 'missing_quantity', 'Brak ilości zajęcia.');
      missingConversion(reservationId, resourceId, quantity, conversion);
      const amount = amountFor(quantity, resourceId, conversion);
      const active = [...reservations.values()].filter(r => r.resourceId === resourceId && r.releasedAt === null);
      if (amount && resource.capacity) {
        if (active.some(r => reservationAmounts.get(r.reservationId) === null)) qualify(reservationId, domain, 'unknown_occupancy', 'Brak ilości innego zajęcia; ograniczenie niezweryfikowane.');
        const total = active.reduce((sum, r) => add(sum, reservationAmounts.get(r.reservationId) ?? ratio(0n)), amount);
        if (compare(total, decimal(resource.capacity.value)) > 0n) qualify(reservationId, domain, 'capacity_exceeded', 'Potwierdzone zajęcie przekracza zadeklarowaną pojemność.');
      }
      const reservation: FlowMapReservation = { reservationId, resourceId, batchId: event.batchId, activityRunId: event.activityRunId, operationId: run.operationId, quantity: quantity ?? null, reservedAt: event.occurredAt, releasedAt: null };
      checkAvailability(reservation, event.occurredAt);
      reservations.set(reservationId, reservation); reservationAmounts.set(reservationId, amount);
    } else if (event.type === 'resource_released') {
      const reservation = reservations.get(event.payload.reservationId)!;
      if (reservation.releasedAt === null) { checkAvailability(reservation, event.occurredAt); reservation.releasedAt = event.occurredAt; }
    }
  }
  for (const reservation of reservations.values()) if (reservation.releasedAt === null) checkAvailability(reservation, asOf);

  const activities: FlowMapActivity[] = fixture.operations.map(op => {
    const runId = runByOperation.get(op.id); const run = runId ? runs.get(runId) : undefined;
    const reasons: string[] = [];
    let status: FlowMapStatus = run ? run.completedAt ? 'complete' : 'active' : 'idle';
    const until = run?.completedAt ?? asOf;
    const segments = run?.changes.map((change, i) => ({ start: change.at, end: run.changes[i + 1]?.at ?? until, workerCount: change.workers, personMinutes: change.workers === null ? null : text(times(duration(change.at, run.changes[i + 1]?.at ?? until), ratio(BigInt(change.workers)))) })) ?? [];
    let labor = ratio(0n); let laborKnown = !!run;
    for (const segment of segments) {
      if (segment.workerCount === null) laborKnown = false;
      else labor = add(labor, times(duration(segment.start, segment.end), ratio(BigInt(segment.workerCount))));
    }
    if (!run && created.has(op.batchId) && Date.parse(op.requestedStart) <= time) {
      let unknown = false;
      if (op.predecessors.some(p => !runs.get(runByOperation.get(p) ?? '')?.completedAt)) reasons.push('predecessor_incomplete');
      for (const demand of op.demands) {
        const resource = resources.get(demand.resourceId)!;
        if (!resource.capacity || !resource.availability || !demand.quantity) unknown = true;
        if (resource.availability && !resource.availability.some(w => Date.parse(w.start) <= time && Date.parse(w.end) > time)) reasons.push('outside_availability');
        const amount = amountFor(demand.quantity, demand.resourceId, demand.conversion);
        if (amount === null) unknown = true;
        else if (resource.capacity) {
          const active = [...reservations.values()].filter(r => r.resourceId === resource.id && r.releasedAt === null);
          if (active.some(r => reservationAmounts.get(r.reservationId) === null)) unknown = true;
          else if (compare(active.reduce((sum, r) => add(sum, reservationAmounts.get(r.reservationId)!), amount), decimal(resource.capacity.value)) > 0n) reasons.push('resource_busy');
        }
      }
      status = reasons.length ? 'waiting' : 'unknown';
      if (!reasons.length) reasons.push(unknown ? 'insufficient_constraints' : 'awaiting_start_fact');
    }
    const violations = qualifications.filter(q => (q.identity === op.id || [...reservations.values()].some(r => r.operationId === op.id && r.reservationId === q.identity)) && ['before_ready', 'predecessor_incomplete', 'window_exceeded', 'deadline_missed', 'capacity_exceeded', 'outside_availability'].includes(q.code));
    if (run && violations.length) { status = 'blocked'; reasons.push(...violations.map(q => q.code)); }
    return { operationId: op.id, batchId: op.batchId, nodeId: op.nodeId, label: op.label, activityType: op.activityType, kind: op.kind, parentOperationId: op.parentOperationId ?? null, sharedWorkId: op.sharedWorkId ?? null, activityRunId: runId ?? null, demands: op.demands, status, reasons: [...new Set(reasons)], startedAt: run?.startedAt ?? null, completedAt: run?.completedAt ?? null,
      elapsedMinutes: run ? text(duration(run.startedAt, until)) : null,
      remainingEstimatedMinutes: run?.completedAt ? '0' : run && op.expectedDurationMinutes !== undefined ? text(maximumZero(subtract(decimal(op.expectedDurationMinutes), duration(run.startedAt, until)))) : null,
      workerCount: run && !run.completedAt ? run.changes[run.changes.length - 1].workers : null, personMinutes: laborKnown ? text(labor) : null, laborSegments: segments };
  });
  const sharedWork = (fixture.sharedWork ?? []).map(pool => {
    const until = Math.min(time, Date.parse(pool.end)); const elapsed = ratio(BigInt(Math.max(0, until - Date.parse(pool.start))), 60000n);
    const personMinutes = times(elapsed, ratio(BigInt(pool.workerCount)));
    const allocation = allocatePool(personMinutes, null, pool.allocations?.map(a => a.share) ?? []);
    if (!allocation.reconciled) qualify(pool.id, 'finance', 'missing_allocation', 'Koszt wspólnej pracy nieuzgodniony.');
    return { id: pool.id, label: pool.label, personMinutes: text(personMinutes), reconciled: allocation.reconciled, allocations: (pool.allocations ?? []).map((a, i) => ({ batchId: a.batchId, share: a.share, personMinutes: text(allocation.allocations[i].quantity!) })) };
  });
  const resultBalances: FlowMapBalance[] = [...balances.values()].map(b => ({ batchId: b.batchId, partId: b.partId, nodeId: b.nodeId, unit: b.unit, quantity: b.amount === null || b.unit === null ? null : { value: quantityText(b.amount), unit: b.unit }, parentPartIds: parts.get(b.partId)!.parentPartIds }));
  return {
    version: 1 as const, fixtureId: fixture.id, cursor, asOf, topology: fixture.topology,
    provenance: { source: fixture.source, generatorVersion: fixture.generatorVersion, seed: fixture.seed, lastEventAt: events.at(-1)?.occurredAt ?? null, lastSourceReadAt: options.lastSourceReadAt ?? null,
      events: events.map(e => ({ eventId: e.eventId, source: e.source, occurredAt: e.occurredAt, recordedAt: e.recordedAt, actorId: e.actorId ?? null, sequence: e.sequence })) },
    batches: fixture.batches.map(b => ({ ...b, created: created.has(b.id) })), products: fixture.products, shifts: fixture.shifts,
    resources: fixture.resources, balances: resultBalances, activities, reservations: [...reservations.values()], transfers, sharedWork, qualifications,
    uniquePeople: null, exactCost: null,
  };
}
export type FlowMapProjection = ReturnType<typeof projectFlowMap>;
