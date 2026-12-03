import { z } from 'zod';
import { toInstant } from './time';
export const idSchema = z.string().min(1).max(128).refine(value => value.trim().length > 0);
export const engagementSchema = z.enum(['owner', 'employment', 'contract', 'other', 'unknown']);
export const skillStateSchema = z.enum(['confirmed', 'absent', 'unknown']);
export const paymentSchema = z.enum(['paid', 'unpaid', 'unknown']);
export const pointSchema = z.object({ local: z.string().max(19), offset: z.string().max(6) }).strict();
const intervalSchema = z.object({ id: idSchema, start: pointSchema, end: pointSchema }).strict();
export const workerSchema = z.object({ id: idSchema, label: idSchema, role: idSchema, engagement: engagementSchema,
  skills: z.array(z.object({ id: idSchema, name: idSchema, state: skillStateSchema }).strict()).max(50),
  availability: z.object({ known: z.boolean(), intervals: z.array(intervalSchema).max(20) }).strict(),
}).strict();
export const shiftSchema = z.object({ id: idSchema, workerId: idSchema, start: pointSchema, end: pointSchema,
  breaks: z.array(intervalSchema.extend({ kind: idSchema, payment: paymentSchema }).strict()).max(20), positionLabel: z.string().max(256),
}).strict();
export const scheduleShapeSchema = z.object({ name: idSchema, zone: z.string().min(1).max(100).default('Europe/Warsaw'), workers: z.array(workerSchema).min(1).max(100), shifts: z.array(shiftSchema).max(500) }).strict();
export const scheduleInputSchema = scheduleShapeSchema.superRefine((body, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  if (new TextEncoder().encode(JSON.stringify(body)).length > 1024 * 1024) issue([], 'Grafik przekracza 1 MiB.');
  try { new Intl.DateTimeFormat('pl', { timeZone: body.zone }); } catch { issue(['zone'], 'Niepoprawna strefa IANA.'); }
  const unique = (values: { id: string }[], path: (string | number)[]) => { const seen = new Set<string>(); values.forEach((value, index) => { if (seen.has(value.id)) issue([...path, index, 'id'], 'Powtórzony identyfikator.'); seen.add(value.id); }); };
  const validateInterval = (value: { start: z.infer<typeof pointSchema>; end: z.infer<typeof pointSchema> }, path: (string | number)[]) => {
    let start: number | null = null, end: number | null = null;
    try { start = Date.parse(toInstant(value.start, body.zone)); } catch { issue([...path, 'start'], 'Niepoprawny początek: sprawdź datę, strefę i jawny offset.'); }
    try { end = Date.parse(toInstant(value.end, body.zone)); } catch { issue([...path, 'end'], 'Niepoprawny koniec: sprawdź datę, strefę i jawny offset.'); }
    if (start !== null && end !== null && end <= start) issue([...path, 'end'], 'Koniec musi być późniejszy od początku.');
    return { start, end };
  };
  unique(body.workers, ['workers']); unique(body.shifts, ['shifts']);
  body.workers.forEach((worker, index) => {
    unique(worker.skills, ['workers', index, 'skills']); unique(worker.availability.intervals, ['workers', index, 'availability', 'intervals']);
    if (!worker.availability.known && worker.availability.intervals.length) issue(['workers', index, 'availability'], 'Nieznana dostępność nie może zawierać ukrytych przedziałów.');
    worker.availability.intervals.forEach((interval, i) => validateInterval(interval, ['workers', index, 'availability', 'intervals', i]));
  });
  const workerIds = new Set(body.workers.map(worker => worker.id)), breakIds = new Set<string>();
  body.shifts.forEach((shift, index) => {
    if (!workerIds.has(shift.workerId)) issue(['shifts', index, 'workerId'], 'Wskaż istniejącą osobę.');
    const shiftTime = validateInterval(shift, ['shifts', index]);
    shift.breaks.forEach((pause, i) => {
      if (breakIds.has(pause.id)) issue(['shifts', index, 'breaks', i, 'id'], 'Powtórzony identyfikator przerwy.'); breakIds.add(pause.id);
      const time = validateInterval(pause, ['shifts', index, 'breaks', i]);
      if (time.start !== null && time.end !== null && shiftTime.start !== null && shiftTime.end !== null && (time.start < shiftTime.start || time.end > shiftTime.end)) issue(['shifts', index, 'breaks', i], 'Przerwa musi mieścić się wewnątrz zmiany.');
    });
  });
});
export type ScheduleInput = z.infer<typeof scheduleInputSchema>;
export type WorkerInput = z.infer<typeof workerSchema>;
export type ShiftInput = z.infer<typeof shiftSchema>;
export type TimePoint = z.infer<typeof pointSchema>;
const expected = z.number().int().min(0).safe();
export const saveScheduleSchema = z.object({ scheduleKey: idSchema, requestKey: idSchema, expectedVersion: expected, expectedReceiptId: z.number().int().positive().safe().nullable(), input: scheduleInputSchema }).strict();
export const publicationCommandSchema = z.object({ scheduleKey: idSchema, requestKey: idSchema, expectedVersion: expected, expectedReceiptId: z.number().int().positive().safe().nullable(), revisionId: z.number().int().positive().safe(), kind: z.enum(['publish', 'cancel']), reason: z.string().max(1000).default('') }).strict().superRefine((command, ctx) => { if (command.kind === 'cancel' && !command.reason.trim()) ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Podaj powód anulowania.' }); });
export type SaveScheduleCommand = z.infer<typeof saveScheduleSchema>;
export type PublicationCommand = z.infer<typeof publicationCommandSchema>;
