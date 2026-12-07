import { describe, expect, it, vi } from 'vitest';
import { sourceFamilies, type SourceFamily, type SourceResults } from './contracts';
import { projectDashboard } from './projection';
import { readSyntheticPacket } from './synthetic-sources';

vi.mock('server-only', () => ({}));

const day = '2026-06-20';
const scope = 'demo-main';
const noon = '2026-06-20T12:00:00+02:00';
const previous = '2026-06-19T23:59:00+02:00';

async function sources(date = day, ...families: SourceFamily[]): Promise<SourceResults> {
  return new Map(await Promise.all((families.length ? families : sourceFamilies).map(async family =>
    [family, { status: 'read', packet: await readSyntheticPacket({ scope, day: date, family }) }] as const)));
}

const neutral = { status: 'unknown', message: 'Brak dostępnych danych' };

describe('synthetic daily projection', () => {
  it('qualifies AE1/AE2 independently with the original units, cutoff and basis', async () => {
    const view = projectDashboard(scope, day, await sources());
    expect(view).toMatchObject({ day, timeZone: 'Europe/Warsaw', synthetic: true, empty: false });
    expect(view.metrics).toMatchObject({
      salesUnits: { status: 'available', value: 100, unit: 'piece', evidence: { domain: 'SAL', day, asOf: noon, coverage: 'partial', kind: 'observed' } },
      salesMoney: { status: 'available', value: 100_000, unit: 'PLN-minor' },
      wasteUnits: { status: 'available', value: 10, unit: 'piece', evidence: { domain: 'STK' } },
      wasteMoney: { status: 'unknown' },
      stockout: { status: 'available', value: 60, unit: 'minute', evidence: { domain: 'SAL' } },
      margin: { status: 'unknown', context: { asOf: previous } },
      work: { status: 'available', value: 720, unit: 'person-minute', evidence: { domain: 'EVT' } },
      overtime: { status: 'unknown' },
      ovenPlan: { status: 'available', value: 75, unit: 'percent', evidence: { domain: 'OPT', kind: 'planned' } },
      ovenObserved: { status: 'unknown' },
    });
    expect(view.metrics.margin).not.toHaveProperty('evidence');
    expect(view.metrics.ovenObserved).not.toHaveProperty('value');
  });

  it('keeps cited zero distinct from a day without any packets', async () => {
    const covered = projectDashboard(scope, '2026-06-21', await sources('2026-06-21'));
    expect(covered.metrics.stockout).toMatchObject({ status: 'available', value: 0, unit: 'minute', evidence: {
      anchor: 'evidence-stockout', day: '2026-06-21', coverage: 'complete',
    } });
    const uncovered = projectDashboard(scope, '2026-06-22', await sources('2026-06-22'));
    expect(uncovered.empty).toBe(true);
    expect(Object.values(uncovered.metrics)).toEqual(Array(10).fill(neutral));
  });

  it('displays the qualified ECO result only with matching permitted inputs, not an AST calculation', async () => {
    const base = await sources();
    const eco = await readSyntheticPacket({ scope, day, family: 'economics' });
    const qualified = { ...eco, asOf: noon, coverage: 'partial', revision: 'qualified-2', basis: 'Wynik ECO: przychód po zwrotach i udokumentowane koszty zmienne', readings: {
      margin: { value: 41_999, unit: 'PLN-minor', proof: 'matching-variable-costs' },
    } };
    function margin(packet: object, withSales = true) {
      const inputs = new Map(base);
      if (!withSales) inputs.delete('sales');
      inputs.set('economics', { status: 'read', packet });
      return projectDashboard(scope, day, inputs).metrics.margin;
    }
    expect(margin(qualified)).toMatchObject({ status: 'available', value: 41_999, evidence: { revision: 'qualified-2', basis: qualified.basis } });
    expect(margin(qualified, false)).toEqual(neutral);
    for (const packet of [
      { ...qualified, asOf: previous }, { ...qualified, asOf: '2026-06-20T11:00:00+02:00' },
      { ...qualified, day: '2026-06-19' }, { ...qualified, revision: '' },
      { ...qualified, readings: { margin: { value: 41_999, unit: 'PLN-minor' } } },
      { ...qualified, readings: { margin: { value: 41_999, unit: 'piece', proof: 'matching-variable-costs' } } },
    ]) expect(margin(packet)).toEqual(neutral);
  });

  it('isolates a permitted source failure without leaking its cause', async () => {
    const inputs = new Map(await sources());
    inputs.set('sales', { status: 'failed' });
    const result = projectDashboard(scope, day, inputs);
    expect(result.empty).toBe(false);
    expect(result.metrics.salesUnits).toEqual({ status: 'unavailable', message: 'Źródło niedostępne' });
    expect(result.metrics.stockout).toMatchObject({ status: 'available', value: 60 });
  });

  it('keeps independent plan and qualified occupation/release observation, rejecting invalid ratios', async () => {
    const inputs = new Map(await sources());
    const observed = { ...await readSyntheticPacket({ scope, day, family: 'ovenObserved' }), asOf: noon, coverage: 'partial', readings: {
      ovenObserved: { value: 25, unit: 'percent', utilization: { minutes: 120, availableMinutes: 480, proof: 'occupation-release' } },
    } };
    function ovens(packet: object) {
      inputs.set('ovenObserved', { status: 'read', packet });
      const { ovenPlan, ovenObserved } = projectDashboard(scope, day, inputs).metrics;
      expect(ovenPlan).toMatchObject({ status: 'available', value: 75 });
      return ovenObserved;
    }
    expect(ovens(observed)).toMatchObject({ status: 'available', value: 25, evidence: { kind: 'observed' } });
    for (const packet of [
      { ...observed, day: '2026-06-21' }, { ...observed, kind: 'hypothetical' }, { ...observed, kind: 'planned' },
      { ...observed, readings: { ovenObserved: { value: 25, unit: 'percent', utilization: { ...observed.readings.ovenObserved.utilization, availableMinutes: 0 } } } },
      { ...observed, readings: { ovenObserved: { value: 25, unit: 'percent', utilization: { ...observed.readings.ovenObserved.utilization, proof: 'reservation' } } } },
    ]) expect(ovens(packet)).toEqual(neutral);
  });
});
