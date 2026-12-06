import { describe, expect, it } from 'vitest';
import type { FlowMapFixtureInput, FlowMapTopology } from './schema';
import { validateFlowMapFixture } from './validation';
import { computeFlowMapGeometry } from './geometry';
import type { FlowMapGeometry, FlowMapRect } from './geometry';

const id = (name: string) => `sim:map:${name}`;

// Independent of the concurrently authored scenario fixtures: two batches share this graph.
function fixture(): FlowMapFixtureInput {
  const stages = ['mix', 'autolyse', 'ferment', 'divide', 'shape', 'proof', 'oven', 'cool'];
  const nodes: FlowMapTopology['nodes'] = [
    ...['flour', 'water'].map(name => ({ id: id(name), label: name, zoneId: id('raw'), kind: 'source' as const })),
    ...stages.map(name => ({ id: id(name), label: name, zoneId: id('work'), kind: 'stage' as const })),
    { id: id('shop'), label: 'Sklep', zoneId: id('out'), kind: 'sink' },
    { id: id('waste'), label: 'Odpad', zoneId: id('out'), kind: 'waste' },
    { id: id('disconnected'), label: 'Oddzielny surowiec', zoneId: id('raw'), kind: 'source' },
  ];
  const pairs = [['flour', 'mix'], ['water', 'mix'], ...stages.slice(1).map((name, i) => [stages[i], name]), ['cool', 'shop'], ['divide', 'waste'], ['flour', 'mix']];
  return {
    schemaVersion: 1, id: id('fixture'), scenarioId: id('scenario'), source: 'simulation', generatorVersion: 'map-v1', layoutVersion: 1, seed: 1,
    interval: { start: '2026-12-04T08:00:00Z', end: '2026-12-04T16:00:00Z', zone: 'UTC' },
    topology: { version: 1, nodes, zones: [{ id: id('out'), label: 'Wyjście', order: 2 }, { id: id('work'), label: 'Pracownia', order: 1 }, { id: id('raw'), label: 'Surowce', order: 0 }], edges: pairs.map(([from, to], i) => ({ id: id(`edge-${i}`), from: id(from), to: id(to), label: 'Droga' })) },
    products: [{ id: id('product'), label: 'Chleb' }], recipes: [{ id: id('recipe'), productId: id('product'), label: 'Receptura' }], shifts: [],
    batches: ['a', 'b'].map(name => ({ id: id(`batch-${name}`), label: name, productId: id('product'), recipeId: id('recipe') })),
    parts: [], resources: [], operations: [], events: [],
  };
}

function topology(input = fixture()) {
  const result = validateFlowMapFixture(input);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.fixture.topology;
}

function contains(outer: FlowMapRect, inner: FlowMapRect) {
  expect(inner.x).toBeGreaterThanOrEqual(outer.x);
  expect(inner.y).toBeGreaterThanOrEqual(outer.y);
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
  expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height);
}

