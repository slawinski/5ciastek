import type { AppSearchParams } from '../auth/navigation';
import { batchStartPayloadSchema, type RecorderCommand } from './schema';

export type BatchStart = Extract<RecorderCommand, { kind: 'start_guided_batch' }>['payload'];

function fitsInUrl(portions: string) {
  // Leave room for the rest of the URL and the login redirect's nested encoding.
  return new URLSearchParams({ returnTo: new URLSearchParams({ portions }).toString() }).toString().length <= 6_000;
}

export function batchStartSearch({ publicationId, plannedPieces, portions }: BatchStart): Record<string, string> {
  return { publicationId, plannedPieces: String(plannedPieces), ...(portions && { portions: JSON.stringify(portions) }) };
}

export function batchStartHref(start: BatchStart): string | undefined {
  const search = batchStartSearch(start);
  if (search.portions !== undefined && !fitsInUrl(search.portions)) return undefined;
  return `/production-records?${new URLSearchParams(search)}`;
}

export function readBatchStartSearch({ publicationId, plannedPieces, portions }: AppSearchParams): BatchStart | undefined {
  if (typeof publicationId !== 'string' || typeof plannedPieces !== 'string' ||
    !/^[1-9]\d{0,15}$/.test(publicationId) || !Number.isSafeInteger(Number(publicationId)) ||
    !/^[1-9]\d{0,15}$/.test(plannedPieces) || !Number.isSafeInteger(Number(plannedPieces))) return undefined;

  let choices;
  if (portions !== undefined) {
    if (typeof portions !== 'string' || portions.length > 6_000 || !fitsInUrl(portions)) return undefined;
    try { choices = JSON.parse(portions); } catch { return undefined; }
  }
  const result = batchStartPayloadSchema.safeParse({ publicationId, plannedPieces: Number(plannedPieces),
    ...(portions === undefined ? {} : { portions: choices }) });
  return result.success ? result.data : undefined;
}
