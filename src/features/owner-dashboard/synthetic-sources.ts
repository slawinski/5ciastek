import 'server-only';
import { dashboardTimeZone, defaultDashboardDay, sourceDimensions, sourceDomains, type SourceKey, type SourcePacket } from './contracts';

// Select scope, day and family by key before opening a single report body.
const reports = new Map<string, () => SourcePacket>();
const keyOf = ({ scope, day, family }: SourceKey) => `${scope}/${day}/${family}`;
type Body = Pick<SourcePacket, 'label' | 'basis' | 'limitations' | 'readings'> & Partial<Pick<SourcePacket, 'asOf' | 'coverage' | 'reportId' | 'revision'>>;
function register(key: SourceKey, body: () => Body) {
  const { scope, day, family } = key;
  reports.set(keyOf(key), () => ({
    ...key, timeZone: dashboardTimeZone, domain: sourceDomains[family], dimensions: sourceDimensions(scope, family),
    reportId: `${scope}-${day}-${family}`, revision: 'v1', kind: family === 'ovenPlan' ? 'planned' : 'observed',
    asOf: `${day}T12:00:00+02:00`, coverage: 'partial', ...body(),
  }));
}

const main = { scope: 'demo-main', day: defaultDashboardDay } as const;
register({ ...main, family: 'sales' }, () => ({
  label: 'Syntetyczny raport sprzedaży', basis: 'Zakończona sprzedaż wybranego produktu i kanału do 12:00; w przykładzie nie było zwrotów.',
  limitations: 'Nie jest to wynik zamkniętego dnia ani miara całego popytu.',
  readings: { salesUnits: { value: 100, unit: 'piece' }, salesMoney: { value: 100_000, unit: 'PLN-minor' } },
}));
register({ ...main, family: 'waste' }, () => ({
  label: 'Syntetyczny rejestr odpadów', basis: 'Potwierdzone odrzucenie 10 sztuk wybranego produktu do 12:00.',
  limitations: 'Nie obejmuje zapasu pozostałego ani przecenionego.', readings: { wasteUnits: { value: 10, unit: 'piece' } },
}));
register({ ...main, family: 'stockout' }, () => ({
  label: 'Syntetyczny raport dostępności', basis: 'Potwierdzona niedostępność w godzinach sprzedaży od 10:00 do 11:00.',
  limitations: 'Sprawdzone godziny sprzedaży do 12:00; brak sprzedaży nie dowodzi niedostępności.',
  readings: { stockout: { value: 60, unit: 'minute' } },
}));
register({ ...main, family: 'economics' }, () => ({
  label: 'Syntetyczne pokrycie kosztów', asOf: '2026-06-19T23:59:00+02:00', coverage: 'partial',
  basis: 'Pokrycie kosztów kończy się poprzedniego dnia.', limitations: 'Brak kosztów dla wybranego dnia i osobnej wyceny odpadów.',
  readings: { wasteMoney: { gap: 'no-valuation' }, margin: { gap: 'prior-cost-coverage' } },
}));
register({ ...main, family: 'work' }, () => ({
  label: 'Syntetyczny raport pracy operacyjnej', asOf: `${main.day}T14:00:00+02:00`,
  basis: 'Uzgodnione anonimowe osobominuty pracy operacyjnej w lokalizacji do 14:00.',
  limitations: 'Bez grafiku, liczby osób i przypisania do produktu.', readings: { work: { value: 720, unit: 'person-minute' } },
}));
register({ ...main, family: 'overtime' }, () => ({
  label: 'Syntetyczny przegląd nadgodzin', asOf: null, coverage: 'none', basis: 'Nadgodziny wymagają właściwej reguły i okresu.',
  limitations: 'Nie dostarczono kwalifikowanego wyniku.', readings: { overtime: { gap: 'no-overtime-rule' } },
}));
register({ ...main, family: 'ovenPlan' }, () => ({
  label: 'Syntetyczny plan pieca OPT', reportId: 'ast-restricted-oven-report', revision: 'ast-restricted-revision',
  asOf: `${main.day}T06:43:00+02:00`, coverage: 'complete', basis: 'Plan: 360 minut pracy na 480 minut dostępności.',
  limitations: 'Rezerwacja w planie nie potwierdza zajęcia pieca.',
  readings: { ovenPlan: { value: 75, unit: 'percent', utilization: { minutes: 360, availableMinutes: 480, proof: 'qualified-plan' } } },
}));
register({ ...main, family: 'ovenObserved' }, () => ({
  label: 'Syntetyczny przegląd wykorzystania pieca', asOf: null, coverage: 'none', basis: 'Wykonanie wymaga potwierdzonego zajęcia i zwolnienia pieca oraz dostępności.',
  limitations: 'Brak zdarzeń do zakwalifikowania.', readings: { ovenObserved: { gap: 'no-occupation-record' } },
}));
register({ ...main, day: '2026-06-21', family: 'stockout' }, () => ({
  label: 'Syntetyczny raport dostępności', asOf: '2026-06-21T18:00:00+02:00', coverage: 'complete',
  basis: 'Sprawdzono wszystkie godziny sprzedaży od 08:00 do 18:00; potwierdzono brak niedostępności.',
  limitations: 'Tylko wybrany produkt, kanał i lokalizacja.', readings: { stockout: { value: 0, unit: 'minute' } },
}));
register({ ...main, scope: 'demo-other', family: 'sales' }, () => ({
  label: 'Syntetyczny raport Południe', reportId: 'ast-other-scope-report', basis: 'Zakończona sprzedaż w innej lokalizacji do 12:00; bez zwrotów.',
  limitations: 'Wyłącznie lokalizacja Południe, nie jest to wynik zamkniętego dnia.',
  readings: { salesUnits: { value: 847, unit: 'piece' }, salesMoney: { value: 847_000, unit: 'PLN-minor' } },
}));

export async function readSyntheticPacket(key: SourceKey): Promise<SourcePacket | undefined> {
  return reports.get(keyOf(key))?.();
}
