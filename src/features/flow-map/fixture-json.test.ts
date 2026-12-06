import { describe, expect, it, vi } from 'vitest';
import { createFlowMapFixture, createFlowMapFixtureInput } from './fixtures';
import { projectFlowMap } from './projection';
import { FLOW_MAP_LIMITS } from './schema';
import { parseFlowMapJson, validateFlowMapFixture } from './validation';
import { readFlowMapFile, serializeFlowMapFixture } from './fixture-json';

describe('local versioned fixture exchange', () => {
  it.each(['A', 'B', 'C', 'D'] as const)('round-trips every quantity position in %s without exporting normalized raw wrappers', scenario => {
    const fixture = createFlowMapFixture(scenario, 0);
    const result = parseFlowMapJson(new TextEncoder().encode(serializeFlowMapFixture(fixture, 'rows-v1')));
    if (!result.success) throw Error(JSON.stringify(result.errors));
    expect(result.fixture).toEqual({ ...fixture, layoutTemplate: 'rows-v1' });
  });

  it('exports complete B events and selected template; seed metadata never regenerates them', async () => {
    const fixture = createFlowMapFixture('B', 1);
    const text = serializeFlowMapFixture(fixture, 'columns-v1');
    const raw = JSON.parse(text);
    expect(raw.schemaVersion).toBe(1);
    expect(raw.layoutTemplate).toBe('columns-v1');
    expect(raw.events).toHaveLength(fixture.events.length);
    raw.seed = 4294967295;
    const bytes = new TextEncoder().encode(JSON.stringify(raw));
    const result = await readFlowMapFile({ size: bytes.length, arrayBuffer: async () => bytes.buffer });
    expect(result.success).toBe(true);
    if (!result.success) throw Error('Expected valid round-trip');
    expect(result.fixture.events).toEqual(fixture.events);
    const end = (f: typeof fixture) => {
      const projection = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
      // Seed is retained as provenance, not used to reconstruct authored facts.
      return { ...projection, provenance: { ...projection.provenance, seed: 1 } };
    };
    expect(end(result.fixture)).toEqual(end(fixture));
  });

  it('recursively restores only raw quantity pairs, retaining six-decimal kg and all versions', () => {
    const input = createFlowMapFixtureInput('C', 1);
    const opening = input.events.find(e => e.type === 'batch_created');
    if (!opening || opening.type !== 'batch_created') throw Error('Missing opening');
    // Keep conservation valid while exercising the smallest accepted mass quantum.
    opening.payload.parts[0].quantity = { value: '20.000001', unit: 'kg' };
    const parsed = validateFlowMapFixture(input);
    if (!parsed.success) throw Error(JSON.stringify(parsed.errors));
    const text = serializeFlowMapFixture(parsed.fixture, 'rows-v1');
    const raw = JSON.parse(text);
    expect(raw.events[0].payload.parts[0].quantity).toEqual({ value: '20.000001', unit: 'kg' });
    expect(text).not.toContain('"raw"');
    expect(raw.generatorVersion).toBe('map-v1');
    expect(raw.topology).toEqual(input.topology);
    const again = parseFlowMapJson(new TextEncoder().encode(text));
    expect(again.success).toBe(true);
    if (again.success) expect(again.fixture.events).toEqual(parsed.fixture.events);
  });

  it('rejects size before reading; reports read, UTF-8, schema, depth and prototype failures', async () => {
    const arrayBuffer = vi.fn();
    expect(await readFlowMapFile({ size: FLOW_MAP_LIMITS.bytes + 1, arrayBuffer })).toEqual({ success: false, errors: [{ path: '$', message: 'Plik przekracza 1 MiB.' }] });
    expect(arrayBuffer).not.toHaveBeenCalled();
    const fail = await readFlowMapFile({ size: 2, arrayBuffer: async () => { throw Error('disk'); } });
    expect(fail).toEqual({ success: false, errors: [{ path: '$', message: 'Nie udało się odczytać lokalnego pliku.' }] });
    for (const bytes of [new Uint8Array([255]), new TextEncoder().encode('{"schemaVersion":2}'), new TextEncoder().encode('['.repeat(17) + ']'.repeat(17)), new TextEncoder().encode('{"__proto__":{}}')]) {
      const result = await readFlowMapFile({ size: bytes.length, arrayBuffer: async () => bytes.buffer });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.errors[0].path).toMatch(/^\$/);
    }
  });
});
