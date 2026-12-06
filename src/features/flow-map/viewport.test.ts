import { expect, it } from 'vitest';
import { boundViewport, fitViewport, panViewport, zoomViewport } from './viewport';

const bounds = { x: 0, y: 0, width: 1600, height: 1000 };
const size = { width: 800, height: 500 };
it('fits and bounds zoom and pan without changing layout', () => {
  const before = JSON.stringify(bounds);
  const fit = fitViewport(bounds, size);
  expect(fit.zoom).toBeLessThan(0.5);
  expect(fit.x).toBeGreaterThan(0);
  expect(zoomViewport(fit, 1000, bounds, size).zoom).toBe(2);
  expect(zoomViewport(fit, 0.00001, bounds, size).zoom).toBe(0.1);
  const far = panViewport({ zoom: 1, x: 0, y: 0 }, 1e9, -1e9, bounds, size);
  expect(far.x).toBeLessThan(size.width);
  expect(far.y).toBeGreaterThan(-bounds.height);
  expect(boundViewport(far, bounds, size)).toEqual(far);
  expect(JSON.stringify(bounds)).toBe(before);
});
it('keeps zoom centered and zero-sized initial measurements finite', () => {
  const result = zoomViewport({ zoom: 1, x: 0, y: 0 }, 2, bounds, size);
  expect(result).toEqual({ zoom: 2, x: -400, y: -250 });
  expect(Object.values(fitViewport(bounds, { width: 0, height: 0 })).every(Number.isFinite)).toBe(true);
});
