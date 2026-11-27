import type { Snapshot } from '@/features/recipes/schema';

export const planPublication: Snapshot = {
  name: 'Chleb', yield: 10, description: 'Publikacja syntetyczna', process: [{ instruction: 'Wypiek' }],
  ingredients: [{ ingredientId: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna', mass: '500' }, { ingredientId: 2, name: 'Woda', kind: 'water', mass: '350' }],
  totalGrams: '850', portionGrams: '85.000', unit: 'g',
};
export const planItem = (publicationId = 1) => ({ id: 'item-1', publicationId, quantity: 20, deadline: { local: '2026-11-22T06:00:00', offset: '+01:00', zone: 'Europe/Warsaw' } });
