import { beforeEach, expect, it, vi } from 'vitest';
import { authorizeDemandProcessingAction } from './processing.actions';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), headers: vi.fn() }));
vi.mock('next/headers', () => ({ headers: mocks.headers }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: async () => ({ auth: mocks.auth }) }));

beforeEach(() => vi.resetAllMocks());

it('returns only a verdict and checks fresh request credentials on every call', async () => {
  const signedIn = new Headers({ Cookie: 'payload-token=synthetic' });
  const signedOut = new Headers();
  mocks.headers.mockResolvedValueOnce(signedIn).mockResolvedValueOnce(signedOut);
  mocks.auth.mockResolvedValueOnce({ user: { role: 'administrator' } }).mockResolvedValueOnce({ user: null });
  expect(await authorizeDemandProcessingAction()).toEqual({ ok: true });
  expect(await authorizeDemandProcessingAction()).toMatchObject({ ok: false, category: 'denied' });
  expect(mocks.auth.mock.calls).toEqual([[{ headers: signedIn }], [{ headers: signedOut }]]);
});

it.each(['editor', 'baker'])('denies the %s role', async role => {
  mocks.headers.mockResolvedValue(new Headers());
  mocks.auth.mockResolvedValue({ user: { role } });
  expect(await authorizeDemandProcessingAction()).toMatchObject({ ok: false, category: 'denied' });
});

it('fails closed without leaking authorization-service errors', async () => {
  mocks.headers.mockResolvedValue(new Headers());
  mocks.auth.mockRejectedValue(new Error('private service details'));
  const result = await authorizeDemandProcessingAction();
  expect(result).toMatchObject({ ok: false, category: 'auth' });
  expect(JSON.stringify(result)).not.toContain('private service details');
});
