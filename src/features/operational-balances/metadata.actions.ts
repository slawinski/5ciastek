'use server';
import { headers } from 'next/headers';
import { APIError, getPayload } from 'payload';
import config from '@/payload.config';
import { readSalesPublications } from './access';

export async function loadSalesMetadataAction() {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    return { ok: true as const, publications: await readSalesPublications(payload, user) };
  } catch (error) {
    return { ok: false as const, category: error instanceof APIError && error.status === 403 ? 'denied' as const : 'source' as const,
      message: error instanceof APIError && error.status === 403 ? 'Podgląd sprzedaży wymaga konta administratora. Zaloguj się w katalogu receptur.' : 'Nie pobrano publikacji. Odśwież stronę i spróbuj ponownie; żadne dane CSV nie zostały wysłane.' };
  }
}
