import { evaluateWeek, type WeekConstraint } from '../process-execution/week';
import { evaluateWeeklyStock, stockAt, type RecipeCoverageGap } from '../stock-inventory/recipe-coverage';
import { add, compare, decimal, ratio } from '../economics-investment/money';
import type { Movement } from '../stock-inventory/schema';
import { savedGrowthInputSchema, type GrowthCase, type SavedGrowthInput, type ScenarioGrowthInput } from './schema-growth';
import { known, type Evidence } from './values';

type Status = 'feasible' | 'unverified' | 'infeasible';
type ReasonCode = 'missing-evidence' | 'calendar-gap' | 'boundary-gap' | 'overnight-overlap' | 'unattributed-labor' |
  'process-constraint' | 'stock-evidence' | 'family-constraint' | 'sale-window' | 'channel-capacity' | 'ready-shortfall' | 'allocation-gap';
interface Reason { code: ReasonCode; scope: 'schedule' | 'production' | 'stock' | 'family' | 'service' | 'payment'; status: Exclude<Status, 'feasible'>; identity: string; detail: string; date?: string }
type RecordReason = (code: ReasonCode, scope: Reason['scope'], status: Reason['status'], identity: string, detail: string) => void;
type Week = ReturnType<typeof evaluateWeek>;
type Profile = ScenarioGrowthInput['growth']['calendar'][number];
type Sale = GrowthCase['sales'][number];
const minute = 60_000;
const dayMs = 86_400_000;
const statusOf = (reasons: Reason[]): Status => reasons.some(row => row.status === 'infeasible') ? 'infeasible' : reasons.length ? 'unverified' : 'feasible';

function localClock(zone: string) {
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const wall = (instant: number) => format.format(new Date(instant)).replace(' ', 'T');
  const offsets = new Map<string, number[]>();
  return {
    wall,
    resolve(date: string, clock: string) {
      const local = `${date}T${clock}:00`;
      const nominal = Date.parse(`${local}Z`);
      let candidates = offsets.get(date);
      if (!candidates) {
        const noon = Date.parse(`${date}T12:00:00Z`);
        candidates = [...new Set([-dayMs, 0, dayMs].map(delta => Date.parse(`${wall(noon + delta)}Z`) - noon - delta))];
        offsets.set(date, candidates);
      }
      const matches = candidates.map(offset => nominal - offset).filter(time => wall(time) === local);
      return matches.length === 1 ? matches[0] : null;
    },
  };
}
const adjacentDate = (date: string, delta: -1 | 1) => new Date(Date.parse(date) + delta * dayMs).toISOString().slice(0, 10);
const followingDate = (date: string) => adjacentDate(date, 1);

