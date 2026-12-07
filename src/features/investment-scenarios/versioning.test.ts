import { describe, expect, it } from 'vitest';
import { scenarioFixture } from '@/tests/fixtures/investment-scenarios';
import { scenarioSchema } from './schema';
import { scenarioV2Schema } from './schema-v2';
import { upgradeScenario } from './upgrade';
import { monthlyFixture } from '@/tests/fixtures/investment-month';
import { sourced } from './reference';
import type { SavedGrowthInput } from './schema-growth';
import { evaluateScenarioGrowth } from './evaluate-growth';
import { versionedSavedInputSchema, versionedRunBodySchema } from './versioned';

describe('versioned investment inputs', () => {
  it('keeps the original v1 intact and marks new financial inputs missing', () => {
    const original = scenarioFixture(); const before = JSON.stringify(original);
    const upgraded = upgradeScenario(original);
    expect(scenarioSchema.parse(original)).toEqual(original);
    expect(JSON.stringify(original)).toBe(before);
    expect(upgraded.schemaVersion).toBe(2);
    expect(upgraded.batches.map(batch => batch.target)).toEqual([20, 12]);
    expect(upgraded.month).toBeNull();
    expect(upgraded.investment.deposit.status).toBe('missing');
    expect(scenarioV2Schema.parse(JSON.parse(JSON.stringify(upgraded)))).toEqual(upgraded);
  });
  it('rejects duplicate batches and a finished lot bound to another batch', () => {
    const input = upgradeScenario(scenarioFixture());
    input.batches.push(structuredClone(input.batches[0]));
    expect(scenarioV2Schema.safeParse(input).success).toBe(false);
    input.batches.pop();
    input.lots[0].batchId = input.batches[1].id;
    expect(scenarioV2Schema.safeParse(input).success).toBe(false);
  });
  it('round-trips v3 without opening economics and rejects unsupported versions, horizon or report basis', () => {
    const operational = monthlyFixture();
    const proof = sourced('1', 'day');
    const saved: SavedGrowthInput = { publications: operational.publications, input: { schemaVersion: 3, name: 'Rozwój', operational: operational.input,
      family: { kind: 'additional-person', roleId: 'baker', headcount: sourced('1', 'person'), skills: proof, availability: proof, operationIds: ['prep-A'] },
      baseline: { id: 'existing', version: 'v1', source: 'SYN', description: 'Piekarnia', period: { start: '2026-11-01', end: '2026-11-30' } },
      growth: { taxBasis: 'gross', currency: 'PLN', horizon: { start: '2026-12-31', operatingStart: '2027-01-01', end: '2027-01-31' }, calendar: [],
        cases: (['pessimistic', 'base', 'optimistic'] as const).map(kind => ({ kind, rationale: 'Brak danych', breakEven: { kind: 'all-fixed', evidence: proof }, drivers: [], sales: [], costs: [], cash: [], labor: [] })) } } };
    const body = { input: saved, output: evaluateScenarioGrowth(saved) };
    expect(versionedRunBodySchema.parse(JSON.parse(JSON.stringify(body)))).toEqual(body);
    expect(body.output).not.toHaveProperty('investment');
    expect(versionedRunBodySchema.safeParse({ ...body, output: { ...body.output, engineVersion: 'investment-scenario/4' } }).success).toBe(false);
    body.output.economics.basis = { ...body.output.economics.basis, taxBasis: 'net' };
    expect(versionedRunBodySchema.safeParse(body).success).toBe(false);
    saved.input.growth.horizon.end = '2037-01-31';
    expect(versionedSavedInputSchema.safeParse(saved).success).toBe(false);
  });
});
