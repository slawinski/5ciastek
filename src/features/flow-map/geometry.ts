import type { FlowMapFixture, FlowMapTopology } from './schema';

export type FlowMapLayoutTemplate = NonNullable<FlowMapFixture['layoutTemplate']>;
export interface FlowMapPoint { readonly x: number; readonly y: number }
export interface FlowMapRect extends FlowMapPoint { readonly width: number; readonly height: number }
export interface FlowMapNodeGeometry {
  readonly id: string;
  readonly zoneId: string;
  readonly label: string;
  readonly rank: number;
  readonly rect: FlowMapRect;
  /** Bounded display area: wrap/clamp here; retain the full label in the accessible list. */
  readonly labelArea: FlowMapRect;
}
export interface FlowMapZoneGeometry {
  readonly id: string;
  readonly label: string;
  readonly rect: FlowMapRect;
  readonly labelArea: FlowMapRect;
}
export interface FlowMapEdgeLane {
  readonly edgeId: string;
  readonly axis: 'x' | 'y';
  readonly coordinate: number;
}
export interface FlowMapEdgeGeometry {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly label?: string;
  readonly labelArea?: FlowMapRect;
  readonly points: readonly FlowMapPoint[];
  readonly path: string;
  readonly lane: FlowMapEdgeLane;
  readonly arrow: {
    readonly tip: FlowMapPoint;
    readonly direction: 'down' | 'right';
    readonly points: readonly FlowMapPoint[];
    readonly path: string;
  };
}
export interface FlowMapGeometry {
  readonly topologyVersion: FlowMapTopology['version'];
  readonly layoutVersion: FlowMapFixture['layoutVersion'];
  readonly template: FlowMapLayoutTemplate;
  readonly nodes: readonly FlowMapNodeGeometry[];
  readonly edges: readonly FlowMapEdgeGeometry[];
  readonly zones: readonly FlowMapZoneGeometry[];
  readonly lanes: readonly FlowMapEdgeLane[];
  readonly bounds: FlowMapRect;
}

const compareId = (a: { id: string }, b: { id: string }) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const rect = (x: number, y: number, width: number, height: number): FlowMapRect => Object.freeze({ x, y, width, height });
const point = (x: number, y: number): FlowMapPoint => Object.freeze({ x, y });
const path = (points: readonly FlowMapPoint[]) => points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');

/**
 * Presentation only. Pass topology from validateFlowMapFixture/parseFlowMapJson, never a
 * projection or filtered subgraph. Callers may memoize by structural topology/version/template;
 * this function has no cache, clock, viewport or production-state inputs.
 *
 * Four cells wrap within each explicitly ordered zone. Longest-predecessor rank, then ID,
 * fixes cell order. Separate row corridors and exterior edge lanes avoid node interiors,
 * including joins, cross-zone routes, disconnected roots and duplicate endpoint pairs.
 */
