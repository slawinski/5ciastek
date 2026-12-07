import { headers } from 'next/headers';
import { getPayload } from 'payload';
import config from '@/payload.config';

export async function checkDemandAccess() {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    return user?.role === 'administrator' ? { ok: true as const }
      : { ok: false as const, category: 'denied' as const, message: 'Historia wymaga konta administratora. Zaloguj się w katalogu receptur.' };
  } catch {
    return { ok: false as const, category: 'auth' as const, message: 'Nie udało się sprawdzić uprawnień. Spróbuj ponownie.' };
  }
}
