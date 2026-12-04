import { expect, it } from 'vitest';
import { evaluateCapacity } from './capacity';
import { b2bFixture, b2bNow, b2bSupportedCheck } from '@/tests/fixtures/b2b-orders';

it('keeps missing, known zero, failed and stale distinct and never calls unknown zero', () => {
  const draft = b2bFixture();
  expect(evaluateCapacity(draft, b2bNow)).toMatchObject({ label: 'Wykonalność niezweryfikowana', checks: [{ kind: 'WRK', state: 'missing' }, { kind: 'OPT', state: 'missing' }, { kind: 'STK', state: 'missing' }], bounds: [] });
  draft.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '0', unit: 'piece' }] };
  draft.checks.OPT = { state: 'failed', basis: 'Źródło niedostępne.' };
  draft.checks.STK = { ...b2bSupportedCheck(), checkedAt: '2026-12-03T09:00:00.000Z', validUntil: '2026-12-03T09:59:59.000Z' };
  expect(evaluateCapacity(draft, b2bNow)).toMatchObject({ checks: [{ state: 'limited' }, { state: 'failed' }, { state: 'stale' }], bounds: [{ lineId: 'L1', maximum: '0', unit: 'piece', sources: ['WRK'] }] });
});
it('AE4 bounds only new L1 by compatible residuals, preserves confirmed 50 in evidence, never allocates', () => {
  const draft = b2bFixture(); draft.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] };
  draft.checks.OPT = { ...b2bSupportedCheck(), state: 'limited', residuals: [{ lineId: 'L1', quantity: '25', unit: 'piece' }] };
  const before = JSON.stringify(draft);
  expect(evaluateCapacity(draft, b2bNow)).toMatchObject({ label: 'Wykonalność niezweryfikowana', bounds: [{ lineId: 'L1', maximum: '20', unit: 'piece', sources: ['WRK', 'OPT'] }] });
  expect(JSON.stringify(draft)).toBe(before); expect(draft.checks.WRK.accountedCommitments).toContain('50'); expect(draft.items[0].quantity).toBe('30');
});
it('qualifies exact deadline, source, full proposed mix and expiry against the evaluation instant', () => {
  const draft = b2bFixture(); draft.checks = { WRK: b2bSupportedCheck(), OPT: b2bSupportedCheck(), STK: b2bSupportedCheck() };
  expect(evaluateCapacity(draft, b2bNow).label).toBe('Zweryfikowano ręcznie');
  expect(evaluateCapacity(draft, '2026-12-05T00:00:01.000Z').checks.every(c => c.state === 'stale')).toBe(true);
  draft.deadline.local = '2026-12-04T07:00:00'; expect(evaluateCapacity(draft, b2bNow).checks.every(c => c.state === 'unverified')).toBe(true);
  draft.deadline.local = '2026-12-04T06:00:00'; draft.items.push({ ...draft.items[0], id: 'L2' });
  expect(evaluateCapacity(draft, b2bNow).label).toBe('Wykonalność niezweryfikowana');
  draft.items.pop(); draft.checks.WRK = { ...b2bSupportedCheck(), sourceVersion: '' };
  expect(evaluateCapacity(draft, b2bNow).checks[0].state).toBe('unverified');
});
it('retains a partial valid bound without claiming support for a shared-resource mix', () => {
  const draft = b2bFixture(); draft.items.push({ ...draft.items[0], id: 'L2' });
  draft.checks.WRK = { ...b2bSupportedCheck(), state: 'limited', fullMix: false, residuals: [{ lineId: 'L1', quantity: '20', unit: 'piece' }] };
  const result = evaluateCapacity(draft, b2bNow);
  expect(result.label).toBe('Wykonalność niezweryfikowana');
  expect(result.bounds).toEqual([{ lineId: 'L1', maximum: '20', unit: 'piece', sources: ['WRK'], exceeded: true }]);
  draft.checks.WRK.residuals[0].unit = 'kg';
  const incompatible = evaluateCapacity(draft, b2bNow);
  expect(incompatible.checks[0].state).toBe('unverified'); expect(incompatible.bounds).toEqual([]);
});
