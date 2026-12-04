import { z } from 'zod';
import { deadlineSchema } from '../production-plans/deadline';
import { instantSchema, rawDraftSchema, unitSchema, type RawDraft } from './schema';
import { compare, conversion, multiply, parseQuantity, quantityString, type Rational } from './validation';

export const capacityKindSchema = z.enum(['WRK', 'OPT', 'STK']);
export type CapacityKind = z.infer<typeof capacityKindSchema>;
export const capacityResultSchema = z.strictObject({
  evaluatedAt: instantSchema,
  label: z.enum(['Zweryfikowano ręcznie', 'Wykonalność niezweryfikowana']),
  checks: z.array(z.strictObject({ kind: capacityKindSchema, state: z.enum(['supported', 'limited', 'missing', 'unverified', 'failed', 'stale']), lineIds: z.array(z.string()), fullMix: z.boolean(), reasons: z.array(z.string()) })),
  bounds: z.array(z.strictObject({ lineId: z.string(), maximum: z.string().regex(/^\d+(?:\.\d+)?$/), unit: unitSchema, sources: z.array(capacityKindSchema), exceeded: z.boolean() })),
});
export type CapacityResult = z.infer<typeof capacityResultSchema>;

/** A bound is only within its human-stated scope. No allocation or reservation occurs. */
export function evaluateCapacity(raw: RawDraft, evaluatedAt: string): CapacityResult {
  const draft = rawDraftSchema.parse(raw), now = Date.parse(instantSchema.parse(evaluatedAt));
  const deadline = deadlineSchema.safeParse(draft.deadline);
  const limits = new Map<string, { quantity: Rational; unit: z.infer<typeof unitSchema>; sources: CapacityKind[]; exceeded: boolean }>();
  const checks: CapacityResult['checks'] = (['WRK', 'OPT', 'STK'] as const).map(kind => {
    const check = draft.checks[kind];
    if (check.state === 'missing' || check.state === 'unverified' || check.state === 'failed') return { kind, state: check.state, lineIds: [], fullMix: false, reasons: [check.basis || 'Brak zweryfikowanego źródła.'] };
    const reasons: string[] = [];
    const checkedAt = instantSchema.safeParse(check.checkedAt), validUntil = instantSchema.safeParse(check.validUntil);
    if (!check.basis || !check.sourceReference || !check.sourceVersion || !check.accountedCommitments) reasons.push('Brak źródła, wersji lub podstawy uwzględnienia zobowiązań.');
    if (!checkedAt.success || !validUntil.success || (checkedAt.success && Date.parse(checkedAt.data) > now) || (checkedAt.success && validUntil.success && Date.parse(checkedAt.data) > Date.parse(validUntil.data))) reasons.push('Niepoprawny czas sprawdzenia lub okres aktualności.');
    if (!deadline.success || !instantSchema.safeParse(check.deadline).success || (deadline.success && Date.parse(check.deadline) !== Date.parse(deadline.data.instant))) reasons.push('Źródło nie obejmuje wskazanego terminu.');
    if (!check.lineIds.length || new Set(check.lineIds).size !== check.lineIds.length || check.lineIds.some(id => draft.items.filter(item => item.id === id).length !== 1)) reasons.push('Niejednoznaczny zakres pozycji źródła.');
    const residuals: { lineId: string; quantity: Rational; unit: z.infer<typeof unitSchema>; exceeded: boolean }[] = [];
    check.residuals.forEach(residual => {
      const item = draft.items.find(i => i.id === residual.lineId), rows = draft.agreement.rows.filter(row => row.id === item?.contractRowId);
      const row = rows.length === 1 ? rows[0] : null;
      const quantity = parseQuantity(residual.quantity, residual.unit, true);
      if (!check.lineIds.includes(residual.lineId) || check.residuals.filter(r => r.lineId === residual.lineId).length !== 1 || !quantity || !row || !row.unit || residual.unit !== row.unit) { reasons.push('Pozostała zdolność wymaga dokładnej ilości i jednostki umowy w jednoznacznym zakresie.'); return; }
      const requested = item && parseQuantity(item.quantity, item.unit), factor = item && conversion(item.unit, row.unit, row.gramsPerPiece);
      residuals.push({ lineId: residual.lineId, quantity, unit: row.unit, exceeded: !!(requested && factor && compare(multiply(requested, factor), quantity) > 0n) });
    });
    const fullMix = check.fullMix && draft.items.length > 0 && draft.items.every(item => check.lineIds.includes(item.id));
    if (reasons.length) return { kind, state: 'unverified', lineIds: check.lineIds, fullMix: false, reasons };
    if (validUntil.success && Date.parse(validUntil.data) < now) return { kind, state: 'stale', lineIds: check.lineIds, fullMix: false, reasons: ['Upłynął okres aktualności źródła.'] };
    residuals.forEach(residual => {
      const existing = limits.get(residual.lineId);
      limits.set(residual.lineId, { quantity: !existing || compare(residual.quantity, existing.quantity) < 0n ? residual.quantity : existing.quantity, unit: residual.unit, sources: [...existing?.sources ?? [], kind], exceeded: residual.exceeded || !!existing?.exceeded });
    });
    const state = check.state === 'limited' || residuals.some(r => r.exceeded) ? 'limited' : 'supported';
    if (!fullMix) reasons.push('Źródło nie potwierdza pełnego proponowanego zestawu; tylko wskazany zakres.');
    return { kind, state, lineIds: check.lineIds, fullMix, reasons };
  });
  return {
    evaluatedAt,
    label: checks.every(check => check.state === 'supported' && check.fullMix) ? 'Zweryfikowano ręcznie' : 'Wykonalność niezweryfikowana',
    checks,
    bounds: [...limits].map(([lineId, limit]) => ({ lineId, maximum: quantityString(limit.quantity, limit.unit)!, unit: limit.unit, sources: limit.sources, exceeded: limit.exceeded })),
  };
}
