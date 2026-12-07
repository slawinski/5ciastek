import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import { ProfileDashboard } from '@/features/profile';

export default async function Page({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/profile', await searchParams);
  return <ProfileDashboard />;
}
