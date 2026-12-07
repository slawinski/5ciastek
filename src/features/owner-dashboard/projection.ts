import {
  dashboardTimeZone, scopes, sourceDimensions, sourceDomains, sourcePacketSchema,
  type DashboardMetric, type DashboardView, type MetricKey, type Scope, type SourceFamily, type SourcePacket, type SourceResults,
} from './contracts';

type Available = Extract<DashboardMetric, { status: 'available' }>;
const slots = {
  salesUnits: ['sales', 'piece'], salesMoney: ['sales', 'PLN-minor'], wasteUnits: ['waste', 'piece'],
  wasteMoney: ['economics', 'PLN-minor'], stockout: ['stockout', 'minute'], margin: ['economics', 'PLN-minor'],
  work: ['work', 'person-minute'], overtime: ['overtime', 'person-minute'],
  ovenPlan: ['ovenPlan', 'percent'], ovenObserved: ['ovenObserved', 'percent'],
} satisfies Record<MetricKey, [SourceFamily, Available['unit']]>;

const missing = { status: 'unknown', message: 'Brak dostępnych danych' } as const;
const unavailable = { status: 'unavailable', message: 'Źródło niedostępne' } as const;
const warsawDate = new Intl.DateTimeFormat('sv-SE', { timeZone: dashboardTimeZone, dateStyle: 'short' });
const localDay = (instant: string) => warsawDate.format(new Date(instant));

function safeGap(key: MetricKey, gap: string, packet: SourcePacket, day: string): DashboardMetric {
  if (key === 'margin' && gap === 'prior-cost-coverage' && packet.asOf && localDay(packet.asOf) < day) {
    return { status: 'unknown', message: 'Brak kosztów dla wybranego dnia', context: { asOf: packet.asOf } };
  }
  if (key === 'wasteMoney' && gap === 'no-valuation') return { status: 'unknown', message: 'Brak wyceny odpadów' };
  if (key === 'overtime' && gap === 'no-overtime-rule') return { status: 'unknown', message: 'Brak wyniku według właściwej reguły nadgodzin' };
  if (key === 'ovenObserved' && gap === 'no-occupation-record') return { status: 'unknown', message: 'Brak potwierdzonego zajęcia i zwolnienia pieca' };
  return missing;
}

export function projectDashboard(scope: Scope, day: string, sources: SourceResults): DashboardView {
  const packets = new Map<SourceFamily, SourcePacket>();
  for (const [family, result] of sources) {
    if (result.status !== 'read') continue;
    const parsed = sourcePacketSchema.safeParse(result.packet);
    if (!parsed.success) continue;
    const packet = parsed.data;
    const dimensions = sourceDimensions(scope, family);
    if (packet.scope !== scope || packet.day !== day || packet.family !== family || packet.domain !== sourceDomains[family]
      || packet.kind !== (family === 'ovenPlan' ? 'planned' : 'observed')
      || packet.dimensions.location !== dimensions.location || packet.dimensions.sku !== dimensions.sku
      || packet.dimensions.channel !== dimensions.channel || packet.dimensions.equipment !== dimensions.equipment
      || (packet.coverage === 'none') !== (packet.asOf === null)) continue;
    packets.set(family, packet);
  }

  function project(key: MetricKey, dependency?: DashboardMetric): DashboardMetric {
    if (dependency && dependency.status !== 'available') return missing;
    const [family, unit] = slots[key];
    if (sources.get(family)?.status === 'failed') return unavailable;
    const packet = packets.get(family);
    const reading = packet?.readings[key];
    if (!packet || !reading) return missing;
    if ('gap' in reading) return safeGap(key, reading.gap, packet, day);

    const { asOf, coverage, kind } = packet;
    if (!asOf || coverage === 'none' || localDay(asOf) !== day || kind === 'hypothetical' || reading.unit !== unit) return missing;
    if (dependency && (Date.parse(dependency.evidence.asOf) !== Date.parse(asOf) || dependency.evidence.coverage !== coverage)) return missing;
    const { value, proof, utilization } = reading;
    if (unit === 'percent') {
      if (!utilization || utilization.proof !== (kind === 'planned' ? 'qualified-plan' : 'occupation-release')
        || utilization.minutes > utilization.availableMinutes || value < 0 || value > 100
        || (value === 0) !== (utilization.minutes === 0)) return missing;
    } else if (!Number.isSafeInteger(value) || (key !== 'margin' && value < 0)) return missing;
    if ((key === 'margin' && proof !== 'matching-variable-costs') || (key === 'wasteMoney' && proof !== 'qualified-valuation')
      || (key === 'overtime' && proof !== 'applicable-overtime-rule') || (key === 'stockout' && value === 0 && coverage !== 'complete')) return missing;

    const { domain, label, reportId, revision, dimensions, timeZone, basis, limitations } = packet;
    return { status: 'available', value, unit, evidence: {
      anchor: `evidence-${key}`, domain, label, reportId, revision, dimensions, day, timeZone, asOf, coverage, kind, basis, limitations,
    } };
  }

  const salesMoney = project('salesMoney');
  const wasteUnits = project('wasteUnits');
  const metrics = {
    salesUnits: project('salesUnits'), salesMoney, wasteUnits, wasteMoney: project('wasteMoney', wasteUnits),
    stockout: project('stockout'), margin: project('margin', salesMoney), work: project('work'), overtime: project('overtime'),
    ovenPlan: project('ovenPlan'), ovenObserved: project('ovenObserved'),
  };
  return { synthetic: true, location: scopes[scope].location, day, timeZone: dashboardTimeZone,
    empty: Object.values(metrics).every(metric => metric === missing), metrics };
}
