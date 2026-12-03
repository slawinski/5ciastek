import { APIError } from 'payload';
import { ZodError } from 'zod';
export function workforceFailure(error: Error) {
  const status = error instanceof ZodError ? 400 : error instanceof APIError ? error.status : 503;
  const category = status === 400 ? 'validation' as const : status === 403 ? 'denied' as const : status === 409 ? 'conflict' as const : status === 404 ? 'not-found' as const : 'persistence' as const;
  const messages = { validation: 'Sprawdź wskazane pola grafiku.', denied: 'Grafiki są dostępne wyłącznie dla administratora.', conflict: 'Grafik lub publikacja uległy zmianie. Otwórz aktualny stan lub ponów niezmienioną operację.', 'not-found': 'Nie znaleziono grafiku lub wskazanej wersji.', persistence: 'Nie potwierdzono operacji. Zachowaj formularz, sprawdź historię lub ponów tę samą czynność.' };
  return { ok: false as const, category, message: messages[category], fields: error instanceof ZodError ? error.issues.slice(0, 100).map(issue => ({ path: issue.path.join('.').replace(/^input\./, ''), message: issue.code === 'custom' ? issue.message : 'Niepoprawna wartość pola.' })) : [] };
}
