import { z } from 'zod';

export const deadlineSchema = z.strictObject({
  local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/, 'Podaj datę i godzinę.'),
  offset: z.string().regex(/^[+-](?:0\d|1[0-4]):[0-5]\d$/, 'Wybierz jawny offset, np. +01:00.'),
  zone: z.string().min(1).max(100),
}).superRefine((value, ctx) => {
  try {
    const instant = `${value.local}${value.offset}`;
    if (!z.string().datetime({ offset: true }).safeParse(instant).success) throw new Error();
    const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: value.zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(instant));
    if (parts.replace(' ', 'T') !== value.local) throw new Error();
  } catch { ctx.addIssue({ code: 'custom', path: ['local'], message: 'Termin, strefa i offset nie wskazują istniejącej chwili. Sprawdź zmianę czasu.' }); }
}).transform(value => ({ ...value, instant: new Date(`${value.local}${value.offset}`).toISOString() }));
