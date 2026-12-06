import { FLOW_MAP_LIMITS, flowMapFixtureSchema } from './schema';
import type { FlowMapFixture, FlowMapQualification, ValidatedFlowMapFixture } from './schema';
import { quantityUnits } from '../stock-inventory/quantity';
import { add, compare, decimal, divide, ratio, times } from '../economics-investment/money';
import type { Rational } from '../recipes/precision';

export interface FlowMapValidationError { path: string; message: string }
export type FlowMapValidationResult = { success: true; fixture: ValidatedFlowMapFixture; qualifications: FlowMapQualification[] } | { success: false; errors: FlowMapValidationError[] };
const failure = (path: string, message: string): FlowMapValidationResult => ({ success: false, errors: [{ path, message }] });
const forbidden = new Set(['__proto__', 'prototype', 'constructor']);

/** Scan nesting before JSON.parse, without mistaking quoted braces for structure. */
function depthWithinLimit(text: string) {
  let depth = 0; let quoted = false; let escaped = false;
  for (const char of text) {
    if (quoted) { if (escaped) escaped = false; else if (char === '\\') escaped = true; else if (char === '"') quoted = false; }
    else if (char === '"') quoted = true;
    else if (char === '{' || char === '[') { if (++depth > FLOW_MAP_LIMITS.depth) return false; }
    else if (char === '}' || char === ']') depth--;
  }
  return true;
}

export function parseFlowMapJson(input: string | Uint8Array): FlowMapValidationResult {
  if ((typeof input === 'string' ? new TextEncoder().encode(input).byteLength : input.byteLength) > FLOW_MAP_LIMITS.bytes) return failure('$', 'Plik przekracza 1 MiB.');
  let text: string;
  try { text = typeof input === 'string' ? input : new TextDecoder('utf-8', { fatal: true }).decode(input); }
  catch { return failure('$', 'Plik nie jest poprawnym UTF-8.'); }
  if (!depthWithinLimit(text)) return failure('$', 'Przekroczono 16 poziomów JSON.');
  let candidate: unknown;
  try { candidate = JSON.parse(text); } catch { return failure('$', 'Niepoprawny JSON.'); }
  return validateFlowMapFixture(candidate);
}

