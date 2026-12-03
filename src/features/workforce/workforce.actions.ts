'use server';
import { headers } from 'next/headers';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { manager } from './access';
import { saveWorkforce, publishWorkforce, readWorkforce, listWorkforce } from './service';
import { workforceFailure } from './validation';
import type { SaveScheduleCommand, PublicationCommand } from './schema';
async function session() { const payload = await getPayload({ config }); const { user } = await payload.auth({ headers: await headers() }); return { payload, user: manager(user) }; }
export async function loadWorkforceAction(key: string | null, revisionId: number | null = null, page = 1) {
  try { const { payload, user } = await session(); return { ok: true as const, recent: await listWorkforce(payload, user, page), plan: key === null ? null : await readWorkforce(payload, user, key, revisionId, page) }; } catch (error) { return workforceFailure(error instanceof Error ? error : new Error()); }
}
export async function saveWorkforceAction(command: SaveScheduleCommand) {
  try { const { payload, user } = await session(); const result = await saveWorkforce(payload, user, command); return { ok: true as const, result, plan: await readWorkforce(payload, user, command.scheduleKey) }; } catch (error) { return workforceFailure(error instanceof Error ? error : new Error()); }
}
export async function publishWorkforceAction(command: PublicationCommand) {
  try { const { payload, user } = await session(); const result = await publishWorkforce(payload, user, command); return { ok: true as const, result, plan: await readWorkforce(payload, user, command.scheduleKey) }; } catch (error) { return workforceFailure(error instanceof Error ? error : new Error()); }
}
