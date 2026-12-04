import { APIError } from 'payload';
import { z } from 'zod';
import { requiredAcknowledgments } from './commands';
import { IntakeIdentityConflict, QualificationConflict } from './service';
import type { CapacityResult } from './capacity';
import type { FieldIssue } from './validation';

export class OrderSourceFailure extends APIError {
  constructor() { super('Nie udało się odczytać źródła.', 502); }
}
export type OrderFailure =
  | { ok: false; category: 'validation'; message: string; issues: FieldIssue[] }
  | { ok: false; category: 'denied' | 'not-found' | 'source'; message: string }
  | { ok: false; category: 'unconfirmed'; message: string; orderKey?: string; requestKey?: string }
  | { ok: false; category: 'conflict'; kind: 'state'; message: string; appended: false }
  | { ok: false; category: 'conflict'; kind: 'intake-identity'; message: string; appended: false; existingOrderHref: string }
  | { ok: false; category: 'conflict'; kind: 'qualification'; message: string; appended: false; capacity: CapacityResult; requiredAcknowledgments: string[] };

/** Never reflect provider, database, schema input or arbitrary exception messages. */
export function orderFailure(error: unknown): OrderFailure {
  if (error instanceof QualificationConflict) return { ok: false, category: 'conflict', kind: 'qualification', message: 'Potwierdź aktualny zakres ograniczeń i braków nową świadomą decyzją.', appended: false, capacity: error.capacity, requiredAcknowledgments: requiredAcknowledgments(error.capacity) };
  if (error instanceof IntakeIdentityConflict) return { ok: false, category: 'conflict', kind: 'intake-identity', message: 'Ten identyfikator przyjęcia ma już zapisane zamówienie.', appended: false, existingOrderHref: `/b2b-orders/${encodeURIComponent(error.existingOrderKey)}` };
  if (error instanceof OrderSourceFailure) return { ok: false, category: 'source', message: 'Nie udało się odczytać źródła.' };
  if (error instanceof z.ZodError) return { ok: false, category: 'validation', message: 'Sprawdź wskazane pola.', issues: error.issues.map(issue => ({ path: issue.path.filter((part): part is string | number => typeof part === 'string' || typeof part === 'number').filter((part, i) => i !== 0 || part !== 'input'), code: issue.code, message: 'Sprawdź wartość pola i dozwolony zakres.' })) };
  if (error instanceof APIError) {
    if (error.status === 401 || error.status === 403) return { ok: false, category: 'denied', message: 'Brak dostępu do zamówień B2B.' };
    if (error.status === 404) return { ok: false, category: 'not-found', message: 'Nie znaleziono zamówienia lub wskazanej historii.' };
    if (error.status === 409) return { ok: false, category: 'conflict', kind: 'state', message: 'Stan zamówienia uległ zmianie lub jest zajęty. Odczytaj historię przed kolejną decyzją.', appended: false };
    if (error.status === 400) return { ok: false, category: 'validation', message: 'Nie można wykonać operacji. Sprawdź pola i zapisaną weryfikację.', issues: [] };
  }
  return { ok: false, category: 'unconfirmed', message: 'Nie potwierdzono odczytu lub zapisu zamówienia. Sprawdź historię lub ponów dokładnie tę samą operację.' };
}
