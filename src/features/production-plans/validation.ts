import { ZodError } from 'zod';

export interface PlanFailure { ok: false; category: 'validation' | 'denied' | 'conflict' | 'persistence'; message: string; fields: { path: string; message: string }[] }
export function planFailure(error: Error): PlanFailure {
  if (error instanceof ZodError) return { ok: false, category: 'validation', message: 'Popraw wskazane pola.', fields: error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.code === 'custom' ? issue.message : 'Podaj poprawną wartość, datę i jednostkę.' })) };
  const status = 'status' in error && typeof error.status === 'number' ? error.status : 500;
  const category = status === 403 || status === 404 || status === 401 ? 'denied' : status === 409 ? 'conflict' : 'persistence';
  return { ok: false, category, fields: [], message: category === 'denied' ? 'Brak dostępu do planu lub źródła. Sprawdź konto i uprawnienia.' : category === 'conflict' ? 'Konflikt wersji lub klucza ponowienia. Otwórz aktualny stan; zachowaj własne zmiany.' : 'Nie potwierdzono odczytu lub zapisu. Zachowaj dane i ponów tę samą operację.' };
}
