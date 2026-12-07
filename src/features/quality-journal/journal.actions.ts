'use server';

import { headers } from 'next/headers';
import { APIError } from 'payload';
import { readQualityJournal, saveQualityJournal, type QualityJournalCommand, type QualityJournalReceipt,
  type QualityJournalWorkspace } from './service';

const messages = {
  denied: 'Brak dostępu do dziennika urządzenia.',
  unavailable: 'Dziennik urządzenia jest niedostępny.',
  invalid: 'Sprawdź dane formularza i wybrany krok demonstracji.',
  stale: 'Dziennik ma nowszy zapis. Odczytaj aktualne dane przed ponownym zapisem.',
  conflict: 'Zapis koliduje z historią dziennika.',
  unconfirmed: 'Nie potwierdzono zapisu.',
};
type Failure<C extends keyof typeof messages> = { ok: false; code: C; message: string };
function failure<C extends keyof typeof messages>(code: C): Failure<C> {
  return { ok: false, code, message: messages[code] };
}

export async function loadQualityJournalAction(stepId?: string): Promise<
  { ok: true; workspace: QualityJournalWorkspace } | Failure<'denied' | 'invalid' | 'unavailable'>
> {
  try {
    return { ok: true, workspace: await readQualityJournal(await headers(), stepId) };
  } catch (error) {
    if (error instanceof APIError && error.status === 403) return failure('denied');
    if (error instanceof APIError && error.status === 400) return failure('invalid');
    return failure('unavailable');
  }
}

export async function saveQualityJournalAction(command: QualityJournalCommand): Promise<
  { ok: true; receipt: QualityJournalReceipt } | Failure<'denied' | 'invalid' | 'stale' | 'conflict' | 'unconfirmed'>
> {
  try {
    return { ok: true, receipt: await saveQualityJournal(await headers(), command) };
  } catch (error) {
    if (error instanceof APIError) {
      if (error.status === 403) return failure('denied');
      if (error.status === 400) return failure('invalid');
      if (error.status === 412) return failure('stale');
      if (error.status === 409) return failure('conflict');
    }
    return failure('unconfirmed');
  }
}
