import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { proxy } from '../proxy';

afterEach(() => vi.unstubAllEnvs());

function request(path: string, method = 'GET') {
  return proxy(new NextRequest(`http://localhost${path}`, { method }));
}

it('allows core workflows and hides unfinished modules by default', () => {
  vi.stubEnv('ENABLE_UNFINISHED_FEATURES', undefined);
  for (const path of ['/', '/hydration', '/login', '/recipes', '/production-records/site-a/batch-a', '/admin/collections/recipes/1', '/api/publications?limit=0', '/favicon.svg']) {
    expect(request(path), path).toBeUndefined();
  }
  for (const path of ['/flow-map', '/profile', '/production-plans/plan-a', '/quality-journal', '/fermentation-observations/batch-a/photos/1', '/admin/collections/plan-revisions/1', '/api/plan-revisions/1', '/recipes-extra']) {
    expect(request(path)?.status, path).toBe(404);
  }
  expect(request('/production-plans', 'POST')?.status).toBe(404);
});

it('enables unfinished routes only with the explicit full-scope value', () => {
  vi.stubEnv('ENABLE_UNFINISHED_FEATURES', 'TRUE');
  expect(request('/flow-map')?.status).toBe(404);
  vi.stubEnv('ENABLE_UNFINISHED_FEATURES', 'true');
  expect(request('/flow-map')).toBeUndefined();
  expect(request('/production-plans/plan-a')).toBeUndefined();
});
