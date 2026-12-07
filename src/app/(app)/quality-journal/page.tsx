import QualityJournal from '@/features/quality-journal/components/QualityJournal';
import { loadQualityJournalAction } from '@/features/quality-journal/journal.actions';

export const dynamic = 'force-dynamic';

export default async function QualityJournalPage({ searchParams }: { searchParams: Promise<{ step?: string | string[] }> }) {
  const query = await searchParams;
  await requireAppSession('/quality-journal', query);
  const { step } = query;
  const initial = await loadQualityJournalAction(typeof step === 'string' ? step : undefined);
  return <QualityJournal initial={initial} />;
}
import { requireAppSession } from '@/features/auth/session.server';
