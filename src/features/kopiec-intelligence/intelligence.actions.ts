'use server';

import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import { ZodError } from 'zod';
import config from '@/payload.config';
import { authorizeOwner, intelligenceDenied } from './access';
import { reviewPinnedRun } from './analysis';
import { analysisSchema, captureEvidenceSchema, recordIdSchema, reviewEvidenceSchema, runPinSchema, storeDraftSchema } from './schema';
import { analyzeDecision, captureEvidence, listDrafts, listEvidence, reopenAnalysisDraft, reviewEvidence, storeDraft } from './service';

async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers(), canSetHeaders: false });
  const owner = authorizeOwner(user);
  if (owner.collection !== 'users' || !('_sid' in owner) || typeof owner._sid !== 'string' || !owner._sid) throw intelligenceDenied();
  // The client gets a comparison value, not the session identifier or credentials.
  const binding = createHmac('sha256', payload.secret)
    .update(JSON.stringify(['kopiec-intelligence', owner.id, owner._sid])).digest('hex');
  return { payload, user: owner, binding };
}

type Session = Awaited<ReturnType<typeof session>>;
async function withSession<T>(execute: (current: Session) => Promise<T>) {
  try {
    return { ok: true as const, data: await execute(await session()) };
  } catch (error) {
    const status = error instanceof APIError ? error.status : 500;
    const category = error instanceof ZodError ? 'validation' : status === 403 ? 'denied'
      : status === 404 ? 'unavailable' : status === 409 ? 'conflict' : 'error';
    return { ok: false, category } as const;
  }
}

function command<T>(binding: unknown, execute: (payload: Session['payload'], user: Session['user']) => Promise<T>) {
  return withSession(async current => {
    if (binding !== current.binding) throw intelligenceDenied();
    return execute(current.payload, current.user);
  });
}

export async function checkIntelligenceAccessAction() {
  return withSession(async ({ binding }) => binding);
}

export async function loadIntelligenceAction(binding: unknown, pin: unknown) {
  return command(binding, async (payload, user) => {
    const parsedPin = runPinSchema.optional().parse(pin);
    const [evidence, drafts, run] = await Promise.all([
      listEvidence(payload, user), listDrafts(payload, user), reviewPinnedRun(payload, user, parsedPin),
    ]);
    return { evidence, drafts: drafts.map(({ id, createdAt }) => ({ id, createdAt })), run };
  });
}

export async function captureIntelligenceAction(binding: unknown, input: unknown) {
  return command(binding, (payload, user) => captureEvidence(payload, user, captureEvidenceSchema.parse(input)));
}

export async function reviewIntelligenceAction(binding: unknown, input: unknown) {
  return command(binding, (payload, user) => reviewEvidence(payload, user, reviewEvidenceSchema.parse(input)));
}

export async function analyzeIntelligenceAction(binding: unknown, input: unknown) {
  return command(binding, (payload, user) => analyzeDecision(payload, user, analysisSchema.parse(input)));
}

export async function saveIntelligenceDraftAction(binding: unknown, input: unknown) {
  return command(binding, async (payload, user) => {
    const { id, createdAt } = await storeDraft(payload, user, storeDraftSchema.parse(input));
    return { id, createdAt };
  });
}

export async function reopenIntelligenceDraftAction(binding: unknown, id: unknown) {
  return command(binding, async (payload, user) => {
    const draft = await reopenAnalysisDraft(payload, user, recordIdSchema.parse(id));
    const evidence = await listEvidence(payload, user);
    const withdrawn = new Set(evidence.filter(row => row.status === 'withdrawn').map(row => row.id));
    return { draft: { ...draft, citations: draft.citations.map(citation => withdrawn.has(citation.id)
      ? { id: citation.id, status: 'unavailable' as const } : citation) }, evidence };
  });
}
