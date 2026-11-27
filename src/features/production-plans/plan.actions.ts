'use server';
import { headers } from 'next/headers';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { authorizePlanner } from './access';
import { approvePlan, listPlans, readPlan, savePlan } from './service';
import { approvePlanSchema, planKeySchema, savePlanSchema, type ApprovePlanCommand, type SavePlanCommand } from './schema';
import { snapshotSchema } from '../recipes/schema';
import { planFailure } from './validation';

async function session(approval = false) {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  authorizePlanner({ user }, approval); return { payload, user };
}
export async function loadPlanWorkspaceAction(planKey: string | null) {
  try {
    const { payload, user } = await session();
    if (planKey !== null) planKeySchema.parse(planKey);
    const plans = await listPlans(payload, user);
    const plan = planKey === null ? null : await readPlan(payload, user, planKey);
    const publications = await payload.find({ collection: 'publications', user, overrideAccess: false, depth: 0, pagination: false, limit: 0, sort: '-createdAt' });
    return { ok: true as const, canApprove: user?.role === 'administrator', plans, plan,
      publications: publications.docs.map(doc => ({ id: doc.id, versionKey: doc.versionKey, snapshot: snapshotSchema.parse(doc.snapshot) })) };
  } catch (error) { return planFailure(error instanceof Error ? error : new Error()); }
}
export async function savePlanAction(raw: SavePlanCommand) {
  try {
    const { payload, user } = await session();
    // Validate here as well as in the service: untrusted fields never claim an actor.
    const checked = savePlanSchema.parse(raw);
    const command = { ...checked, items: checked.items.map(item => ({ ...item, deadline: { local: item.deadline.local, zone: item.deadline.zone, offset: item.deadline.offset } })) };
    const revision = await savePlan(payload, user, command);
    return { ok: true as const, revision, plan: await readPlan(payload, user, command.planKey) };
  } catch (error) { return planFailure(error instanceof Error ? error : new Error()); }
}
export async function approvePlanAction(raw: ApprovePlanCommand) {
  try {
    const { payload, user } = await session(true); const command = approvePlanSchema.parse(raw);
    const approval = await approvePlan(payload, user, command);
    return { ok: true as const, approval, plan: await readPlan(payload, user, command.planKey) };
  } catch (error) { return planFailure(error instanceof Error ? error : new Error()); }
}