export function computeFlowMapGeometry(
  topology: FlowMapTopology,
  layoutVersion: FlowMapFixture['layoutVersion'],
  template: FlowMapLayoutTemplate,
): FlowMapGeometry {
  const columns = template === 'columns-v1';
  const zones = [...topology.zones].sort((a, b) => a.order - b.order || compareId(a, b));
  const nodes = [...topology.nodes].sort(compareId);
  const edges = [...topology.edges].sort(compareId);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const incoming = new Map(nodes.map(node => [node.id, edges.filter(edge => edge.to === node.id)]));
  const outgoing = new Map(nodes.map(node => [node.id, edges.filter(edge => edge.from === node.id)]));
  const ranks = new Map<string, number>();
  // This is a contract assertion, not a second import validator. Never hang if bypassed.
  if (edges.some(edge => !byId.has(edge.from) || !byId.has(edge.to))) throw new Error('Geometry requires validated topology: dangling edge.');
  while (ranks.size < nodes.length) {
    const ready = nodes.filter(node => !ranks.has(node.id) && incoming.get(node.id)!.every(edge => ranks.has(edge.from)));
    if (!ready.length) throw new Error('Geometry requires validated acyclic topology.');
    for (const node of ready) ranks.set(node.id, Math.max(-1, ...incoming.get(node.id)!.map(edge => ranks.get(edge.from)!)) + 1);
  }

  // Work in row coordinates; columns transpose the axes without rotating text or shrinking boxes.
  const cellWidth = columns ? 160 : 240;
  const cellHeight = columns ? 240 : 160;
  const padding = 24; const track = 24;
  const crossSize = padding * 2 + 4 * cellWidth + 3 * 40;
  const transformPoint = (p: FlowMapPoint) => columns ? point(p.y, p.x) : point(p.x, p.y);
  const transformRect = (r: FlowMapRect) => columns ? rect(r.y, r.x, r.height, r.width) : rect(r.x, r.y, r.width, r.height);
  const placed = new Map<string, FlowMapRect>();
  const exitY = new Map<string, number>(); const entryY = new Map<string, number>();
  const zoneGeometry: FlowMapZoneGeometry[] = [];
  let cursor = padding;
  for (const zone of zones) {
    const start = cursor;
    cursor += columns ? 264 : 64;
    const members = nodes.filter(node => node.zoneId === zone.id).sort((a, b) => ranks.get(a.id)! - ranks.get(b.id)! || compareId(a, b));
    for (let offset = 0; offset < members.length; offset += 4) {
      const row = members.slice(offset, offset + 4);
      const ids = new Set(row.map(node => node.id));
      const entering = edges.filter(edge => ids.has(edge.to));
      const leaving = edges.filter(edge => ids.has(edge.from));
      const y = cursor + padding + entering.length * track;
      entering.forEach((edge, i) => entryY.set(edge.id, cursor + padding + i * track));
      row.forEach((node, i) => placed.set(node.id, rect(padding * 2 + i * (cellWidth + 40), y, cellWidth, cellHeight)));
      leaving.forEach((edge, i) => exitY.set(edge.id, y + cellHeight + padding + i * track));
      cursor = y + cellHeight + padding * 2 + leaving.length * track;
    }
    const zoneRect = transformRect(rect(padding, start, crossSize, cursor - start));
    zoneGeometry.push(Object.freeze({ id: zone.id, label: zone.label, rect: zoneRect, labelArea: rect(zoneRect.x + 12, zoneRect.y + 12, columns ? 240 : zoneRect.width - 24, 40) }));
    cursor += 40;
  }
  if (placed.size !== nodes.length) throw new Error('Geometry requires validated topology: missing zone.');

  const nodeGeometry = nodes.map(node => {
    const nodeRect = transformRect(placed.get(node.id)!);
    return Object.freeze({ id: node.id, zoneId: node.zoneId, label: node.label, rank: ranks.get(node.id)!, rect: nodeRect, labelArea: rect(nodeRect.x + 12, nodeRect.y + 12, nodeRect.width - 24, 56) });
  });
  const laneStart = padding + crossSize + 224;
  const lanes: FlowMapEdgeLane[] = edges.map((edge, i) => Object.freeze({ edgeId: edge.id, axis: columns ? 'y' : 'x', coordinate: laneStart + i * track }));
  const edgeGeometry = edges.map((edge, i): FlowMapEdgeGeometry => {
    const source = placed.get(edge.from)!; const target = placed.get(edge.to)!;
    const sourceEdges = outgoing.get(edge.from)!; const targetEdges = incoming.get(edge.to)!;
    const sx = source.x + source.width * (sourceEdges.findIndex(e => e.id === edge.id) + 1) / (sourceEdges.length + 1);
    const tx = target.x + target.width * (targetEdges.findIndex(e => e.id === edge.id) + 1) / (targetEdges.length + 1);
    const sy = exitY.get(edge.id)!; const ty = entryY.get(edge.id)!;
    const lane = lanes[i];
    const points = Object.freeze([
      point(sx, source.y + source.height), point(sx, sy), point(lane.coordinate, sy),
      point(lane.coordinate, ty), point(tx, ty), point(tx, target.y),
    ].map(transformPoint));
    const tip = points[points.length - 1];
    const arrowPoints = Object.freeze([point(tx, target.y), point(tx - 6, target.y - 10), point(tx + 6, target.y - 10)].map(transformPoint));
    // Text stays horizontal in both templates, outside node interiors. Each label has
    // its own corridor (rows) or exterior lane (columns), so long labels can be clamped.
    const labelArea = edge.label === undefined ? undefined : columns
      ? rect(sy, lane.coordinate - 10, 192, 20)
      : rect(padding + crossSize + 12, sy - 10, 192, 20);
    return Object.freeze({
      id: edge.id, from: edge.from, to: edge.to,
      ...(edge.label === undefined ? {} : { label: edge.label, labelArea }),
      points, path: path(points), lane,
      arrow: Object.freeze({ tip, direction: columns ? 'right' : 'down', points: arrowPoints, path: `${path(arrowPoints)} Z` }),
    });
  });
  const baseBounds = transformRect(rect(0, 0, Math.max(padding * 2 + crossSize, laneStart + edges.length * track + padding), cursor + padding));
  const width = Math.max(baseBounds.width, ...edgeGeometry.map(edge => edge.labelArea ? edge.labelArea.x + edge.labelArea.width + padding : 0));
  const height = Math.max(baseBounds.height, ...edgeGeometry.map(edge => edge.labelArea ? edge.labelArea.y + edge.labelArea.height + padding : 0));
  return Object.freeze({
    topologyVersion: topology.version, layoutVersion, template,
    nodes: Object.freeze(nodeGeometry), edges: Object.freeze(edgeGeometry), zones: Object.freeze(zoneGeometry), lanes: Object.freeze(lanes),
    bounds: rect(0, 0, width, height),
  });
}
