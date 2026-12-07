// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), headers: vi.fn(), save: vi.fn(), correct: vi.fn(), list: vi.fn(), read: vi.fn() }));
vi.mock('next/headers', () => ({ headers: mocks.headers }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth }) }));
vi.mock('./recommendation.service', async original => ({ ...await original<typeof import('./recommendation.service')>(),
  saveDemandBaseline: mocks.save, correctDemandRecommendation: mocks.correct, listDemandRecommendations: mocks.list, readDemandRecommendation: mocks.read,
}));

import { APIError } from 'payload';
import { MAX_HOURLY_BYTES } from './schema';
import { correctDemandRecommendationAction, listDemandRecommendationsAction, readDemandRecommendationAction, saveDemandBaselineAction } from './recommendation.actions';

const key = '8a70e4d1-ac7e-45c5-8060-15ce9584a147';
const selection = { sku: 'CH', locationId: 'A', zone: 'UTC', targetDate: '2099-12-28', startDate: '2099-12-07', endDate: '2099-12-21', comparableDates: [] };
const correction = { recommendationKey: key, requestKey: key, originalId: 1, expectedHeadId: 1, quantity: 34, reason: ' lokalne wydarzenie ' };
function form(command = JSON.stringify({ requestKey: key, selection }), size = 1) {
  const result = new FormData();
  result.set('command', command);
  result.set('source', new File([new Uint8Array(size)], 'source.json'));
  return result;
}
const owner = { id: 17, role: 'administrator' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.headers.mockResolvedValue(new Headers({ cookie: 'payload-token=synthetic' }));
  mocks.auth.mockResolvedValue({ user: owner });
});

it('reauthenticates each action and fails closed on missing, revoked or non-admin sessions', async () => {
  mocks.list.mockResolvedValue({ docs: [] });
  expect(await listDemandRecommendationsAction()).toMatchObject({ ok: true });
  for (const user of [null, { role: 'editor' }, { role: 'baker' }]) {
    mocks.auth.mockResolvedValue({ user });
    for (const attempt of [saveDemandBaselineAction(form()), correctDemandRecommendationAction(correction), listDemandRecommendationsAction(), readDemandRecommendationAction(key)]) {
      expect(await attempt).toMatchObject({ ok: false, category: 'denied' });
    }
  }
  mocks.auth.mockRejectedValue(new Error('private session exception'));
  expect(await listDemandRecommendationsAction()).toMatchObject({ ok: false, category: 'auth' });
  expect(mocks.auth).toHaveBeenCalledTimes(14);
  expect(mocks.auth).toHaveBeenCalledWith({ headers: expect.any(Headers) });
  expect(mocks.list).toHaveBeenCalledTimes(1);
  for (const op of [mocks.save, mocks.correct, mocks.read]) expect(op).not.toHaveBeenCalled();
});

it('validates multipart and refuses spoofed results, blank reasons and oversized fields before work', async () => {
  for (const spoof of [{ quantity: 999 }, { actor: 8 }, { cutoffMs: 1 }]) {
    expect(await saveDemandBaselineAction(form(JSON.stringify({ requestKey: key, selection: { ...selection, ...spoof } })))).toMatchObject({ category: 'validation' });
  }
  const duplicate = form(); duplicate.append('command', '{}');
  for (const bad of [duplicate, form(' '.repeat(64 * 1024 + 1)), form(undefined, MAX_HOURLY_BYTES + 1)]) {
    expect(await saveDemandBaselineAction(bad)).toMatchObject({ category: 'validation' });
  }
  expect(await correctDemandRecommendationAction({ ...correction, reason: '  ' })).toMatchObject({ category: 'validation' });
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.correct).not.toHaveBeenCalled();
});

it('passes the cookie actor and bounded raw file to the server, returning only a committed receipt or safe retry guidance', async () => {
  mocks.save.mockResolvedValue({ id: 4 });
  expect(await saveDemandBaselineAction(form(undefined, MAX_HOURLY_BYTES))).toEqual({ ok: true, result: { id: 4 } });
  expect(mocks.save).toHaveBeenCalledWith(expect.anything(), owner, { requestKey: key, selection }, expect.any(Uint8Array));
  expect(mocks.save.mock.calls[0][3].byteLength).toBe(MAX_HOURLY_BYTES);
  mocks.correct.mockRejectedValue(new APIError('injected private data', 503));
  const failed = await correctDemandRecommendationAction(correction);
  expect(failed).toMatchObject({ ok: false, category: 'unconfirmed', message: expect.stringMatching(/tym samym kluczem/) });
  expect(JSON.stringify(failed)).not.toContain('private data');
});
