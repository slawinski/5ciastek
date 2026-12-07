import { redirect } from 'next/navigation';
import { PageLayout } from '@/components/PageLayout';
import LoginForm from '@/features/auth/LoginForm';
import { returnDestination, type AppSearchParams } from '@/features/auth/navigation';
import { readAppSession } from '@/features/auth/session.server';

export default async function LoginPage({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  const destination = returnDestination((await searchParams).returnTo);
  if (await readAppSession()) redirect(destination);
  return <PageLayout title="Zaloguj się"><LoginForm destination={destination} /></PageLayout>;
}