/** Local day repetition is an explicit mapping, not a calendar generator. */
export function evaluateGrowthFeasibility(raw: SavedGrowthInput) {
  const saved = savedGrowthInputSchema.parse(raw);
  const { input, publications } = saved;
  const operational = input.operational;
  const opInput = { ...operational, movements: operational.movements.filter(row => row.kind !== 'sale' && row.kind !== 'refund') };
  // Opening-mode sale assumptions are replaced by the growth case allocations, never charged twice.
  const constraints: WeekConstraint[] = [];
  const process = evaluateWeek(opInput, row => constraints.push(row));
  const coverageGaps: RecipeCoverageGap[] = [];
  const stock = evaluateWeeklyStock({ input: opInput, publications }, process, gap => coverageGaps.push(gap));
  const calendar = new Map(input.growth.calendar.map(day => [day.date, day]));
  const clock = localClock(operational.interval.zone);
  const operations = new Map(operational.operations.map(row => [row.id, row]));
  const resources = new Map(operational.resources.map(row => [row.id, row]));
  const lots = new Map(operational.lots.map(row => [row.id, row]));
  const unsupportedBatches = new Set(stock.coverage.filter(row => row.status === 'unverified').map(row => row.batchId));
  const stockGaps = new Set(stock.qualifications.map(row => row.identity));
  const movementLots = new Map(opInput.movements.map(row => [row.id, row]));
  for (const gap of stock.unmet) {
    const movement = movementLots.get(gap.movementId);
    if (movement) {
      stockGaps.add(movement.lotId);
      if (movement.targetLotId) stockGaps.add(movement.targetLotId);
    }
  }
  const stockLots = opInput.lots.map(lot => lot.batchId && unsupportedBatches.has(lot.batchId) ? { ...lot, admitted: false } : lot);
  const stockMovements = [...opInput.movements.filter(row => row.kind !== 'carry'), ...stock.movements.filter(row => row.id.startsWith('recipe:'))];
  const balances = new Map<number, ReturnType<typeof stockAt>>();
  const asOf = (instant: number) => {
    let balance = balances.get(instant);
    if (!balance) {
      balance = stockAt(stockLots, stockMovements, process, new Date(instant).toISOString(), true);
      balances.set(instant, balance);
    }
    return balance;
  };

  const cases = input.growth.cases.map(row => {
    const reasons: Reason[] = [];
    const report = (date?: string): RecordReason => (code, scope, status, identity, detail) => {
      if (!reasons.some(reason => reason.code === code && reason.identity === identity && reason.date === date && reason.detail === detail)) reasons.push({ code, scope, status, identity, detail, ...(date ? { date } : {}) });
    };
    if (!row.sales.length) report()('missing-evidence', 'service', 'unverified', row.kind, 'Brak pozycji pokrycia sprzedaży.');
    const sales = new Map<string, ReturnType<typeof saleResult>>();
    const dates = new Map<string, Sale[]>();
    for (const sale of row.sales) dates.set(sale.date, [...(dates.get(sale.date) ?? []), sale]);
    const lastSale = [...dates.keys()].sort().at(-1);
    if (lastSale) for (const date of calendar.keys()) if (date <= lastSale && !dates.has(date)) dates.set(date, []);
    const days = new Map<string, { consumed: Map<string, bigint>; carryCaps: Map<string, bigint | null>; dayEnd: number; qualified: boolean }>();
    let familyUsed = false;
    for (const [date, byDay] of [...dates].sort(([a], [b]) => a.localeCompare(b))) {
      const reason = report(date);
      const profile = calendar.get(date);
      if (!profile?.profileDate || !hasProof(profile.evidence)) {
        reason('calendar-gap', 'schedule', 'unverified', date, 'Brak źródłowego przypisania dnia do tygodnia.');
        byDay.forEach(sale => sales.set(sale.id, saleResult(sale, null)));
        continue;
      }
      const from = clock.resolve(profile.profileDate, '00:00');
      const to = clock.resolve(followingDate(profile.profileDate), '00:00');
      const targetFrom = clock.resolve(date, '00:00');
      const targetTo = clock.resolve(followingDate(date), '00:00');
      if (from === null || to === null || targetFrom === null || targetTo === null || to - from !== targetTo - targetFrom || to - from !== dayMs) {
        reason('calendar-gap', 'schedule', 'unverified', date, 'Niejednoznaczne godziny mapowania dnia.');
        byDay.forEach(sale => sales.set(sale.id, saleResult(sale, null)));
        continue;
      }
      const dayStart = Math.max(from, Date.parse(operational.interval.start));
      const dayEnd = Math.min(to, Date.parse(operational.interval.end));
      const boundaryFields = ['openingWip', 'closingWip', 'replenishment', 'outsidePeriodWork'] as const;
      const boundariesKnown = boundaryFields.every(field => {
        const present = hasProof(profile[field]);
        if (!present) reason('boundary-gap', 'schedule', 'unverified', field, 'Brak źródłowego uzgodnienia granicy profilu.');
        return present;
      });
      const dayOperations = process.operations.filter(result => {
        const source = operations.get(result.id)!;
        const start = Date.parse(result.start ?? source.requestedStart);
        const end = Date.parse(result.end ?? source.readyBy);
        return start < dayEnd && end >= dayStart;
      });
      const dayOpIds = new Set(dayOperations.map(operation => operation.id));
      const adjacentProfile = (delta: -1 | 1) => {
        const day = calendar.get(adjacentDate(date, delta));
        return day?.profileDate === adjacentDate(profile.profileDate!, delta) && hasProof(day.evidence) && hasProof(day[delta === -1 ? 'closingWip' : 'openingWip']);
      };
      const openingIds = new Set(operational.openingWip.filter(wip => dayOpIds.has(wip.operationId)).map(row => row.id));
      for (const constraint of constraints) if (dayOpIds.has(constraint.identity) || openingIds.has(constraint.identity)) {
        reason('process-constraint', 'production', constraint.status === 'violated' ? 'infeasible' : 'unverified', constraint.identity, constraint.reason);
      }
      const dayBatches = new Set(dayOperations.map(operation => operations.get(operation.id)!.batchId));
      for (const gap of coverageGaps) if (dayBatches.has(gap.batchId)) reason('stock-evidence', 'stock',
        gap.status === 'violated' && boundariesKnown ? 'infeasible' : 'unverified', gap.batchId, `Niepotwierdzone pokrycie składnika ${gap.ingredientId}.`);
      for (const result of dayOperations) {
        const operation = operations.get(result.id)!;
        if (result.start && result.end && ((Date.parse(result.start) < dayStart && !adjacentProfile(-1)) || (Date.parse(result.end) > dayEnd && !adjacentProfile(1)))) {
          reason('overnight-overlap', 'schedule', 'unverified', result.id, 'Operacja przechodzi przez granicę bez sąsiedniego pokrycia.');
        }
        if (result.deadlineMissed) reason('process-constraint', 'production', 'infeasible', result.id, 'Operacja nie mieści się w terminie.');
        if (operation.context.staff > 0 && !process.reservations.some(r => r.operationId === result.id && resources.get(r.resourceId)?.kind === 'role' && Number(r.amount) > 0 && r.end > r.start) && operation.kind !== 'passive') {
          reason('unattributed-labor', 'production', 'unverified', result.id, 'Brak nakładu przypisanego do roli.');
        }
      }
      const family = input.family;
      const applies = 'channel' in family ? byDay.some(sale => sale.channel === family.channel)
        : family.kind === 'additional-shift' ? dayOperations.length > 0 || family.shifts.some(shift => shift.date === date) : dayOperations.length > 0;
      familyUsed ||= applies;
      if (applies) checkFamily(family, profile, byDay, operational, process, dayOpIds, clock, reason);
      const consumed = new Map<string, bigint>();
      const carryCaps = new Map<string, bigint | null>();
      const previous = days.get(adjacentDate(date, -1));
      for (const carry of profile.carry ?? []) {
        const value = known(carry.units);
        if (!adjacentProfile(-1) || !previous?.qualified || !boundariesKnown || value === null || stockGaps.has(carry.lotId)) {
          carryCaps.set(carry.lotId, null);
          reason('boundary-gap', 'stock', 'unverified', carry.lotId, 'Nieuzgodniona ilość lub pochodzenie przeniesienia.');
          continue;
        }
        const priorLot = lots.get(carry.lotId)!;
        const ready = process.operations.find(row => row.id === priorLot.readyOperationId)?.end ?? priorLot.availableAt;
        const closing = BigInt(asOf(previous.dayEnd).lots.find(row => row.id === carry.lotId)?.saleable ?? '0');
        const priorCap = Date.parse(ready) < previous.dayEnd - dayMs ? previous.carryCaps.get(carry.lotId) : closing;
        if (priorCap == null) {
          carryCaps.set(carry.lotId, null);
          reason('boundary-gap', 'stock', 'unverified', carry.lotId, 'Brak wcześniejszego źródłowego przeniesienia.');
          continue;
        }
        const remaining = smaller(closing, priorCap) - (previous.consumed.get(carry.lotId) ?? 0n);
        const available = remaining > 0n ? remaining : 0n;
        const requested = BigInt(value);
        if (requested > available) reason('ready-shortfall', 'stock', 'infeasible', carry.lotId, 'Przeniesienie przekracza pozostały stan poprzedniego dnia.');
        carryCaps.set(carry.lotId, smaller(requested, available));
      }
      const channelTotals = new Map<string, bigint>();
      const serviceRoles = new Map<string, Set<string>>();
      const allocations: Movement[] = [];
      for (const sale of [...byDay].sort((a, b) => (a.dueBy ?? '99:99').localeCompare(b.dueBy ?? '99:99') || a.id.localeCompare(b.id))) {
        const units = known(sale.units);
        if (units === null) reason('missing-evidence', 'service', 'unverified', sale.id, 'Brak ilości planowanej.');
        else channelTotals.set(sale.channel, (channelTotals.get(sale.channel) ?? 0n) + BigInt(units));
        if (units === '0' && !sale.allocations.length) { sales.set(sale.id, saleResult(sale, 0n)); continue; }
        const channel = profile.channels.find(channel => channel.channel === sale.channel);
        const due = sale.dueBy === null ? null : clock.resolve(profile.profileDate, sale.dueBy);
        const serviceAt = checkService(input.family, sale, profile, due, clock, reason);
        if (!channel || !hasProof(channel.window.evidence) || due === null || serviceAt === null) {
          reason('sale-window', 'service', 'unverified', sale.id, 'Brak terminu lub źródłowego okna obsługi.');
        } else {
          if (serviceAt < dayStart || due >= dayEnd || sale.dueBy! < channel.window.start || sale.dueBy! > channel.window.end) reason('sale-window', 'service', 'infeasible', sale.id, 'Termin poza oknem obsługi lub profilem.');
          if (channel.roleId !== null) {
            const role = resources.get(channel.roleId)!;
            const capacity = known(role.capacity);
            const key = JSON.stringify([channel.roleId, due]);
            const reserved = serviceRoles.get(key) ?? new Set<string>();
            reserved.add(channel.channel);
            serviceRoles.set(key, reserved);
            const production = process.reservations.filter(slot => slot.resourceId === role.id && slot.start <= due && slot.end > due)
              .reduce((sum, slot) => add(sum, decimal(slot.amount)), ratio(0n));
            if (capacity === null) reason('missing-evidence', 'service', 'unverified', sale.id, 'Nieznana obsada kanału.');
            else if (!roleAt(role, due, due + 1) || compare(add(production, ratio(BigInt(reserved.size))), decimal(capacity)) > 0n) {
              reason('channel-capacity', 'service', 'infeasible', sale.id, 'Brak wolnej obsady kanału w terminie.');
            }
          }
        }
        let ready = 0n;
        let allocated = 0n;
        let complete = serviceAt !== null && serviceAt >= dayStart && serviceAt < dayEnd && boundariesKnown;
        for (const allocation of sale.allocations) {
          const value = known(allocation.units);
          if (value === null) { complete = false; continue; }
          const requested = BigInt(value);
          allocated += requested;
          if (requested === 0n || serviceAt === null || serviceAt < dayStart || serviceAt >= dayEnd) continue;
          const lot = lots.get(allocation.lotId)!;
          const balance = asOf(serviceAt).lots.find(row => row.id === lot.id);
          const readyOperation = process.operations.find(row => row.id === lot.readyOperationId);
          const unknown = !boundariesKnown || stockGaps.has(lot.id) || lot.evidence.status === 'missing' || (lot.batchId !== undefined && unsupportedBatches.has(lot.batchId));
          if (unknown) { complete = false; reason('stock-evidence', 'stock', 'unverified', lot.id, 'Niepotwierdzony stan, przydatność lub pokrycie partii.'); continue; }
          const readyAt = Math.max(Date.parse(lot.availableAt), Date.parse(readyOperation?.end ?? lot.availableAt));
          const balanceUnits = BigInt(balance?.saleable ?? '0');
          const cap = readyAt < from ? carryCaps.get(lot.id) : balanceUnits;
          if (cap == null) {
            complete = false;
            reason('boundary-gap', 'stock', 'unverified', lot.id, 'Brak jawnego przeniesienia partii z poprzedniego dnia.');
            continue;
          }
          const remaining = smaller(balanceUnits, cap) - (consumed.get(lot.id) ?? 0n);
          const available = readyOperation?.deadlineMissed || remaining < 0n ? 0n : remaining;
          if (requested > available) reason('ready-shortfall', 'stock', 'infeasible', sale.id, `Za mało gotowych sztuk z partii ${lot.id}: ${available}/${requested}.`);
          const applied = requested < available ? requested : available;
          consumed.set(lot.id, (consumed.get(lot.id) ?? 0n) + applied);
          if (applied > 0n) {
            let id = `growth:${allocations.length}`;
            while (movementLots.has(id)) id += ':';
            allocations.push({ id, lotId: lot.id, at: new Date(serviceAt).toISOString(), kind: 'consume',
              quantity: { value: applied.toString(), unit: 'piece' }, evidence: allocation.units, admitted: true, reason: 'Przydział wariantu rozwoju.' });
          }
          ready += applied;
        }
        if (units === null || allocated !== BigInt(units) || sale.allocations.some(part => part.units.status === 'missing')) {
          complete = false;
          reason('allocation-gap', 'stock', 'unverified', sale.id, 'Przydział partii nie pokrywa jawnie pozycji sprzedaży.');
        }
        sales.set(sale.id, saleResult(sale, complete || ready > 0n ? ready : null));
      }
      for (const [channel, amount] of channelTotals) {
        if (amount === 0n) continue;
        checkLimit(profile.channels.find(row => row.channel === channel)?.capacity, amount, 'service', channel, 'Limit kanału', reason);
      }
      if (allocations.length && opInput.movements.some(move => Date.parse(move.at) >= dayStart && Date.parse(move.at) < dayEnd && (consumed.has(move.lotId) || (move.targetLotId && consumed.has(move.targetLotId))))) {
        const cutoff = dayEnd - 1;
        const originalUnmet = new Set(asOf(cutoff).unmet.map(gap => gap.movementId));
        const committed = stockAt(stockLots, [...stockMovements, ...allocations], process, new Date(cutoff).toISOString(), true);
        for (const gap of committed.unmet) if (movementLots.has(gap.movementId) && !originalUnmet.has(gap.movementId)) {
          const knownCommitment = movementLots.get(gap.movementId)!.evidence.status !== 'missing';
          reason(knownCommitment ? 'ready-shortfall' : 'stock-evidence', 'stock', knownCommitment ? 'infeasible' : 'unverified', gap.movementId, 'Przydział koliduje z późniejszym ruchem zapasu w profilu.');
        }
      }
      days.set(date, { consumed, carryCaps, dayEnd, qualified: boundariesKnown });
    }
    if (row.sales.length && !familyUsed && reasons.length === 0) report()('missing-evidence', 'family', 'unverified', input.family.kind, 'Brak użycia wariantu w zadanym harmonogramie.');
    return { kind: row.kind, status: statusOf(reasons.filter(reason => reason.scope !== 'payment')), reasons, sales: row.sales.map(sale => sales.get(sale.id)!) };
  });
  const status = cases.some(row => row.status === 'infeasible') ? 'infeasible' : cases.some(row => row.status === 'unverified') ? 'unverified' : 'feasible';
  return { status, scope: 'supplied-schedule-not-demand' as const, cases, process, stock };
}

