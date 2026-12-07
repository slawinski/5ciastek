import { z } from 'zod';

export const defaultDashboardDay = '2026-06-20';
export const dashboardTimeZone = 'Europe/Warsaw';
export const dashboardDaySchema = z.iso.date();
export const scopes = {
  'demo-main': { location: 'Piekarnia demonstracyjna — Północ', sku: 'Chleb próbny', channel: 'Sklep demonstracyjny', equipment: 'Piec demonstracyjny A' },
  'demo-other': { location: 'Piekarnia demonstracyjna — Południe', sku: 'Bułka próbna', channel: 'Sklep demonstracyjny', equipment: 'Piec demonstracyjny B' },
};
export type Scope = keyof typeof scopes;
export const sourceDomains = {
  sales: 'SAL', waste: 'STK', stockout: 'SAL', economics: 'ECO', work: 'EVT', overtime: 'WRK', ovenPlan: 'OPT', ovenObserved: 'EVT',
} as const;
export type SourceFamily = keyof typeof sourceDomains;
export const sourceFamilies = Object.keys(sourceDomains) as SourceFamily[];

export function sourceDimensions(scope: Scope, family: SourceFamily) {
  const { location, sku, channel, equipment } = scopes[scope];
  if (family === 'ovenPlan' || family === 'ovenObserved') return { location, equipment };
  if (family === 'work' || family === 'overtime') return { location };
  return { location, sku, channel };
}

export interface SourceKey { scope: Scope; day: string; family: SourceFamily }
export type SourceResult = { status: 'read'; packet: unknown } | { status: 'failed' };
export type SourceResults = ReadonlyMap<SourceFamily, SourceResult>;

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*$/);
const unit = z.enum(['piece', 'PLN-minor', 'minute', 'person-minute', 'percent']);
const gap = z.enum(['no-valuation', 'prior-cost-coverage', 'no-overtime-rule', 'no-occupation-record']);
const reading = z.union([
  z.object({ value: z.number().finite(), unit, proof: z.enum(['matching-variable-costs', 'qualified-valuation', 'applicable-overtime-rule']).optional(),
    utilization: z.object({ minutes: z.int().nonnegative(), availableMinutes: z.int().positive(), proof: z.enum(['qualified-plan', 'occupation-release']) }).optional() }),
  z.object({ gap }),
]);

export const sourcePacketSchema = z.object({
  scope: z.enum(['demo-main', 'demo-other']), family: z.enum(sourceFamilies), day: dashboardDaySchema,
  timeZone: z.literal(dashboardTimeZone), domain: z.enum(['SAL', 'STK', 'ECO', 'EVT', 'WRK', 'OPT']),
  label: text, reportId: id, revision: id,
  dimensions: z.object({ location: text, sku: text.optional(), channel: text.optional(), equipment: text.optional() }),
  asOf: z.iso.datetime({ offset: true }).nullable(), coverage: z.enum(['partial', 'complete', 'none']),
  kind: z.enum(['observed', 'planned', 'hypothetical']), basis: text, limitations: text,
  readings: z.record(z.string(), reading),
});
export type SourcePacket = z.infer<typeof sourcePacketSchema>;

export const metricKeys = ['salesUnits', 'salesMoney', 'wasteUnits', 'wasteMoney', 'stockout', 'margin', 'work', 'overtime', 'ovenPlan', 'ovenObserved'] as const;
export type MetricKey = typeof metricKeys[number];
export type Evidence = Pick<SourcePacket, 'domain' | 'label' | 'reportId' | 'revision' | 'dimensions' | 'day' | 'timeZone' | 'basis' | 'limitations'> & {
  anchor: `evidence-${MetricKey}`;
  asOf: string;
  coverage: 'partial' | 'complete';
  kind: 'observed' | 'planned';
};
export type DashboardMetric =
  | { status: 'available'; value: number; unit: z.infer<typeof unit>; evidence: Evidence }
  | { status: 'unknown'; message: string; context?: { asOf: string } }
  | { status: 'unavailable'; message: string };
export interface DashboardView {
  synthetic: true;
  location: string;
  day: string;
  timeZone: typeof dashboardTimeZone;
  empty: boolean;
  metrics: Record<MetricKey, DashboardMetric>;
}
