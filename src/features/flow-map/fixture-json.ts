import type { FlowMapFixture, ValidatedFlowMapFixture } from './schema';
import { FLOW_MAP_LIMITS } from './schema';
import { parseFlowMapJson } from './validation';
import type { FlowMapValidationResult } from './validation';

/** Restore wire quantities, not normalized grams. All other fixture fields stay intact. */
export function serializeFlowMapFixture(fixture: ValidatedFlowMapFixture, layoutTemplate: NonNullable<FlowMapFixture['layoutTemplate']>): string {
  const text = JSON.stringify({ ...fixture, layoutTemplate }, (_key, value: unknown) => {
    if (value !== null && typeof value === 'object' && 'raw' in value && 'value' in value && 'unit' in value
      && Object.keys(value).length === 3) return value.raw;
    return value;
  });
  if (new TextEncoder().encode(text).byteLength > FLOW_MAP_LIMITS.bytes) throw Error('Eksport przekracza 1 MiB.');
  return text;
}

/** Browser-local only. Validate every byte/history before the caller may send LOAD. */
export async function readFlowMapFile(file: Pick<File, 'size' | 'arrayBuffer'>): Promise<FlowMapValidationResult> {
  if (file.size > FLOW_MAP_LIMITS.bytes) return { success: false, errors: [{ path: '$', message: 'Plik przekracza 1 MiB.' }] };
  let bytes: Uint8Array;
  try { bytes = new Uint8Array(await file.arrayBuffer()); }
  catch { return { success: false, errors: [{ path: '$', message: 'Nie udało się odczytać lokalnego pliku.' }] }; }
  return parseFlowMapJson(bytes);
}
