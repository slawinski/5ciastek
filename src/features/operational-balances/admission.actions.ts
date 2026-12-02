'use server';
import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import { ZodError } from 'zod';
import config from '@/payload.config';
import { requireSalesAdministrator } from './access';
import { admitSales, listSalesAdmissions, readSalesAdmission } from './admission.service';
import type { AdmissionCommand } from './admission.schema';

async function session() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  return { payload, user: requireSalesAdministrator(user) };
}
function failure(error: Error) {
  const status = error instanceof APIError ? error.status : error instanceof ZodError ? 400 : 503;
  const category = status === 403 ? 'denied' as const : status === 409 ? 'conflict' as const : status === 400 ? 'validation' as const : status === 404 ? 'not-found' as const : 'persistence' as const;
  const messages = { denied: 'Brak dostępu do przyjęć sprzedaży. Wymagane konto administratora.', conflict: 'Konflikt przyjęcia lub klucza. Sprawdź historię; ponawiaj tylko niezmienioną operację.', validation: 'Nie przyjęto pliku. Sprawdź strukturę CSV, strefę, mapowania i zakres sum.', 'not-found': 'Nie znaleziono rozliczenia przyjęcia.', persistence: 'Nie potwierdzono operacji. Ostatnie rozliczenie pozostaje bez zmian. Sprawdź historię lub ponów tę samą operację.' };
  return { ok: false as const, category, message: messages[category] };
}
export async function admitSalesAction(command: AdmissionCommand) {
  try { const { payload, user } = await session(); return { ok: true as const, receipt: await admitSales(payload, user, command) }; }
  catch (error) { return failure(error instanceof Error ? error : new Error()); }
}
export async function readSalesAdmissionAction(id: number) {
  try { const { payload, user } = await session(); return { ok: true as const, receipt: await readSalesAdmission(payload, user, id) }; }
  catch (error) { return failure(error instanceof Error ? error : new Error()); }
}
export async function listSalesAdmissionsAction(page: number) {
  try { const { payload, user } = await session(); return { ok: true as const, history: await listSalesAdmissions(payload, user, page) }; }
  catch (error) { return failure(error instanceof Error ? error : new Error()); }
}
