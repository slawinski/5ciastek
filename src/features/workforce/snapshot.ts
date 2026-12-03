import { z } from 'zod';
import { scheduleInputSchema, scheduleShapeSchema, type ScheduleInput } from './schema';
import { toInstant } from './time';
import { union, subtract, intersect, overlapping, seconds, type Interval } from './intervals';
const optionalSum = (values: (number | null)[]) => values.some(value => value === null) ? null : values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
export function freezeSchedule(raw: ScheduleInput) {
  const input = scheduleInputSchema.parse(raw);
  const shifts = input.shifts.map(shift => ({ id: shift.id, workerId: shift.workerId, startAt: toInstant(shift.start, input.zone), endAt: toInstant(shift.end, input.zone), positionLabel: shift.positionLabel,
    breaks: shift.breaks.map(pause => ({ id: pause.id, kind: pause.kind, payment: pause.payment, startAt: toInstant(pause.start, input.zone), endAt: toInstant(pause.end, input.zone) })) }));
  const range = (interval: { startAt: string; endAt: string }): Interval => [Date.parse(interval.startAt), Date.parse(interval.endAt)];
  const overlaps: { workerId: string; startAt: string; endAt: string }[] = [];
  const people = input.workers.map(worker => {
    const assigned = shifts.filter(shift => shift.workerId === worker.id), gross = union(assigned.map(range));
    const pauses = assigned.flatMap(shift => shift.breaks), paid = pauses.filter(pause => pause.payment === 'paid').map(range), unpaid = pauses.filter(pause => pause.payment === 'unpaid').map(range);
    const net = subtract(gross, pauses.map(range));
    const grossSeconds = seconds(gross), netSeconds = seconds(net);
    const paidSeconds = pauses.some(pause => pause.payment === 'unknown') || intersect(paid, unpaid).length ? null : seconds(subtract(gross, unpaid));
    const availability = worker.availability.intervals.map(value => range({ startAt: toInstant(value.start, input.zone), endAt: toInstant(value.end, input.zone) }));
    const verifiedSeconds = worker.availability.known ? seconds(intersect(net, availability)) : null;
    overlaps.push(...overlapping(assigned.map(range)).map(([start, end]) => ({ workerId: worker.id, startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString() })));
    return { workerId: worker.id, grossSeconds, netSeconds, paidSeconds, verifiedSeconds, outsideAvailabilitySeconds: verifiedSeconds === null ? null : netSeconds - verifiedSeconds };
  });
  return { schemaVersion: 1 as const, input, shifts, people, overlaps, totals: { grossSeconds: people.reduce((sum, person) => sum + person.grossSeconds, 0), netSeconds: people.reduce((sum, person) => sum + person.netSeconds, 0), paidSeconds: optionalSum(people.map(person => person.paidSeconds)), verifiedSeconds: optionalSum(people.map(person => person.verifiedSeconds)) } };
}
const duration = z.number().int().min(0).safe(), instant = z.iso.datetime();
export const snapshotSchema = z.object({ schemaVersion: z.literal(1), input: scheduleShapeSchema,
  shifts: z.array(z.object({ id: z.string(), workerId: z.string(), startAt: instant, endAt: instant, positionLabel: z.string(), breaks: z.array(z.object({ id: z.string(), kind: z.string(), payment: z.enum(['paid', 'unpaid', 'unknown']), startAt: instant, endAt: instant })) })),
  people: z.array(z.object({ workerId: z.string(), grossSeconds: duration, netSeconds: duration, paidSeconds: duration.nullable(), verifiedSeconds: duration.nullable(), outsideAvailabilitySeconds: duration.nullable() })),
  overlaps: z.array(z.object({ workerId: z.string(), startAt: instant, endAt: instant })),
  totals: z.object({ grossSeconds: duration, netSeconds: duration, paidSeconds: duration.nullable(), verifiedSeconds: duration.nullable() }),
}).strict();
export type ScheduleSnapshot = z.infer<typeof snapshotSchema>;