function saleResult(sale: Sale, ready: bigint | null) {
  return { saleId: sale.id, date: sale.date, productId: sale.productId, channel: sale.channel, dueBy: sale.dueBy, plannedUnits: known(sale.units), readyUnits: ready?.toString() ?? null };
}

const hasProof = (evidence: Evidence) => evidence.status !== 'missing' && compare(decimal(evidence.value), ratio(1n)) === 0n;
const smaller = (a: bigint, b: bigint) => a < b ? a : b;
function checkLimit(evidence: Evidence | undefined, amount: bigint, scope: Reason['scope'], id: string, label: string, report: RecordReason) {
  const value = evidence && known(evidence);
  if (value == null) report('missing-evidence', scope, 'unverified', id, `${label}: brak źródłowej wartości.`);
  else if (amount > BigInt(value)) report(scope === 'service' ? 'channel-capacity' : 'family-constraint', scope, 'infeasible', id, `${label}: przekroczono limit ${value}.`);
}
function roleAt(role: ScenarioGrowthInput['operational']['resources'][number], from: number, to: number) {
  return Number(known(role.capacity) ?? 0) > 0 && role.availability.some(slot => Date.parse(slot.start) <= from && Date.parse(slot.end) >= to);
}

function checkService(family: ScenarioGrowthInput['family'], sale: Sale, profile: Profile, due: number | null, clock: ReturnType<typeof localClock>, report: RecordReason) {
  if (due === null || !profile.profileDate) return null;
  if (family.kind === 'b2b-growth' && sale.channel === family.channel && hasProof(family.dispatchWindow.evidence) && (sale.dueBy! < family.dispatchWindow.start || sale.dueBy! > family.dispatchWindow.end)) {
    report('sale-window', 'service', 'infeasible', sale.id, 'Termin poza oknem wysyłki B2B.');
  }
  if (family.kind !== 'second-store' || sale.channel !== family.channel) return due;
  const duration = known(family.transferMinutes);
  if (duration === null || !hasProof(family.transferWindow.evidence)) return null;
  const from = clock.resolve(profile.profileDate, family.transferWindow.start);
  const until = clock.resolve(profile.profileDate, family.transferWindow.end);
  if (from === null || until === null) return null;
  const latest = Math.min(due, until) - Number(duration) * minute;
  if (latest < from) report('sale-window', 'service', 'infeasible', sale.id, 'Transfer nie mieści się w oknie przed sprzedażą.');
  return latest;
}

