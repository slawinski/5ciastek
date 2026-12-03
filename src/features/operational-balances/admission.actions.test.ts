import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ auth: vi.fn(), admit: vi.fn(), read: vi.fn(), list: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/payload.config', () => ({ default: {} }));
vi.mock('payload', async original => ({ ...await original<typeof import('payload')>(), getPayload: async () => ({ auth: mocks.auth }) }));
vi.mock('./admission.service', () => ({ admitSales: mocks.admit, readSalesAdmission: mocks.read, listSalesAdmissions: mocks.list }));
import { admitSalesAction, readSalesAdmissionAction, listSalesAdmissionsAction } from './admission.actions';
const command = { requestKey: 'key', text: 'csv', zone: 'Europe/Warsaw', mappings: [] };
beforeEach(() => vi.resetAllMocks());
it('denies non-administrators before admission or saved reads', async () => {
  for (const user of [null, { role: 'editor' }, { role: 'baker' }]) {
    mocks.auth.mockResolvedValue({ user });
    for (const result of [await admitSalesAction(command), await readSalesAdmissionAction(1), await listSalesAdmissionsAction(1)]) expect(result).toMatchObject({ ok: false, category: 'denied' });
  }
  expect(mocks.admit).not.toHaveBeenCalled(); expect(mocks.read).not.toHaveBeenCalled(); expect(mocks.list).not.toHaveBeenCalled();
});
it('threads the session actor, waits for service confirmation and sanitizes failures', async () => {
  const actor = { id: 1, role: 'administrator' }; mocks.auth.mockResolvedValue({ user: actor });
  let resolve: (value: object) => void = () => {};
  mocks.admit.mockImplementation(() => new Promise(done => { resolve = done; }));
  let confirmed = false; const pending = admitSalesAction(command).then(value => { confirmed = true; return value; });
  await vi.waitFor(() => expect(mocks.admit).toHaveBeenCalled()); expect(confirmed).toBe(false);
  resolve({ id: 7 }); expect(await pending).toMatchObject({ ok: true, receipt: { id: 7 } });
  expect(mocks.admit.mock.calls[0][1]).toBe(actor);
  mocks.admit.mockRejectedValue(new Error('database password sensitive CSV'));
  const result = await admitSalesAction(command); expect(result).toMatchObject({ ok: false, category: 'persistence' }); expect(JSON.stringify(result)).not.toContain('password');
});