function invariants(g: FlowMapGeometry) {
  for (const node of g.nodes) {
    contains(g.bounds, node.rect);
    contains(node.rect, node.labelArea);
    expect(node.labelArea.width).toBeGreaterThanOrEqual(200);
    expect(node.labelArea.height).toBeGreaterThanOrEqual(48);
    for (const other of g.nodes.filter(other => other.id !== node.id)) {
      expect(node.rect.x + node.rect.width <= other.rect.x || other.rect.x + other.rect.width <= node.rect.x || node.rect.y + node.rect.height <= other.rect.y || other.rect.y + other.rect.height <= node.rect.y).toBe(true);
    }
  }
  for (const zone of g.zones) {
    contains(g.bounds, zone.rect);
    contains(zone.rect, zone.labelArea);
    for (const node of g.nodes.filter(node => node.zoneId === zone.id)) contains(zone.rect, node.rect);
  }
  for (const edge of g.edges) {
    const source = g.nodes.find(node => node.id === edge.from)!;
    const target = g.nodes.find(node => node.id === edge.to)!;
    expect(target.rank).toBeGreaterThan(source.rank);
    expect(edge.points.length).toBeGreaterThanOrEqual(2);
    const first = edge.points[0];
    const last = edge.points[edge.points.length - 1];
    const boundary = (p: typeof first, r: FlowMapRect) => ((p.x === r.x || p.x === r.x + r.width) && p.y >= r.y && p.y <= r.y + r.height) || ((p.y === r.y || p.y === r.y + r.height) && p.x >= r.x && p.x <= r.x + r.width);
    expect(boundary(first, source.rect)).toBe(true);
    expect(boundary(last, target.rect)).toBe(true);
    expect(edge.arrow.tip).toEqual(last);
    expect(edge.arrow.direction).toBe(g.template === 'rows-v1' ? 'down' : 'right');
    const approach = edge.points[edge.points.length - 2];
    expect(g.template === 'rows-v1' ? last.y - approach.y : last.x - approach.x).toBeGreaterThanOrEqual(10);
    expect(edge.path).toBe(edge.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' '));
    expect(edge.arrow.path).toContain(`${last.x} ${last.y}`);
    if (edge.labelArea) {
      contains(g.bounds, edge.labelArea);
      expect(edge.labelArea.width).toBeGreaterThanOrEqual(160);
      expect(edge.labelArea.height).toBeGreaterThanOrEqual(20);
    }
    for (const point of [...edge.points, ...edge.arrow.points]) contains(g.bounds, { ...point, width: 0, height: 0 });
    for (let i = 1; i < edge.points.length; i++) {
      const a = edge.points[i - 1]; const b = edge.points[i];
      expect(a.x === b.x || a.y === b.y).toBe(true);
      // No route crosses a node interior, including its own endpoints.
      for (const { rect: r } of g.nodes) {
        const crosses = a.x === b.x
          ? a.x > r.x && a.x < r.x + r.width && Math.max(a.y, b.y) > r.y && Math.min(a.y, b.y) < r.y + r.height
          : a.y > r.y && a.y < r.y + r.height && Math.max(a.x, b.x) > r.x && Math.min(a.x, b.x) < r.x + r.width;
        expect(crosses).toBe(false);
      }
    }
  }
  for (const lane of g.lanes) {
    expect(lane.coordinate).toBeGreaterThanOrEqual(lane.axis === 'x' ? g.bounds.x : g.bounds.y);
    expect(lane.coordinate).toBeLessThanOrEqual(lane.axis === 'x' ? g.bounds.x + g.bounds.width : g.bounds.y + g.bounds.height);
  }
}