function checkFamily(family: ScenarioGrowthInput['family'], profile: Profile, sales: Sale[], operational: ScenarioGrowthInput['operational'], process: Week, dayOpIds: Set<string>, clock: ReturnType<typeof localClock>, report: RecordReason) {
  const missing = (id: string, detail: string, scope: Reason['scope'] = 'family') => report('missing-evidence', scope, 'unverified', id, detail);
  const breach = (id: string, detail: string) => report('family-constraint', 'family', 'infeasible', id, detail);
  const id = family.kind;
  if (family.kind === 'second-store' || family.kind === 'b2b-growth') {
    const relevant = sales.filter(sale => sale.channel === family.channel);
    if (!relevant.length) return;
    const total = relevant.reduce((sum, sale) => sum + BigInt(known(sale.units) ?? '0'), 0n);
    if (family.kind === 'second-store') {
      if (profile.channels.find(channel => channel.channel === family.channel)?.roleId !== family.roleId) missing(id, 'Brak przypisania obsady drugiego sklepu.', 'service');
      checkLimit(family.staffedSalesCapacity, total, 'service', id, 'Zdolność obsługi sklepu', report);
    } else {
      if (!hasProof(family.dispatchWindow.evidence)) missing(id, 'Brak źródłowego okna wysyłki.', 'service');
      for (const sale of relevant) checkLimit(family.orderCapacity, BigInt(known(sale.units) ?? '0'), 'service', sale.id, 'Limit zamówienia B2B', report);
      checkLimit(family.packingCapacity, total, 'service', id, 'Limit pakowania B2B', report);
      checkLimit(family.dispatchCapacity, total, 'service', id, 'Limit wysyłek B2B', report);
      if (known(family.paymentTerms) === null) missing(id, 'Nieuzgodniony termin płatności B2B.', 'payment');
    }
    return;
  }
  if (family.kind === 'additional-shift') {
    if (!hasProof(family.handoff) || !hasProof(family.overnightCoverage)) missing(id, 'Brak uzgodnienia przekazania zmiany lub obsady nocnej.');
    const roleIds = new Set(family.roleIds);
    const shifts = family.shifts.filter(row => row.date === profile.date);
    if (!shifts.length || !roleIds.size || !profile.profileDate) { missing(id, 'Brak pokrycia zmiany i ról dla dnia.'); return; }
    for (const shift of shifts) {
      if (!hasProof(shift.evidence)) { missing(shift.id, 'Brak źródła zmiany.'); continue; }
      const overnight = shift.end < shift.start;
      const from = clock.resolve(profile.profileDate, shift.start);
      const to = clock.resolve(overnight ? followingDate(profile.profileDate) : profile.profileDate, shift.end);
      if (from === null || to === null || overnight && !hasProof(family.overnightCoverage)) { missing(shift.id, 'Niezweryfikowane godziny zmiany.'); continue; }
      for (const roleId of roleIds) {
        const role = operational.resources.find(row => row.id === roleId)!;
        if (known(role.capacity) === null) missing(roleId, 'Nieznana obsada zmiany.');
        else if (!roleAt(role, from, to)) breach(shift.id, `Brak dostępności roli ${roleId} w czasie zmiany.`);
      }
    }
    return;
  }

  const selected = family.operationIds.filter(op => dayOpIds.has(op));
  if (!selected.length) { missing(id, 'Brak przypisanych operacji dla profilu.'); return; }
  const resourceId = 'resourceId' in family ? family.resourceId : family.roleId;
  const resource = operational.resources.find(row => row.id === resourceId)!;
  const reservations = process.reservations.filter(row => row.resourceId === resourceId && selected.includes(row.operationId) && row.end > row.start && Number(row.amount) > 0);
  if (selected.some(op => !reservations.some(row => row.operationId === op))) missing(id, 'Brak rezerwacji roli lub urządzenia dla wskazanej operacji.');
  if (family.kind === 'additional-person') {
    const count = known(family.headcount);
    const capacity = known(resource.capacity);
    if (count === null || capacity === null || !hasProof(family.skills) || !hasProof(family.availability)) missing(id, 'Brak źródłowej liczby osób, umiejętności lub dostępności.');
    else if (BigInt(count) === 0n || BigInt(count) > BigInt(capacity)) breach(id, 'Dodatkowa obsada poza zadanym zakresem roli.');
  } else if (family.kind === 'retarder') {
    const span = known(family.technologicalWindowMinutes);
    if (span === null || !hasProof(family.handoff)) missing(id, 'Brak okna technologicznego lub przekazania.');
    else if (reservations.some(row => compare(decimal(String((row.end - row.start) / minute)), decimal(span)) > 0n)) breach(id, 'Zajętość retardera przekracza okno technologiczne.');
  } else {
    const setup = family.kind === 'mixer' ? known(family.setupMinutes) : '0';
    const cleanup = family.kind === 'mixer' ? known(family.cleaningMinutes) : known(family.turnaroundMinutes);
    if (setup === null || cleanup === null) missing(id, 'Brak czasu przygotowania, czyszczenia lub obrotu urządzenia.');
    else {
      const extended = process.reservations.filter(row => row.resourceId === resourceId).map(row => selected.includes(row.operationId)
        ? { ...row, start: row.start - Number(setup) * minute, end: row.end + Number(cleanup) * minute } : row);
      const capacity = known(resource.capacity);
      for (const slot of extended.filter(row => selected.includes(row.operationId))) {
        if (!resource.availability.some(window => Date.parse(window.start) <= slot.start && Date.parse(window.end) >= slot.end)) breach(slot.operationId, 'Czas przygotowania lub obrotu wykracza poza dostępność urządzenia.');
        if (capacity !== null && [slot.start, ...extended.filter(row => row.start >= slot.start && row.start < slot.end).map(row => row.start)].some(at =>
          compare(extended.filter(row => row.start <= at && row.end > at).reduce((sum, row) => add(sum, decimal(row.amount)), ratio(0n)), decimal(capacity)) > 0n)) breach(slot.operationId, 'Brak zdolności urządzenia po uwzględnieniu przygotowania lub obrotu.');
      }
    }
  }
}
