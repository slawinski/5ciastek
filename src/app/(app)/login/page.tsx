import { redirect } from 'next/navigation';
import { PageLayout } from '@/components/PageLayout';
import LoginForm from '@/features/auth/LoginForm';
import { returnDestination, type AppSearchParams } from '@/features/auth/navigation';
import { readAppSession } from '@/features/auth/session.server';
import { isFocusedReleasePath, unfinishedFeaturesEnabled } from '@/features/release/scope';

export default async function LoginPage({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  const requested = returnDestination((await searchParams).returnTo);
  const destination = unfinishedFeaturesEnabled() || isFocusedReleasePath(requested.split('?', 1)[0]) ? requested : '/';
  if (await readAppSession()) redirect(destination);
  return <PageLayout title="Zaloguj się"><LoginForm destination={destination} /></PageLayout>;
}
