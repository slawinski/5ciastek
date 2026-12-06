import type { FlowMapRect } from './geometry';

export interface FlowMapViewport { x: number; y: number; zoom: number }
export interface FlowMapViewportSize { width: number; height: number }
export const MIN_MAP_ZOOM = 0.1;
export const MAX_MAP_ZOOM = 2;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Keep at least a 48px strip reachable; viewport transforms never change layout. */
export function boundViewport(view: FlowMapViewport, bounds: FlowMapRect, size: FlowMapViewportSize): FlowMapViewport {
  const zoom = clamp(view.zoom, MIN_MAP_ZOOM, MAX_MAP_ZOOM);
  const axis = (position: number, length: number, available: number, origin: number) => {
    const visible = Math.min(48, available / 2, length * zoom / 2);
    return clamp(position, visible - (origin + length) * zoom, available - visible - origin * zoom);
  };
  return { zoom, x: axis(view.x, bounds.width, size.width, bounds.x), y: axis(view.y, bounds.height, size.height, bounds.y) };
}
export function fitViewport(bounds: FlowMapRect, size: FlowMapViewportSize): FlowMapViewport {
  const zoom = clamp(Math.min(Math.max(1, size.width - 32) / Math.max(1, bounds.width), Math.max(1, size.height - 32) / Math.max(1, bounds.height)), MIN_MAP_ZOOM, 1);
  return boundViewport({ zoom, x: (size.width - bounds.width * zoom) / 2 - bounds.x * zoom, y: (size.height - bounds.height * zoom) / 2 - bounds.y * zoom }, bounds, size);
}
export function panViewport(view: FlowMapViewport, dx: number, dy: number, bounds: FlowMapRect, size: FlowMapViewportSize): FlowMapViewport {
  return boundViewport({ ...view, x: view.x + dx, y: view.y + dy }, bounds, size);
}
export function zoomViewport(view: FlowMapViewport, factor: number, bounds: FlowMapRect, size: FlowMapViewportSize): FlowMapViewport {
  const zoom = clamp(view.zoom * factor, MIN_MAP_ZOOM, MAX_MAP_ZOOM);
  const scale = zoom / view.zoom;
  return boundViewport({ zoom, x: size.width / 2 - (size.width / 2 - view.x) * scale, y: size.height / 2 - (size.height / 2 - view.y) * scale }, bounds, size);
}
