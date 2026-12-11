import { expect, it } from 'vitest';
import { calculatePortionPlan, portionPlanSchema } from './portion-plan';
import { freezeRecipe } from './publication';
import { scaleRecipe, scaleRecipeForPortions } from './scaling';

const snapshot = freezeRecipe({
  name: 'Brioche', yield: 5, standalone: true, description: 'Test', process: [{ instruction: 'Mieszanie' }],
  ingredients: [
    { ingredient: { id: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna' }, mass: '2500' },
    { ingredient: { id: 2, name: 'Woda', kind: 'water' }, mass: '1500' },
  ],
  formats: [
    { id: 'roll', name: 'Bułka', doughGrams: '60', dividerCapacity: 30 },
    { id: 'tin', name: 'Tostowy', doughGrams: '3200' },
    { id: 'loaf', name: 'Bochenek', doughGrams: '800' },
    { id: 'large-roll', name: 'Duża bułka', doughGrams: '120', dividerCapacity: 30 },
  ],
});

const choose = (formatId: string, pieces: number, division: 'manual-remainder' | 'extra-cycle' = 'manual-remainder') => ({ formatId, pieces, division });

it.each([
  ['manual-remainder', '6500.000', 1, 25, 0, '0.000', ['4062.500', '2437.500']],
  ['extra-cycle', '6800.000', 2, 0, 5, '300.000', ['4250.000', '2550.000']],
] as const)('plans AE1 using %s and scales the shared ingredient mix', (division, totalGrams, cycles, manualPieces, excessPieces, excessGrams, masses) => {
  const plan = calculatePortionPlan(snapshot, [choose('roll', 55, division), choose('tin', 1)]);
  expect(plan).toEqual({ plannedPieces: 56, totalGrams, rows: [
    { formatId: 'roll', name: 'Bułka', doughGrams: '60', pieces: 55, division, dividerCapacity: 30, cycles, manualPieces, excessPieces, excessGrams },
    { formatId: 'tin', name: 'Tostowy', doughGrams: '3200', pieces: 1, division: 'manual-remainder', cycles: 0, manualPieces: 1, excessPieces: 0, excessGrams: '0.000' },
  ] });
  expect(portionPlanSchema.parse(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
  expect(portionPlanSchema.safeParse({ ...plan, totalGrams: '1.000' }).success).toBe(false);
  const scaled = scaleRecipeForPortions({ ...snapshot, totalGrams: '1.000' }, plan);
  expect(scaled).toMatchObject({ target: 56, totalGrams, flourGrams: masses[0], hydration: '60' });
  expect(scaled.ingredients.map(row => row.grams)).toEqual(masses);
  expect(scaled.ingredients.map(row => row.percent)).toEqual(scaleRecipe(snapshot, 56).ingredients.map(row => row.percent));
});

it('plans both AE2 examples without excess on a full cycle', () => {
  expect(calculatePortionPlan(snapshot, [choose('loaf', 10)]).totalGrams).toBe('8000.000');
  const plan = calculatePortionPlan(snapshot, [choose('large-roll', 30, 'extra-cycle')]);
  expect(plan.totalGrams).toBe('3600.000');
  expect(plan.rows[0]).toMatchObject({ cycles: 1, manualPieces: 0, excessPieces: 0 });
});

it('adds fractional gram masses exactly before presentation', () => {
  const plan = calculatePortionPlan({ ...snapshot, formats: [{ id: 'roll', name: 'Bułka', doughGrams: '60.001', dividerCapacity: 30 }] }, [choose('roll', 29, 'extra-cycle')]);
  expect(plan.totalGrams).toBe('1800.030');
  expect(plan.rows[0].excessGrams).toBe('60.001');
});

it('rejects invalid choices, formats, unsupported extra cycles and piece count overflow', () => {
  const maximum = Number.MAX_SAFE_INTEGER;
  for (const choices of [[], [choose('missing', 1)], [choose('roll', 1), choose('roll', 2)], [choose('roll', 1.5)],
    [choose('roll', 0)], [choose('roll', maximum + 1)], [choose('roll', maximum, 'extra-cycle')],
    [choose('roll', maximum), choose('loaf', 1)], [choose('loaf', 1, 'extra-cycle')],
    [{ ...choose('roll', 1), doughGrams: '1' }], Array.from({ length: 101 }, (_, index) => choose(`${index}`, 1))]) {
    expect(() => calculatePortionPlan(snapshot, choices)).toThrow();
  }
  expect(() => calculatePortionPlan({ ...snapshot, formats: [{ id: 'roll', name: 'Bułka', doughGrams: '1.0001' }] }, [choose('roll', 1)])).toThrow();
  const legacy = { ...snapshot, formats: undefined };
  expect(() => calculatePortionPlan(legacy, [choose('roll', 1)])).toThrow();
  expect(scaleRecipe(legacy, 10).totalGrams).toBe('8000.000');
});