/** Also used by authored generators: unknown input never becomes a usable fixture by shape alone. */
export function validateFlowMapFixture(candidate: unknown): FlowMapValidationResult {
  const guardErrors: FlowMapValidationError[] = [];
  const seen = new Set<object>();
  function inspect(value: unknown, path: string, depth: number) {
    if (depth > FLOW_MAP_LIMITS.depth) { guardErrors.push({ path, message: 'Przekroczono 16 poziomów JSON.' }); return; }
    if (typeof value === 'number' && (!Number.isFinite(value) || !Number.isSafeInteger(value))) guardErrors.push({ path, message: 'Liczba musi być bezpieczną liczbą całkowitą.' });
    if (value === null || typeof value !== 'object') return;
    if (seen.has(value)) { guardErrors.push({ path, message: 'JSON nie może zawierać cykli.' }); return; }
    seen.add(value);
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) { guardErrors.push({ path, message: 'Wymagany jest zwykły obiekt JSON.' }); return; }
    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
      if (forbidden.has(key)) guardErrors.push({ path: `${path}.${key}`, message: 'Niedozwolony klucz prototypu.' });
      else if (descriptor.get || descriptor.set) guardErrors.push({ path: `${path}.${key}`, message: 'Niedozwolony akcesor.' });
      else inspect(descriptor.value, `${path}.${key}`, depth + (typeof descriptor.value === 'object' && descriptor.value !== null ? 1 : 0));
    }
    seen.delete(value);
  }
  inspect(candidate, '$', 1);
  if (guardErrors.length) return { success: false, errors: guardErrors };
  try {
    const text = JSON.stringify(candidate);
    if (!text || new TextEncoder().encode(text).byteLength > FLOW_MAP_LIMITS.bytes) return failure('$', 'Plik przekracza 1 MiB lub nie jest JSON.');
  } catch { return failure('$', 'Niepoprawny obiekt JSON.'); }
  if (candidate !== null && typeof candidate === 'object' && 'events' in candidate && Array.isArray(candidate.events)) {
    const correctionIndex = candidate.events.findIndex(event => event !== null && typeof event === 'object' && event.type === 'event_corrected');
    if (correctionIndex >= 0) return failure(`$.events.${correctionIndex}.type`, 'event_corrected nie jest obsługiwane w fixture v1.');
  }
  const parsed = flowMapFixtureSchema.safeParse(candidate);
  if (!parsed.success) return { success: false, errors: parsed.error.issues.map(issue => ({ path: `$.${issue.path.join('.')}`, message: issue.code === 'custom' ? issue.message : 'Niepoprawne lub nieobsługiwane pole fixture v1 (typ, wersja, zakres albo jednostka).' })) };
  const f = parsed.data;
  const errors: FlowMapValidationError[] = [];
  const qualifications = [...(f.qualifications ?? [])];
  const error = (path: string, message: string) => errors.push({ path: `$.${path}`, message });
  const qualify = (identity: string, domain: FlowMapQualification['domain'], code: string, reason: string) => {
    if (!qualifications.some(q => q.identity === identity && q.code === code && q.reason === reason)) qualifications.push({ identity, domain, code, reason });
  };
  const identities = new Set<string>();
  function identity(value: string, path: string) { if (identities.has(value)) error(path, 'Powtórzona tożsamość.'); identities.add(value); }
  identity(f.id, 'id'); identity(f.scenarioId, 'scenarioId');
  function index<T extends { id: string }>(rows: T[], path: string) {
    rows.forEach((row, i) => identity(row.id, `${path}.${i}.id`));
    return new Map(rows.map(row => [row.id, row]));
  }
  const zones = index(f.topology.zones, 'topology.zones'); const nodes = index(f.topology.nodes, 'topology.nodes'); index(f.topology.edges, 'topology.edges');
  const products = index(f.products, 'products'); const recipes = index(f.recipes, 'recipes'); const shifts = index(f.shifts, 'shifts');
  const batches = index(f.batches, 'batches'); const parts = index(f.parts, 'parts'); const resources = index(f.resources, 'resources'); const operations = index(f.operations, 'operations');
  const sharedWork = index(f.sharedWork ?? [], 'sharedWork');
  const ref = (exists: boolean, path: string) => { if (!exists) error(path, 'Brak wskazanego obiektu lub niezgodny właściciel.'); };
  const start = Date.parse(f.interval.start); const end = Date.parse(f.interval.end);
  if (end - start > FLOW_MAP_LIMITS.intervalMs) error('interval.end', 'Przedział nie może przekraczać 31 dni.');
  function window(a: string, b: string, path: string) { if (Date.parse(a) < start || Date.parse(b) > end || Date.parse(b) <= Date.parse(a)) error(path, 'Niepoprawny przedział czasu fixture.'); }
  function instant(a: string, path: string) { if (Date.parse(a) < start || Date.parse(a) > end) error(path, 'Czas poza przedziałem fixture.'); }
  function acyclic(entries: { id: string; parents: string[] }[], path: string) {
    const pending = new Map(entries.map(row => [row.id, new Set(row.parents)])); const done = new Set<string>();
    while (pending.size) {
      const ready = [...pending].filter(([, parents]) => [...parents].every(parent => done.has(parent)));
      if (!ready.length) { error(path, 'Cykl lub brak poprzednika.'); break; }
      ready.forEach(([key]) => { done.add(key); pending.delete(key); });
    }
  }
  f.topology.nodes.forEach((node, i) => ref(zones.has(node.zoneId), `topology.nodes.${i}.zoneId`));
  f.topology.edges.forEach((edge, i) => { ref(nodes.has(edge.from) && nodes.has(edge.to), `topology.edges.${i}`); if (edge.from === edge.to) error(`topology.edges.${i}`, 'Pętla własna.'); });
  acyclic(f.topology.nodes.map(node => ({ id: node.id, parents: f.topology.edges.filter(edge => edge.to === node.id).map(edge => edge.from) })), 'topology');
  f.recipes.forEach((recipe, i) => ref(products.has(recipe.productId), `recipes.${i}.productId`));
  f.shifts.forEach((shift, i) => window(shift.start, shift.end, `shifts.${i}`));
  f.batches.forEach((batch, i) => { ref(products.has(batch.productId) && recipes.get(batch.recipeId)?.productId === batch.productId, `batches.${i}`); if (batch.shiftId) ref(shifts.has(batch.shiftId), `batches.${i}.shiftId`); });
  f.parts.forEach((part, i) => { ref(batches.has(part.batchId), `parts.${i}.batchId`); if (new Set(part.parentPartIds).size !== part.parentPartIds.length) error(`parts.${i}.parentPartIds`, 'Powtórzone źródło pochodzenia.'); part.parentPartIds.forEach(parent => ref(parts.has(parent), `parts.${i}.parentPartIds`)); });
  acyclic(f.parts.map(part => ({ id: part.id, parents: part.parentPartIds })), 'parts');
  f.resources.forEach((resource, i) => {
    if (!resource.capacity) qualify(resource.id, resource.kind === 'role' ? 'people' : 'machines', 'missing_capacity', 'Brak pojemności lub liczebności zasobu.');
    if (!resource.availability) qualify(resource.id, resource.kind === 'role' ? 'people' : 'machines', 'missing_availability', 'Brak przedziałów dostępności.');
    if (resource.capacity && (resource.kind === 'role') !== (resource.capacity.unit === 'person')) error(`resources.${i}.capacity`, 'Jednostka nie odpowiada rodzajowi zasobu.');
    resource.availability?.forEach((w, j) => { window(w.start, w.end, `resources.${i}.availability.${j}`); if (resource.availability!.some((other, k) => k < j && Date.parse(w.start) < Date.parse(other.end) && Date.parse(w.end) > Date.parse(other.start))) error(`resources.${i}.availability.${j}`, 'Nakładające się przedziały dostępności.'); });
  });
  f.operations.forEach((op, i) => {
    const path = `operations.${i}`;
    ref(batches.has(op.batchId) && nodes.has(op.nodeId), path); instant(op.requestedStart, `${path}.requestedStart`);
    if (op.readyBy) { instant(op.readyBy, `${path}.readyBy`); if (Date.parse(op.readyBy) < Date.parse(op.requestedStart)) error(path, 'Termin poprzedza gotowość.'); }
    op.predecessors.forEach(parent => ref(operations.has(parent), `${path}.predecessors`));
    if (op.sharedWorkId) ref(sharedWork.has(op.sharedWorkId), `${path}.sharedWorkId`);
    if (op.parentOperationId) { const parent = operations.get(op.parentOperationId); ref(parent?.activityType === 'phase' && parent.kind === 'passive' && parent.batchId === op.batchId && op.activityType === 'task', `${path}.parentOperationId`); }
    if (op.waitWindowMinutes === undefined) qualify(op.id, 'technology', 'missing_window', 'Brak okna technologicznego.');
    if (op.expectedDurationMinutes === undefined) qualify(op.id, 'technology', 'missing_duration', 'Brak estymaty czasu trwania.');
    op.demands.forEach((demand, j) => { const resource = resources.get(demand.resourceId); ref(!!resource, `${path}.demands.${j}.resourceId`); if (resource && demand.quantity && (resource.kind === 'role') !== (demand.quantity.unit === 'person')) error(`${path}.demands.${j}`, 'Jednostka nie odpowiada rodzajowi zasobu.'); if (!demand.quantity) qualify(op.id, resource?.kind === 'role' ? 'people' : 'machines', 'missing_quantity', `Brak ilości zapotrzebowania: ${demand.resourceId}.`); checkConversion(demand.quantity, resource?.capacity, demand.conversion, `${path}.demands.${j}`, op.id); });
  });
  acyclic(f.operations.map(op => ({ id: op.id, parents: [...op.predecessors, ...(op.parentOperationId ? [op.parentOperationId] : [])] })), 'operations');
  f.sharedWork?.forEach((pool, i) => {
    window(pool.start, pool.end, `sharedWork.${i}`);
    if (!pool.allocations) qualify(pool.id, 'finance', 'missing_allocation', 'Koszt wspólnej pracy nieuzgodniony.');
    else {
      const allocated = new Set<string>(); let sum = 0n;
      pool.allocations.forEach((allocation, j) => { ref(batches.has(allocation.batchId), `sharedWork.${i}.allocations.${j}`); if (allocated.has(allocation.batchId)) error(`sharedWork.${i}`, 'Powtórzona partia alokacji.'); allocated.add(allocation.batchId); const [whole, fraction = ''] = allocation.share.split('.'); sum += BigInt(whole) * 1000000000n + BigInt(fraction.padEnd(9, '0')); });
      if (sum !== 1000000000n) error(`sharedWork.${i}.allocations`, 'Udziały muszą sumować się do 1.');
    }
  });
  type Amount = FlowMapFixture['resources'][number]['capacity'];
  type Conversion = FlowMapFixture['operations'][number]['demands'][number]['conversion'];
  function checkConversion(quantity: Amount, capacity: Amount, conversion: Conversion, path: string, owner: string) {
    if (conversion && ((quantity && (quantity.unit === 'person' || conversion.from.unit !== quantity.unit)) || (capacity && conversion.to.unit !== capacity.unit))) error(path, 'Konwersja nie odpowiada jednostkom ilości i pojemności.');
    if (quantity && capacity && quantity.unit !== capacity.unit && !conversion) qualify(owner, 'machines', 'missing_conversion', 'Brak jawnej konwersji jednostek; ograniczenie niezweryfikowane.');
  }
  const created = new Set<string>(); const opened = new Set<string>();
  const stock = new Map<string, bigint | null>();
  const incomingParents = new Map<string, Set<string>>();
  const stockKey = (partId: string, nodeId: string, unit: string) => `${partId}|${nodeId}|${unit}`;
  const runs = new Map<string, { batchId: string; operationId: string; parent?: string; completed: boolean; end?: number }>();
  const startedOperations = new Set<string>();
  const reservations = new Map<string, { batchId: string; runId: string; resourceId: string; released: boolean; start: number; amount?: Rational }>();
  function reservationWindow(reservation: { resourceId: string; start: number }, until: number, owner: string) {
    const resource = resources.get(reservation.resourceId);
    if (resource?.availability && !resource.availability.some(w => Date.parse(w.start) <= reservation.start && Date.parse(w.end) >= until)) qualify(owner, resource.kind === 'role' ? 'people' : 'machines', 'outside_availability', 'Zajęcie poza zadeklarowaną dostępnością.');
  }
  let previousAt = -Infinity; let previousSequence = 0;
  f.events.forEach((event, i) => {
    const path = `events.${i}`; const time = Date.parse(event.occurredAt);
    identity(event.eventId, `${path}.eventId`); ref(event.scenarioId === f.scenarioId && batches.has(event.batchId), path);
    instant(event.occurredAt, `${path}.occurredAt`);
    if (time < previousAt || event.sequence <= previousSequence) error(path, 'Zdarzenia wymagają rosnącej sequence i niemalejącego occurredAt.');
    previousAt = time; previousSequence = event.sequence;
    if (event.type === 'batch_created') {
      if (created.has(event.batchId)) error(path, 'Partia została już utworzona.'); created.add(event.batchId);
      event.payload.parts.forEach((opening, j) => {
        const part = parts.get(opening.partId); ref(part?.batchId === event.batchId && nodes.has(opening.nodeId), `${path}.payload.parts.${j}`);
        if (opened.has(opening.partId) || part?.parentPartIds.length) error(path, 'Otwarcie nie może powielać części ani tworzyć zapasu potomka.');
        opened.add(opening.partId);
        if (opening.quantity) stock.set(stockKey(opening.partId, opening.nodeId, opening.quantity.unit), quantityUnits(opening.quantity.value));
        else { stock.set(stockKey(opening.partId, opening.nodeId, 'g'), null); stock.set(stockKey(opening.partId, opening.nodeId, 'piece'), null); qualify(opening.partId, 'materials', 'missing_quantity', 'Brak ilości otwarcia.'); }
      });
      return;
    }
    ref(created.has(event.batchId), `${path}.batchId`);
    if (event.type === 'quantity_moved' || event.type === 'loss_recorded') {
      const { from, to, quantity } = event.payload; const source = parts.get(from.partId); const target = parts.get(to.partId);
      ref(source?.batchId === event.batchId && !!target && created.has(target.batchId) && nodes.has(from.nodeId) && nodes.has(to.nodeId), `${path}.payload`);
      ref(f.topology.edges.some(edge => edge.from === from.nodeId && edge.to === to.nodeId), `${path}.payload.to`);
      if (event.type === 'loss_recorded') ref(nodes.get(to.nodeId)?.kind === 'waste', `${path}.payload.to.nodeId`);
      if (from.partId !== to.partId) {
        ref(!!target?.parentPartIds.includes(from.partId), `${path}.payload.to.partId`);
        const parents = incomingParents.get(to.partId) ?? new Set<string>(); parents.add(from.partId); incomingParents.set(to.partId, parents);
      }
      const amount = quantityUnits(quantity.value); if (amount <= 0n) error(`${path}.payload.quantity`, 'Transfer wymaga dodatniej ilości.');
      const fromKey = stockKey(from.partId, from.nodeId, quantity.unit); const toKey = stockKey(to.partId, to.nodeId, quantity.unit);
      if (!stock.has(fromKey)) error(`${path}.payload.from`, 'Brak zapasu źródłowego w tej jednostce i lokalizacji.');
      const available = stock.get(fromKey);
      if (available !== undefined && available !== null) { if (amount > available) error(path, 'Transfer przekracza dostępny zapas.'); stock.set(fromKey, available - amount); }
      else if (available === null) qualify(from.partId, 'materials', 'unknown_balance', 'Nieznana ilość źródła uniemożliwia potwierdzenie bilansu.');
      stock.set(toKey, stock.get(toKey) === null ? null : (stock.get(toKey) ?? 0n) + amount);
      if (event.payload.measurementWindow) window(event.payload.measurementWindow.start, event.payload.measurementWindow.end, `${path}.payload.measurementWindow`);
      else qualify(event.eventId, 'materials', 'missing_measurement_window', 'Brak okna pomiaru przepływu.');
      return;
    }
    if (event.type === 'activity_started') {
      const op = operations.get(event.payload.operationId); ref(op?.batchId === event.batchId, `${path}.payload.operationId`);
      identity(event.activityRunId, `${path}.activityRunId`);
      if (startedOperations.has(event.payload.operationId)) error(path, 'Operacja ma już uruchomienie.'); startedOperations.add(event.payload.operationId);
      const parent = event.payload.parentActivityRunId ? runs.get(event.payload.parentActivityRunId) : undefined;
      if (op?.parentOperationId) ref(!!parent && !parent.completed && parent.operationId === op.parentOperationId && parent.batchId === event.batchId, `${path}.payload.parentActivityRunId`);
      else if (parent || event.payload.parentActivityRunId) error(path, 'Nieoczekiwany etap nadrzędny.');
      if (op) {
        if (time < Date.parse(op.requestedStart)) qualify(op.id, 'technology', 'before_ready', 'Start przed zadeklarowaną gotowością.');
        const predecessors = op.predecessors.map(predecessor => [...runs.values()].find(r => r.operationId === predecessor));
        if (predecessors.some(predecessor => !predecessor?.completed)) qualify(op.id, 'technology', 'predecessor_incomplete', 'Start bez zakończenia poprzednika.');
        if (op.waitWindowMinutes !== undefined && predecessors.length && predecessors.every(predecessor => predecessor?.end !== undefined) && time - Math.max(...predecessors.map(predecessor => predecessor!.end!)) > Number(op.waitWindowMinutes) * 60000) qualify(op.id, 'technology', 'window_exceeded', 'Przekroczone okno technologiczne.');
        if (event.payload.workerCount === undefined && op.workerCount === undefined) qualify(op.id, 'people', 'missing_worker_count', 'Brak deklaracji obsady operacji.');
      }
      runs.set(event.activityRunId, { batchId: event.batchId, operationId: event.payload.operationId, parent: event.payload.parentActivityRunId, completed: false });
      return;
    }
    const run = runs.get(event.activityRunId);
    ref(!!run && run.batchId === event.batchId, `${path}.activityRunId`);
    if (event.type === 'resource_released') {
      const reservation = reservations.get(event.payload.reservationId);
      ref(!!reservation && reservation.batchId === event.batchId && reservation.runId === event.activityRunId && reservation.resourceId === event.payload.resourceId, `${path}.payload.reservationId`);
      if (reservation && !reservation.released) { reservationWindow(reservation, time, event.payload.reservationId); reservation.released = true; } // Same-identity release is idempotent (EVT-REQ-013).
      return;
    }
    if (!run || run.completed) { error(path, 'Aktywność nie została rozpoczęta lub jest zakończona.'); return; }
    if (event.type === 'activity_completed') {
      if ([...runs.values()].some(child => child.parent === event.activityRunId && !child.completed)) error(path, 'Etap nie może kończyć się przed zagnieżdżonym zadaniem.');
      run.completed = true; run.end = time;
      const op = operations.get(run.operationId);
      if (op?.readyBy && time > Date.parse(op.readyBy)) qualify(op.id, 'technology', 'deadline_missed', 'Zakończenie po zadeklarowanym terminie.');
    } else if (event.type === 'resource_reserved') {
      identity(event.payload.reservationId, `${path}.payload.reservationId`);
      const resource = resources.get(event.payload.resourceId); ref(!!resource, `${path}.payload.resourceId`);
      if (resource && event.payload.quantity && (resource.kind === 'role') !== (event.payload.quantity.unit === 'person')) error(path, 'Jednostka nie odpowiada rodzajowi zasobu.');
      if (event.payload.quantity && quantityUnits(event.payload.quantity.value) <= 0n) error(path, 'Zajęcie wymaga dodatniej ilości.');
      checkConversion(event.payload.quantity, resource?.capacity, event.payload.conversion, path, event.payload.reservationId);
      if (!event.payload.quantity) qualify(event.payload.reservationId, 'machines', 'missing_quantity', 'Brak ilości zajęcia.');
      const quantity = event.payload.quantity; const conversion = event.payload.conversion;
      const amount = quantity && resource?.capacity ? quantity.unit === resource.capacity.unit ? decimal(quantity.value) : conversion && conversion.from.unit === quantity.unit && conversion.to.unit === resource.capacity.unit ? times(decimal(quantity.value), divide(decimal(conversion.to.value), decimal(conversion.from.value))) : undefined : undefined;
      const reservation = { batchId: event.batchId, runId: event.activityRunId, resourceId: event.payload.resourceId, released: false, start: time, amount };
      reservationWindow(reservation, time, event.payload.reservationId);
      const active = [...reservations.values()].filter(r => !r.released && r.resourceId === event.payload.resourceId);
      if (resource?.capacity && amount) {
        if (active.some(r => !r.amount)) qualify(event.payload.reservationId, resource.kind === 'role' ? 'people' : 'machines', 'unknown_occupancy', 'Brak ilości innego zajęcia; ograniczenie niezweryfikowane.');
        const total = active.reduce((sum, r) => add(sum, r.amount ?? ratio(0n)), amount);
        if (compare(total, decimal(resource.capacity.value)) > 0n) qualify(event.payload.reservationId, resource.kind === 'role' ? 'people' : 'machines', 'capacity_exceeded', 'Potwierdzone zajęcie przekracza zadeklarowaną pojemność.');
      }
      reservations.set(event.payload.reservationId, reservation);
    }
  });
  for (const [partId, parents] of incomingParents) if (parts.get(partId)?.parentPartIds.some(parent => !parents.has(parent))) error('events', 'Złączenie pomija zadeklarowane źródło pochodzenia.');
  for (const [reservationId, reservation] of reservations) if (!reservation.released) reservationWindow(reservation, end, reservationId);
  f.qualifications?.forEach((q, i) => ref(identities.has(q.identity), `qualifications.${i}.identity`));
  if (errors.length) return { success: false, errors };
  // The parsed copy is immutable: callers cannot invalidate the checked history by mutating a prefix.
  function freeze(value: object) { Object.values(value).forEach(child => { if (child !== null && typeof child === 'object') freeze(child); }); Object.freeze(value); }
  freeze(f);
  return { success: true, fixture: f as ValidatedFlowMapFixture, qualifications };
}
