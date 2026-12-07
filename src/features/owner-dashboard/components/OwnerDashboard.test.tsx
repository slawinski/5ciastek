// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { metricKeys, type DashboardMetric, type DashboardView, type MetricKey } from '../contracts';
import OwnerDashboard from './OwnerDashboard';

afterEach(cleanup);

// Test the renderer's input contract here; the built smoke drives the real projection and session loader.
function view(day: string, restricted = false, failWaste = false) {
  const available = (key: MetricKey, value: number, unit: Extract<DashboardMetric, { status: 'available' }>['unit']): DashboardMetric => ({
    status: 'available', value, unit, evidence: { anchor: `evidence-${key}`, label: 'Raport próbny',
      domain: 'SAL', reportId: 'demo-test', revision: 'v1', day, asOf: `${day}T12:00:00+02:00`, timeZone: 'Europe/Warsaw',
      kind: key === 'ovenPlan' ? 'planned' : 'observed', coverage: 'partial', dimensions: { location: 'Próba' },
      basis: 'Zakres próbny', limitations: 'Niepełny dzień' },
  });
  const missing = { status: 'unknown', message: 'Brak dostępnych danych' } as const;
  const metrics = Object.fromEntries(metricKeys.map(key => [key, missing])) as DashboardView['metrics'];
  if (day === '2026-06-21') metrics.stockout = available('stockout', 0, 'minute');
  if (day === '2026-06-20') {
    metrics.salesUnits = available('salesUnits', 100, 'piece');
    metrics.salesMoney = available('salesMoney', 100_000, 'PLN-minor');
    metrics.stockout = available('stockout', 60, 'minute');
    if (!restricted) {
      metrics.wasteUnits = failWaste ? { status: 'unavailable', message: 'Źródło niedostępne' } : available('wasteUnits', 10, 'piece');
      metrics.work = available('work', 720, 'person-minute');
      metrics.ovenPlan = available('ovenPlan', 75, 'percent');
      metrics.ovenObserved = { status: 'unknown', message: 'Brak potwierdzonego zajęcia i zwolnienia pieca' };
      metrics.margin = { status: 'unknown', message: 'Brak kosztów dla wybranego dnia', context: { asOf: '2026-06-19T23:59:00+02:00' } };
    }
  }
  return { ok: true, view: { synthetic: true, location: 'Próba', day, timeZone: 'Europe/Warsaw', empty: day === '2026-06-22', metrics } } as const;
}

it('shows synthetic day, attributed quantities, coverage and distinct plan and observed slots', () => {
  render(<OwnerDashboard result={view('2026-06-20')} />);
  expect(screen.getByText('Dane syntetyczne')).toBeTruthy();
  const input = screen.getByLabelText<HTMLInputElement>('Data raportu');
  expect([input.type, input.name, input.value, input.form?.method]).toEqual(['date', 'date', '2026-06-20', 'get']);
  for (const value of ['100 szt.', '1 000,00 PLN', '10 szt.', '60 min', '12 roboczogodzin']) {
    expect(screen.getByText(value)).toBeTruthy();
  }
  expect(within(screen.getByRole('region', { name: 'Plan' })).getByText('75%')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Wykonanie w przykładzie' })).queryByText('75%')).toBeNull();
  expect(screen.getByText('Brak potwierdzonego zajęcia i zwolnienia pieca')).toBeTruthy();
  expect(screen.getByText('Brak kosztów dla wybranego dnia')).toBeTruthy();
  expect(screen.getByText('19.06.2026, 23:59').getAttribute('datetime')).toBe('2026-06-19T23:59:00+02:00');
  const sourceLinks = screen.getAllByRole('link', { name: /^Źródło:/ });
  expect(sourceLinks).toHaveLength(6);
  for (const link of sourceLinks) {
    const href = link.getAttribute('href')!;
    expect(href).toMatch(/^#evidence-/);
    expect(document.querySelector(href)?.getAttribute('tabindex')).toBe('-1');
  }
});

it('distinguishes confirmed zero, empty date and isolated source failure', () => {
  const { rerender } = render(<OwnerDashboard result={view('2026-06-21')} />);
  expect(screen.getByText('0 min')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Źródło: Niedostępność produktu' })).toBeTruthy();
  rerender(<OwnerDashboard result={view('2026-06-22')} />);
  expect(screen.getByText('Brak raportów dla wybranej daty.')).toBeTruthy();
  expect(screen.queryByText('0 min')).toBeNull();
  rerender(<OwnerDashboard result={view('2026-06-20', false, true)} />);
  expect(screen.getByText('Źródło niedostępne')).toBeTruthy();
  expect(screen.getByText('100 szt.')).toBeTruthy();
});

it('removes restricted values, cutoffs and anchors even after rendering the full view', () => {
  const { rerender } = render(<OwnerDashboard result={view('2026-06-20')} />);
  rerender(<OwnerDashboard result={view('2026-06-20', true)} />);
  expect(screen.getByText('100 szt.')).toBeTruthy();
  expect(screen.getAllByText('Brak dostępnych danych')).toHaveLength(7);
  expect(screen.queryByText('75%')).toBeNull();
  expect(screen.queryByText('19.06.2026, 23:59')).toBeNull();
  expect(document.querySelector('#evidence-ovenPlan')).toBeNull();
});

it.each(['denied', 'auth', 'invalid-date'] as const)('renders a safe %s state without metrics', category => {
  render(<OwnerDashboard result={{ ok: false, category }} />);
  expect(screen.getByRole('alert').textContent).toMatch({
    denied: /Brak dostępu/, auth: /Nie można teraz sprawdzić uprawnień/, 'invalid-date': /Wybierz jedną poprawną datę/,
  }[category]);
  expect(screen.queryByRole('region', { name: 'Wykonanie w przykładzie' })).toBeNull();
  expect(screen.queryByLabelText('Data raportu') !== null).toBe(category === 'invalid-date');
  expect(screen.queryByRole('link', { name: 'Ponów odczyt' }) !== null).toBe(category === 'auth');
});