describe('deterministic topology-only geometry', () => {
  it.each(['rows-v1', 'columns-v1'] as const)('lays out roots, joins, wrapped stages, branches and parallel edges: %s', template => {
    const t = topology(); const before = JSON.stringify(t);
    const g = computeFlowMapGeometry(t, 1, template);
    expect(g).toEqual(computeFlowMapGeometry(t, 1, template));
    expect(g.nodes).toHaveLength(13); expect(g.edges).toHaveLength(12);
    expect(g.zones.map(zone => zone.id)).toEqual([id('raw'), id('work'), id('out')]);
    expect(g.nodes.find(node => node.id === id('mix'))?.rank).toBe(1);
    expect(g.nodes.find(node => node.id === id('cool'))?.rank).toBe(8);
    expect(g.nodes.find(node => node.id === id('flour'))?.rect).toEqual(template === 'rows-v1'
      ? { x: 328, y: 112, width: 240, height: 160 }
      : { x: 312, y: 248, width: 240, height: 160 });
    expect(new Set(g.nodes.filter(node => node.zoneId === id('work')).map(node => template === 'rows-v1' ? node.rect.y : node.rect.x)).size).toBeGreaterThan(1);
    const parallel = g.edges.filter(edge => edge.from === id('flour') && edge.to === id('mix'));
    expect(parallel[0].path).not.toBe(parallel[1].path);
    expect(g.lanes).toHaveLength(g.edges.length);
    expect(new Set(g.lanes.map(lane => lane.coordinate)).size).toBe(g.edges.length);
    invariants(g);
    expect(JSON.stringify(t)).toBe(before);
    expect(Object.isFrozen(g)).toBe(true);
    expect(Object.isFrozen(g.nodes)).toBe(true);
    expect(Object.isFrozen(g.nodes[0].rect)).toBe(true);
    expect(Object.isFrozen(g.edges[0].points[0])).toBe(true);
    expect(Object.isFrozen(g.edges[0].arrow.points)).toBe(true);
  });

  it('canonicalizes reordered arrays and zone-order ties using IDs', () => {
    const input = fixture(); input.topology.zones.forEach(zone => { zone.order = 0; });
    const t = topology(input);
    for (const template of ['rows-v1', 'columns-v1'] as const) {
      const reversed = { ...t, nodes: [...t.nodes].reverse(), edges: [...t.edges].reverse(), zones: [...t.zones].reverse() };
      const g = computeFlowMapGeometry(t, 1, template);
      expect(computeFlowMapGeometry(reversed, 1, template)).toEqual(g);
      expect(g.zones.map(zone => zone.id)).toEqual([id('out'), id('raw'), id('work')]);
      invariants(g);
    }
  });

  it('changes only presentation across templates and bounds 2000-character labels', () => {
    const input = fixture(); input.topology.nodes[0].label = 'Ł'.repeat(2000);
    const t = topology(input); const before = JSON.stringify(input);
    const rows = computeFlowMapGeometry(t, 1, 'rows-v1'); const columns = computeFlowMapGeometry(t, 1, 'columns-v1');
    expect(rows.nodes.map(node => node.id)).toEqual(columns.nodes.map(node => node.id));
    expect(rows.edges.map(edge => edge.id)).toEqual(columns.edges.map(edge => edge.id));
    expect(rows.nodes.map(node => node.rect)).not.toEqual(columns.nodes.map(node => node.rect));
    expect(rows.nodes.find(node => node.id === id('flour'))?.label).toBe('Ł'.repeat(2000));
    invariants(rows); invariants(columns);
    expect(JSON.stringify(input)).toBe(before);
  });

  it('does not consume batch/playback/filter state and handles an isolated node with no edges', () => {
    const input = fixture();
    const original = computeFlowMapGeometry(topology(input), 1, 'rows-v1');
    input.seed = 42;
    input.batches[0].plannedPieces = 24;
    input.batches[1].label = 'Inna etykieta partii';
    // The topology-only boundary is the proof here; actual selectors/projection are U2/U5.
    expect(computeFlowMapGeometry(topology(input), 1, 'rows-v1')).toEqual(original);
    input.topology.nodes = [input.topology.nodes[0]];
    input.topology.edges = [];
    for (const template of ['rows-v1', 'columns-v1'] as const) {
      const g = computeFlowMapGeometry(topology(input), 1, template);
      expect(g.nodes[0].rank).toBe(0);
      expect(g.edges).toEqual([]); expect(g.lanes).toEqual([]);
      invariants(g);
    }
  });

  it.each(['rows-v1', 'columns-v1'] as const)('handles the 64-node/128-edge bound without overlap: %s', template => {
    const input = fixture();
    input.topology.nodes = Array.from({ length: 64 }, (_, i) => ({ id: id(`n${i}`), label: `Etap ${i}`, zoneId: id('work'), kind: i < 2 ? 'source' : 'stage' }));
    const pairs = Array.from({ length: 62 }, (_, i) => [i, i + 2]);
    pairs.push([0, 3], [1, 2]);
    input.topology.edges = [...pairs, ...pairs].map(([a, b], i) => ({ id: id(`e${i}`), from: id(`n${a}`), to: id(`n${b}`) }));
    const g = computeFlowMapGeometry(topology(input), 1, template);
    expect(g.nodes).toHaveLength(64); expect(g.edges).toHaveLength(128);
    invariants(g);
  });

  it('leaves cycle/dangling admission at U1, and fails fast if that contract is bypassed', () => {
    const input = fixture(); input.topology.edges.push({ id: id('cycle'), from: id('mix'), to: id('flour') });
    expect(validateFlowMapFixture(input).success).toBe(false);
    expect(() => computeFlowMapGeometry(input.topology, 1, 'rows-v1')).toThrow();
    input.topology.edges[0].to = id('absent');
    expect(() => computeFlowMapGeometry(input.topology, 1, 'rows-v1')).toThrow();
  });
});
