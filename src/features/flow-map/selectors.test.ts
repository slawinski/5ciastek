import { expect, it } from 'vitest';
import { createFlowMapFixture } from './fixtures';
import { projectFlowMap } from './projection';
import { selectFlowMap, summarizeStatus } from './selectors';

it('scopes every view/aggregate without changing the domain or topology', () => {
  const f = createFlowMapFixture('A', 0);
  const p = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
  const before = JSON.stringify(p);
  const view = selectFlowMap(p, { batchId: f.batches[0].id });
  expect(view.scope.label).toContain(f.batches[0].label);
  expect(view.batches).toHaveLength(1);
  expect(view.nodes).toHaveLength(f.topology.nodes.length);
  expect(view.nodes.find(n => n.id === 'sim:map:shop')?.quantities).toEqual([{ value: '20', unit: 'piece' }]);
  expect(view.transfers.every(t => t.batchId === f.batches[0].id)).toBe(true);
  expect(selectFlowMap(p, { productId: 'sim:map:absent' }).empty).toBe(true);
  expect(selectFlowMap(p, { shiftId: f.shifts[0].id }).batches).toHaveLength(2);
  expect(JSON.stringify(p)).toBe(before);
});
it('keeps all underlying rows while summarizing with documented precedence', () => {
  expect(summarizeStatus(['complete', 'unknown', 'waiting', 'active', 'blocked'])).toBe('blocked');
  expect(summarizeStatus(['complete', 'idle'])).toBe('complete');
  expect(summarizeStatus(['complete', 'complete'])).toBe('complete');
  expect(summarizeStatus([])).toBe('idle');
});
