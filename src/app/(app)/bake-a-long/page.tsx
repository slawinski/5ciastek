import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import { BakeAlongWizard } from '@/features/bake-a-long';

export default async function Page({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/bake-a-long', await searchParams);
  return <BakeAlongWizard />;
}
