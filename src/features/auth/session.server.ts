import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPayload } from 'payload';
import { cache } from 'react';
import config from '@/payload.config';
import { loginHref, type AppSearchParams } from './navigation';

export const readAppSession = cache(async () => {
  const requestHeaders = await headers();
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: requestHeaders, canSetHeaders: false });
  return user?.collection === 'users' ? user : null;
});

export async function requireAppSession(pathname: string, searchParams?: AppSearchParams): Promise<void> {
  const user = await readAppSession();
  if (!user) redirect(loginHref(pathname, searchParams));
}
