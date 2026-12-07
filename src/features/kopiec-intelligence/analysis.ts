import { APIError, type Payload, type PayloadRequest } from 'payload';
import type { z } from 'zod';
import type { investmentReportSchema } from '../economics-investment/investment';
import { parseRunBody, readRevision } from '../investment-scenarios/service';
import { MAX_CITATIONS, type EvidenceContent, type RunPin } from './schema';

export type AvailableCitation = { id: number; status: 'available'; content: EvidenceContent };
export type Citation = AvailableCitation | { id: number; status: 'unavailable' };
type PaybackProjection = Pick<z.infer<typeof investmentReportSchema>, 'period' | 'basis' | 'payback' | 'outlay' | 'recurringCash' | 'repeatability'>;
export type RunReview =
  | { status: 'not-pinned' }
  | { status: 'unavailable' }
  | { status: 'unsupported'; pin: RunPin }
  | ({ status: 'available'; pin: RunPin } & PaybackProjection);

const stopWords = new Set(['czy', 'co', 'do', 'ile', 'jak', 'jaka', 'jaki', 'jakie', 'na', 'od', 'po', 'sie', 'to', 'za', 'ze']);
function tokens(text: string) {
  return new Set((text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ł', 'l')
    .match(/[\p{L}\p{N}]+/gu) ?? []).filter(token => token.length > 1 && !stopWords.has(token)));
}

/** Lexical relevance only, not a judgment about the claim. Rank before applying the display limit. */
export function rankCitations(question: string, candidates: AvailableCitation[]): AvailableCitation[] {
  const query = tokens(question);
  return candidates.map(citation => {
    const terms = tokens(`${citation.content.title} ${citation.content.claim}`);
    let score = 0;
    for (const token of query) if (terms.has(token)) score++;
    return { citation, score };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.citation.id - b.citation.id)
    .slice(0, MAX_CITATIONS).map(({ citation }) => citation);
}

export async function reviewPinnedRun(payload: Payload, actor: PayloadRequest['user'], pin?: RunPin): Promise<RunReview> {
  if (!pin) return { status: 'not-pinned' };
  try {
    const revision = await readRevision(payload, actor, pin.scenarioKey, pin.revisionId);
    const run = await payload.findByID({ collection: 'scenario-runs', id: pin.runId, user: actor, overrideAccess: false, depth: 0 });
    const { output } = parseRunBody(run, revision);
    if (output.engineVersion !== 'investment-scenario/2' || !output.investment) return { status: 'unsupported', pin };
    const { period, basis, payback, outlay, recurringCash, repeatability } = output.investment;
    return { status: 'available', pin, period, basis, payback, outlay, recurringCash, repeatability };
  } catch (error) {
    if (error instanceof APIError && [403, 404, 409].includes(error.status)) return { status: 'unavailable' };
    throw error;
  }
}
