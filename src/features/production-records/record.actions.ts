'use server';

import { headers } from 'next/headers';
import { APIError } from 'payload';
import type { RecorderCommand } from './schema';
import { readProductionRecords, saveProductionRecord, type ProductionRecordReceipt } from './service';

type View = Awaited<ReturnType<typeof readProductionRecords>>['view'];
type Failure<Code extends string> = { ok: false; code: Code; message: string };
export type RecordRead = { ok: true; view: View } | Failure<'denied' | 'unavailable'>;
export type RecordWrite = { ok: true; receipt: ProductionRecordReceipt } | Failure<'denied' | 'invalid' | 'conflict' | 'unconfirmed'>;

const denied = { ok: false, code: 'denied', message: 'Brak dostępu do rejestru produkcji.' } as const;

export async function loadProductionRecordsAction(siteId: string, batchId?: string): Promise<RecordRead> {
  try {
    const { view, readPoint } = await readProductionRecords(await headers(), siteId, batchId);
    const canCreateBatchFromList = readPoint.batchIds === null;
    return { ok: true, view: { ...view, canWrite: view.canWrite && (batchId !== undefined || canCreateBatchFromList) } };
  } catch (error) {
    if (error instanceof APIError && error.status === 403) return denied;
    return { ok: false, code: 'unavailable', message: 'Nie udało się odczytać rejestru.' };
  }
}

export async function saveProductionRecordAction(siteId: string, command: RecorderCommand): Promise<RecordWrite> {
  try {
    return { ok: true, receipt: await saveProductionRecord(await headers(), siteId, command) };
  } catch (error) {
    if (error instanceof APIError) {
      if (error.status === 403) return denied;
      if (error.status === 400) return { ok: false, code: 'invalid', message: 'Polecenie odrzucono. Sprawdź pola i czas zdarzenia.' };
      if (error.status === 409) return { ok: false, code: 'conflict', message: 'Polecenie koliduje z historią. Odśwież dane przed nowym zapisem.' };
    }
    return { ok: false, code: 'unconfirmed', message: 'Nie potwierdzono zapisu.' };
  }
}
