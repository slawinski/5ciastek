'use server';
import { headers } from 'next/headers';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { z } from 'zod';
import { authorizeOrder } from './access';
import { saveOrder, verifyOrder, confirmOrder } from './service';
import { saveOrderSchema, verifyOrderSchema, confirmOrderSchema } from './commands';
import type { SaveOrderCommand, VerifyOrderCommand, ConfirmOrderCommand } from './commands';
import { listOrders, readOrder, loadOrderMetadata, orderSelectionSchema } from './read';
import type { OrderSelection } from './read';
import { orderFailure, type OrderFailure } from './failures';

async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  return { payload, user: authorizeOrder(user) };
}
const pageSchema = z.number().int().positive().safe();
// The durable service requires this explicit identity even for incomplete drafts.
// Validate it here so its transaction wrapper cannot turn a field issue into 503.
const intakeIdentitySchema = z.object({ namespace: z.string().min(1), customerReference: z.string().min(1), orderReference: z.string().min(1) });
const saveActionSchema = saveOrderSchema.superRefine((command, ctx) => {
  const identity = intakeIdentitySchema.safeParse(command.input.source);
  if (!identity.success) for (const issue of identity.error.issues) ctx.addIssue({ code: 'custom', path: ['input', 'source', ...issue.path], message: 'Uzupełnij identyfikator przyjęcia.' });
});
export async function loadOrderAction(selection: OrderSelection | null, recentPage = 1) {
  try {
    const { payload, user } = await session();
    const selected = selection === null ? null : orderSelectionSchema.parse(selection);
    pageSchema.parse(recentPage);
    return { ok: true as const, recent: await listOrders(payload, user, recentPage), order: selected === null ? null : await readOrder(payload, user, selected) };
  } catch (error) { return orderFailure(error); }
}
export async function loadOrderMetadataAction(page = 1) {
  try { const { payload, user } = await session(); pageSchema.parse(page); return { ok: true as const, metadata: await loadOrderMetadata(payload, user, page) }; }
  catch (error) { return orderFailure(error); }
}

/** Projection failure after commit is ambiguous, not a failed/known-no-append command. */
function unconfirmed(orderKey: string, requestKey: string): OrderFailure {
  return { ok: false, category: 'unconfirmed', message: 'Nie potwierdzono odpowiedzi zapisu. Sprawdź historię lub ponów dokładnie tę samą operację.', orderKey, requestKey };
}
export async function saveOrderAction(raw: SaveOrderCommand) {
  try {
    const { payload, user } = await session();
    const command = saveActionSchema.parse(raw);
    const result = await saveOrder(payload, user, command);
    try { return { ok: true as const, result, order: await readOrder(payload, user, { orderKey: command.orderKey }) }; }
    catch { return unconfirmed(command.orderKey, command.requestKey); }
  } catch (error) { return orderFailure(error); }
}
export async function verifyOrderAction(raw: VerifyOrderCommand) {
  try {
    const { payload, user } = await session();
    const command = verifyOrderSchema.parse(raw);
    const result = await verifyOrder(payload, user, command);
    try { return { ok: true as const, result, order: await readOrder(payload, user, { orderKey: command.orderKey }) }; }
    catch { return unconfirmed(command.orderKey, command.requestKey); }
  } catch (error) { return orderFailure(error); }
}
export async function confirmOrderAction(raw: ConfirmOrderCommand) {
  try {
    const { payload, user } = await session();
    const command = confirmOrderSchema.parse(raw);
    const result = await confirmOrder(payload, user, command);
    try { return { ok: true as const, result, order: await readOrder(payload, user, { orderKey: command.orderKey }) }; }
    catch { return unconfirmed(command.orderKey, command.requestKey); }
  } catch (error) { return orderFailure(error); }
}
