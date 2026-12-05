import { describe, expect, it, vi } from 'vitest';
import { createFlowMapFixture, createFlowMapFixtureInput, mapRandomSequence } from './fixtures';
import { validateFlowMapFixture } from './validation';

describe('map-v1 authored examples', () => {
  it('pins uint32 PRNG values independently of clocks and global randomness', () => {
    expect(mapRandomSequence(0, 3)).toEqual([1013904223, 1196435762, 3519870697]);
    expect(mapRandomSequence(1, 3)).toEqual([1015568748, 1586005467, 2165703038]);
    expect(mapRandomSequence(4294967295, 3)).toEqual([1012239698, 806866057, 579071060]);
  });
  it.each(['A', 'B', 'C', 'D'] as const)('materializes and validates all of %s before replay', scenario => {
    const now = vi.spyOn(Date, 'now').mockImplementation(() => { throw Error('wall clock'); });
    const random = vi.spyOn(Math, 'random').mockImplementation(() => { throw Error('random'); });
    try {
      for (const seed of [0, 1, 4294967295]) {
        const fixture = createFlowMapFixture(scenario, seed);
        expect(fixture).toEqual(createFlowMapFixture(scenario, seed));
        expect(validateFlowMapFixture(createFlowMapFixtureInput(scenario, seed)).success).toBe(true);
        expect(Object.isFrozen(fixture.events[0].payload)).toBe(true);
        expect(fixture.events.every(e => e.source === 'simulation' && e.eventId.startsWith('sim:map:'))).toBe(true);
        expect(fixture.topology.nodes.filter(n => n.kind === 'stage').length).toBeGreaterThanOrEqual(8);
        expect(fixture.topology.nodes.filter(n => n.kind === 'source')).toHaveLength(2);
      }
    } finally { now.mockRestore(); random.mockRestore(); }
  });
  it('has a shared geometry stress topology and rejects invalid seed rather than wrapping', () => {
    const a = createFlowMapFixture('A');
    expect(a.batches).toHaveLength(2);
    expect(a.topology).toEqual(createFlowMapFixture('D').topology);
    expect(a.topology.edges.filter(e => e.to.endsWith(':mix'))).toHaveLength(2);
    expect(a.topology.edges.filter(e => e.from.endsWith(':cool'))).toHaveLength(2);
    expect(() => createFlowMapFixture('A', -1)).toThrow();
  });
  it('pins small materialized event fingerprints for the map-v1 seed boundaries', () => {
    const fingerprints = [0, 1, 4294967295].map(seed => ['A', 'B', 'C', 'D'].map(scenario => {
      const input = createFlowMapFixtureInput(scenario as 'A' | 'B' | 'C' | 'D', seed);
      let hash = 2166136261;
      for (const char of JSON.stringify(input.events)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
      return hash.toString(16).padStart(8, '0');
    }));
    expect(fingerprints).toEqual([
      ['12f6cc90', '1d772a65', '59e9f626', 'f1e4621d'],
      ['e4efcbdc', 'c2098529', '108aeb0e', '3a6e641d'],
      ['0874a03a', 'd4af6765', 'e18d2b78', '84de78b5'],
    ]);
  });
});
