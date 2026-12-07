'use server';

import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import { ZodError } from 'zod';
import config from '@/payload.config';
import { authorizeOwner } from './access';
import { reviewPinnedRun } from './analysis';
import { analysisSchema, evidenceSchema, recordIdSchema, reviewEvidenceSchema, runPinSchema, storeDraftSchema } from './schema';
import { analyzeDecision, captureEvidence, listDrafts, listEvidence, reopenAnalysisDraft, reviewEvidence, storeDraft } from './service';

async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  return { payload, user: authorizeOwner(user) };
}

async function command<T>(execute: (payload: Awaited<ReturnType<typeof session>>['payload'], user: ReturnType<typeof authorizeOwner>) => Promise<T>) {
  try {
    const { payload, user } = await session();
    return { ok: true as const, data: await execute(payload, user) };
  } catch (error) {
    const status = error instanceof APIError ? error.status : 500;
    const category = error instanceof ZodError ? 'validation' : status === 403 ? 'denied'
      : status === 404 ? 'unavailable' : status === 409 ? 'conflict' : 'error';
    return { ok: false, category } as const;
  }
}

export async function checkIntelligenceAccessAction() {
  return command(async () => null);
}

export async function loadIntelligenceAction(pin: unknown) {
  return command(async (payload, user) => {
    const parsedPin = runPinSchema.optional().parse(pin);
    const [evidence, drafts, run] = await Promise.all([
      listEvidence(payload, user), listDrafts(payload, user), reviewPinnedRun(payload, user, parsedPin),
    ]);
    return { evidence, drafts: drafts.map(({ id, createdAt }) => ({ id, createdAt })), run };
  });
}

export async function captureIntelligenceAction(input: unknown) {
  return command((payload, user) => captureEvidence(payload, user, evidenceSchema.parse(input)));
}

export async function reviewIntelligenceAction(input: unknown) {
  return command((payload, user) => reviewEvidence(payload, user, reviewEvidenceSchema.parse(input)));
}

export async function analyzeIntelligenceAction(input: unknown) {
  return command((payload, user) => analyzeDecision(payload, user, analysisSchema.parse(input)));
}

export async function saveIntelligenceDraftAction(input: unknown) {
  return command(async (payload, user) => {
    const { id, createdAt } = await storeDraft(payload, user, storeDraftSchema.parse(input));
    return { id, createdAt };
  });
}

export async function reopenIntelligenceDraftAction(id: unknown) {
  return command(async (payload, user) => {
    const draft = await reopenAnalysisDraft(payload, user, recordIdSchema.parse(id));
    const evidence = await listEvidence(payload, user);
    const withdrawn = new Set(evidence.filter(row => row.status === 'withdrawn').map(row => row.id));
    return { draft: { ...draft, citations: draft.citations.map(citation => withdrawn.has(citation.id)
      ? { id: citation.id, status: 'unavailable' as const } : citation) }, evidence };
  });
}
