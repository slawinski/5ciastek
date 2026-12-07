import { type AppSearchParams } from '@/features/auth/navigation';
import { requireAppSession } from '@/features/auth/session.server';
import Catalog from '@/features/recipes/components/Catalog';

export default async function Page({ searchParams }: { searchParams: Promise<AppSearchParams> }) {
  await requireAppSession('/recipes', await searchParams);
  return <Catalog />;
}
