import { expect, it, vi } from 'vitest';
import type { Payload } from 'payload';
import { readOrder, listOrders, loadOrderMetadata } from './read';
import { orderFailure } from './failures';

it('denies protected reads before any source or transaction work', async () => {
  const find = vi.fn(), beginTransaction = vi.fn();
  const payload = { find, db: { beginTransaction } } as unknown as Payload;
  for (const actor of [null, { id: 2, role: 'editor' }, { id: 3, role: 'baker' }] as const) {
    await expect(readOrder(payload, actor as never, { orderKey: 'K' })).rejects.toMatchObject({ status: 403 });
    await expect(listOrders(payload, actor as never)).rejects.toMatchObject({ status: 403 });
    await expect(loadOrderMetadata(payload, actor as never)).rejects.toMatchObject({ status: 403 });
  }
  expect(find).not.toHaveBeenCalled(); expect(beginTransaction).not.toHaveBeenCalled();
});

it('returns minimal selectable metadata, explicit empty/failure and bounded reachable pages beyond 100', async () => {
  const actor = { id: 1, role: 'administrator' } as const;
  const publications = Array.from({ length: 101 }, (_, i) => ({ id: i + 1, versionKey: `P:${i + 1}`, snapshot: { name: `Publikacja ${i + 1}`, privateBody: 'do not expose', code: 'not needed' } }));
  const find = vi.fn(async (options: { page: number; limit: number }) => ({ docs: publications.slice((options.page - 1) * options.limit, options.page * options.limit), page: options.page, totalDocs: publications.length, totalPages: Math.ceil(publications.length / options.limit), hasNextPage: options.page === 1, hasPrevPage: options.page === 2 }));
  const payload = { find } as unknown as Payload;
  const first = await loadOrderMetadata(payload, actor as never), second = await loadOrderMetadata(payload, actor as never, 2);
  expect(first.options).toHaveLength(100); expect(first.hasNextPage).toBe(true);
  expect(second.options).toEqual([{ id: 101, versionKey: 'P:101', name: 'Publikacja 101' }]);
  expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ overrideAccess: false, user: actor, limit: 100, page: 2 }));
  expect(JSON.stringify(first)).not.toContain('privateBody');
  publications.length = 0;
  expect(await loadOrderMetadata(payload, actor as never)).toMatchObject({ options: [], emptyMessage: 'Brak dostępnych publikacji' });
  find.mockRejectedValueOnce(new Error('private database/source'));
  const failed = await loadOrderMetadata(payload, actor as never).catch(orderFailure);
  expect(failed).toEqual({ ok: false, category: 'source', message: 'Nie udało się odczytać źródła.' });
});
