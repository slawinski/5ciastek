import { expect, it } from 'vitest';
import { loginHref, returnDestination } from './navigation';

it('round-trips a saved comparison with repeated query values', () => {
  const href = loginHref('/investment-scenarios/comparisons/comparison-1', {
    revision: '2', view: ['koszt dzienny', 'wydajność'], empty: '', omitted: undefined,
  });
  const url = new URL(href, 'https://app.example.invalid');
  expect(url.pathname).toBe('/login');
  expect(returnDestination(url.searchParams.get('returnTo'))).toBe(
    '/investment-scenarios/comparisons/comparison-1?revision=2&view=koszt+dzienny&view=wydajno%C5%9B%C4%87&empty=',
  );
});

it('falls back home for missing, ambiguous or malformed destinations', () => {
  for (const value of [undefined, '', ['/recipes', '/profile'], 'recipes', '/recipes?view=%']) {
    expect(returnDestination(value)).toBe('/');
  }
  expect(loginHref()).toBe('/login');
});

it('allows product routes but not external, admin, API, or unknown destinations', () => {
  for (const value of ['/hydration', '/recipes', '/profile', '/production-plans/plan-1?revision=2']) {
    expect(returnDestination(value)).toBe(value);
  }
  for (const value of ['https://other.example.invalid/recipes', '/login', '/admin', '/api/users/me', '/recipes/unknown']) {
    expect(returnDestination(value)).toBe('/');
  }
  expect(loginHref('/admin')).toBe('/login');
});
