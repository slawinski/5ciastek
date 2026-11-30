import type { Payload } from 'payload';

export async function seedSalesPreview(payload: Payload, password: string) {
  const actors = [];
  for (const role of ['administrator', 'editor', 'baker'] as const) actors.push(await payload.create({ collection: 'users', data: { email: `${role}@example.invalid`, role, password } }));
  const admin = actors[0];
  const ingredient = await payload.create({ collection: 'ingredients', user: admin, overrideAccess: false, data: { name: 'Mąka CSV', kind: 'flour', flourType: 'pszenna' } });
  const data = { name: 'Chleb CSV', audience: 'bakers' as const, yield: 10, standalone: true, description: 'CONFIDENTIAL_RECIPE_PROCESS', process: [{ instruction: 'CONFIDENTIAL_RECIPE_STEP' }], ingredients: [{ ingredient: ingredient.id, mass: '500' }] };
  await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { ...data, publishNow: true } });
  await payload.create({ collection: 'recipes', user: admin, overrideAccess: false, data: { ...data, name: 'CONFIDENTIAL_DRAFT_ONLY' } });
  return { actors, publications: (await payload.find({ collection: 'publications', user: admin, overrideAccess: false, depth: 0 })).docs };
}
