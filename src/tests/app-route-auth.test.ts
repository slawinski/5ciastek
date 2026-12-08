import { globSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const app = fileURLToPath(new URL('../app/(app)/', import.meta.url));
const publicPages = ['page.tsx', 'hydration/page.tsx', 'flow-map/page.tsx', 'login/page.tsx'];
const guardedPages = [
  'b2b-orders/page.tsx',
  'b2b-orders/[orderKey]/page.tsx',
  'bake-a-long/page.tsx',
  'bake-history/page.tsx',
  'demand-history/page.tsx',
  'fermentation-observations/page.tsx',
  'fermentation-observations/[batchKey]/page.tsx',
  'investment-scenarios/page.tsx',
  'investment-scenarios/[scenarioKey]/page.tsx',
  'investment-scenarios/comparisons/[comparisonKey]/page.tsx',
  'kopiec-intelligence/page.tsx',
  'operational-balances/page.tsx',
  'operational-balances/[batchId]/page.tsx',
  'owner-dashboard/page.tsx',
  'production-plans/page.tsx',
  'production-plans/[planKey]/page.tsx',
  'production-records/page.tsx',
  'production-records/[siteId]/[batchId]/page.tsx',
  'profile/page.tsx',
  'quality-journal/page.tsx',
  'recipes/page.tsx',
  'workforce/page.tsx',
  'workforce/[scheduleKey]/page.tsx',
];

const hasGuard = (entry: string) => /\bawait requireAppSession\(/.test(readFileSync(join(app, entry), 'utf8'));

it('classifies every product page as public or session-guarded', () => {
  const entries = globSync('**/page.{js,jsx,ts,tsx}', { cwd: app }).map(entry => entry.split(sep).join('/'));
  expect(entries.sort()).toEqual([...publicPages, ...guardedPages].sort());
});

it('keeps the documented public pages outside the session guard', () => {
  expect(publicPages.filter(hasGuard)).toEqual([]);
});

it('awaits the shared session guard in every protected page', () => {
  expect(guardedPages.filter(entry => !hasGuard(entry))).toEqual([]);
});
