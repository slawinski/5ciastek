import { randomUUID } from 'node:crypto';
import type { Access, CollectionConfig, PayloadRequest } from 'payload';
import { APIError, ValidationError } from 'payload';
import { ZodError } from 'zod';
import { freezeRecipe } from '@/features/recipes/publication';
import { bakingProfileSchema, bakingSettingsSchema, type BakingProfile } from '@/features/recipes/baking-profile';
import { draftFormatsSchema, draftSchema, massSchema, MAX_RECIPE_FORMATS, snapshotSchema, type Snapshot } from '@/features/recipes/schema';

export const administrator = ({ req }: { req: Pick<PayloadRequest, 'user'> }) => req.user?.role === 'administrator';
export const editor = ({ req }: { req: Pick<PayloadRequest, 'user'> }) => ['administrator', 'editor'].includes(req.user?.role ?? '');
export const publicationsRead: Access = ({ req }) => {
  if (!req.user) return false;
  return ['administrator', 'editor'].includes(req.user.role) ? true : { audience: { equals: 'bakers' } };
};
const validMass = (value: string | null | undefined) => !value || massSchema.safeParse(value).success || 'Podaj dodatnią masę w g, maksymalnie 3 miejsca po przecinku.';

export const Users: CollectionConfig = {
  slug: 'users', auth: { maxLoginAttempts: 5, lockTime: 600000, tokenExpiration: 7200 },
  admin: { useAsTitle: 'email' },
  access: {
    create: administrator, delete: administrator, admin: editor,
    read: ({ req }) => req.user?.role === 'administrator' ? true : req.user ? { id: { equals: req.user.id } } : false,
    update: ({ req }) => req.user?.role === 'administrator' ? true : req.user ? { id: { equals: req.user.id } } : false,
  },
  hooks: { beforeDelete: [async ({ id, req }) => {
    const observations = await req.payload.count({ collection: 'fermentation-observations', req, overrideAccess: true, where: { actor: { equals: id } } });
    if (observations.totalDocs) throw new APIError('Konto jest powiązane z historią fermentacji. Wymagana procedura retencji.', 403);
    const demand = await req.payload.count({ collection: 'demand-recommendations', req, overrideAccess: true, where: { actor: { equals: id } } });
    if (demand.totalDocs) throw new APIError('Konto jest powiązane z historią rekomendacji. Wymagana procedura retencji.', 403);
    for (const collection of ['b2b-order-revisions', 'b2b-order-verifications', 'b2b-order-confirmations'] as const) {
      const linked = await req.payload.count({ collection, req, overrideAccess: true, where: { actor: { equals: id } } });
      if (linked.totalDocs) throw new APIError('Konto jest powiązane z historią zamówień B2B. Wymagana procedura retencji.', 403);
    }
    const workforce = await req.payload.count({ collection: 'workforce-plan-versions', req, overrideAccess: true, where: { actor: { equals: id } } });
    const workforcePublications = await req.payload.count({ collection: 'workforce-publications', req, overrideAccess: true, where: { actor: { equals: id } } });
    if (workforce.totalDocs || workforcePublications.totalDocs) throw new APIError('Konto jest powiązane z historią grafików. Wymagana procedura retencji.', 403);
    const sales = await req.payload.count({ collection: 'sales-admission-batches', req, overrideAccess: true, where: { actor: { equals: id } } });
    const salesRows = await req.payload.count({ collection: 'sales-admission-rows', req, overrideAccess: true, where: { actor: { equals: id } } });
    if (sales.totalDocs || salesRows.totalDocs) throw new APIError('Konto jest powiązane z historią przyjęć sprzedaży. Wymagana jest procedura retencji.', 403);
    const plans = await req.payload.count({ collection: 'plan-revisions', req, overrideAccess: true, where: { or: [{ creator: { equals: id } }, { author: { equals: id } }] } });
    const approvals = await req.payload.count({ collection: 'plan-approvals', req, overrideAccess: true, where: { approver: { equals: id } } });
    if (plans.totalDocs || approvals.totalDocs) throw new APIError('Konto jest powiązane z historią planów. Wymagana jest procedura retencji.', 403);
    // Retention check only; do not grant the delete requester access to private rows.
    const intelligence = await req.payload.db.count({ collection: 'kopiec-intelligence', req, where: { owner: { equals: id } } });
    if (intelligence.totalDocs) throw new APIError('Konto jest powiązane z zapisami Kopiec Intelligence. Wymagana jest procedura retencji.', 403);
    if (!req.user || req.user.id === id) return;
    // Runs per document for single and bulk deletes; roles alone cannot identify
    // owners, since an owner may subsequently have been assigned another role.
    const revisions = await req.payload.count({ collection: 'scenario-revisions', req, overrideAccess: true, where: { owner: { equals: id } } });
    if (revisions.totalDocs) throw new APIError('Nie można usunąć konta innego właściciela scenariuszy.', 403);
  }], beforeChange: [async ({ data, originalDoc, req, operation }) => {
    // Per-document checks cover single and bulk updates while allowing role edits
    // that resubmit an unchanged email. Actor-free, access-bypassing Local API
    // recovery is a separate trusted boundary, never a client-supplied flag.
    if (operation === 'update' && req.user && req.user.id !== originalDoc.id
      && (data.password || ('email' in data && data.email !== originalDoc.email))) {
      throw new APIError('Dane logowania można zmienić wyłącznie na własnym koncie.', 403);
    }
    if (operation === 'create') {
      const existing = await req.payload.count({ collection: 'users', req, overrideAccess: true });
      if (!existing.totalDocs) data.role = 'administrator';
    }
    return data;
  }] },
  fields: [{ name: 'role', label: 'Rola', type: 'select', defaultValue: 'baker', required: true,
    options: ['administrator', 'editor', 'baker'], access: { create: administrator, update: administrator } }],
};

export const Ingredients: CollectionConfig = {
  slug: 'ingredients', labels: { singular: 'Surowiec', plural: 'Surowce' }, admin: { useAsTitle: 'name' },
  access: { create: editor, read: editor, update: editor, delete: () => false },
  fields: [
    { name: 'name', label: 'Nazwa', type: 'text', required: true },
    { name: 'kind', label: 'Klasyfikacja', type: 'select', required: true, defaultValue: 'unknown', options: ['flour', 'water', 'salt', 'starter', 'other', 'unknown'] },
    { name: 'flourType', label: 'Rodzaj mąki', type: 'text' },
    { name: 'compositionKnown', label: 'Znana kompozycja zakwasu', type: 'checkbox', defaultValue: false },
    { name: 'composition', label: 'Kompozycja wzorcowej masy zakwasu', type: 'group', fields: [
      { name: 'waterGrams', label: 'Woda (g)', type: 'text', validate: validMass },
      { name: 'flours', label: 'Mąki', type: 'array', fields: [
        { name: 'flourType', label: 'Rodzaj mąki', type: 'text', required: true },
        { name: 'grams', label: 'Masa (g)', type: 'text', required: true, validate: validMass },
      ] },
    ] },
  ],
};

export const RecipeProcedures: CollectionConfig = {
  slug: 'recipe-procedures', labels: { singular: 'Procedura', plural: 'Procedury' },
  admin: { useAsTitle: 'name' },
  access: { create: editor, read: editor, update: editor, delete: () => false },
  fields: [
    { name: 'name', label: 'Nazwa', type: 'text', required: true },
    { name: 'key', label: 'Kod', type: 'text', required: true, unique: true },
    { name: 'steps', label: 'Etapy (w kolejności wykonania)', type: 'array', required: true, minRows: 1, maxRows: 100,
      fields: [{ name: 'instruction', label: 'Etap lub instrukcja', type: 'textarea', required: true, maxLength: 10000 }] },
  ],
};

export const BakingProfiles: CollectionConfig = {
  slug: 'baking-profiles', labels: { singular: 'Profil wypieku', plural: 'Profile wypieku' },
  lockDocuments: false,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'oven', 'program', 'revision'] },
  access: { create: editor, read: editor, update: editor, delete: () => false },
  hooks: { beforeChange: [({ data, originalDoc }) => {
    const parsed = bakingSettingsSchema.safeParse({ ...originalDoc, ...data });
    if (!parsed.success) throw new ValidationError({ collection: 'baking-profiles', errors: parsed.error.issues.map(issue => ({
      path: issue.path.join('.'), message: 'Sprawdź wartość nastawy wypieku.',
    })) });
    return { ...data, name: parsed.data.name, revision: (originalDoc?.revision ?? 0) + 1 };
  }] },
  fields: [
    { name: 'name', label: 'Nazwa', type: 'text', required: true, maxLength: 200 },
    { name: 'oven', label: 'Piec', type: 'text', maxLength: 200 },
    { name: 'program', label: 'Program pieca', type: 'text', maxLength: 200 },
    { name: 'steps', label: 'Kroki wypieku', type: 'array', required: true, minRows: 1, maxRows: 20, fields: [
      { name: 'temperatureC', label: 'Temperatura (°C)', type: 'number', required: true, min: 1, max: 500 },
      { name: 'minutes', label: 'Czas tego kroku (min)', type: 'number', min: 1, max: 1440 },
      { name: 'instruction', label: 'Instrukcja, np. para lub wyciąg', type: 'textarea', maxLength: 1000 },
    ] },
    { name: 'revision', label: 'Wersja', type: 'number', required: true, admin: { readOnly: true },
      access: { create: () => false, update: () => false } },
  ],
};

export const Recipes: CollectionConfig = {
  slug: 'recipes', labels: { singular: 'Receptura', plural: 'Receptury' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'archived', 'publicationNumber', 'updatedAt'] },
  access: { create: editor, read: editor, update: editor, delete: () => false },
  hooks: {
    beforeOperation: [({ args, operation }) => {
      if (operation === 'update' && !('id' in args && args.id) && 'data' in args && args.data?.publishNow && args.data.publishNow !== 'false') {
        throw new APIError('Publikuj receptury pojedynczo. Publikacja zbiorcza nie jest obsługiwana.', 400);
      }
      return args;
    }],
    beforeChange: [async ({ data, originalDoc, req, operation }) => {
      if (Array.isArray(data.formats)) {
        // Fill missing row IDs before the publication is frozen, not during the database write.
        const formats = draftFormatsSchema.safeParse(data.formats.map((row: { id?: string | null }) => ({ ...row, id: row.id ?? randomUUID() })));
        if (!formats.success) throw new ValidationError({ collection: 'recipes', errors: formats.error.issues.map(issue => ({
          path: ['formats', ...issue.path].join('.'), message: issue.message,
        })) });
        data.formats = formats.data;
      }
      const merged = { ...originalDoc, ...data };
      if (!data.publishNow) return data;
      if (!['administrator', 'editor'].includes(req.user?.role ?? '')) throw new Error('Brak prawa publikacji.');
      const ingredients = await Promise.all((merged.ingredients ?? []).map(async (row: { ingredient: number | { id: number }; mass: string }) => {
        const id = typeof row.ingredient === 'number' ? row.ingredient : row.ingredient.id;
        const source = await req.payload.findByID({ collection: 'ingredients', id, req, user: req.user, overrideAccess: false, depth: 0 });
        return { mass: row.mass, ingredient: { ...source, composition: source.compositionKnown ? source.composition : null } };
      }));
      try {
        const snapshots: Map<string, Snapshot> = req.context.recipeSnapshots instanceof Map ? req.context.recipeSnapshots : new Map();
        req.context.recipeSnapshots = snapshots;
        const procedureId = typeof merged.procedure === 'object' ? merged.procedure?.id : merged.procedure;
        const procedure = procedureId == null ? null : await req.payload.findByID({
          collection: 'recipe-procedures', id: procedureId, req, overrideAccess: false, depth: 0,
        });
        const process = procedure ? procedure.steps : merged.process;
        const bakingProfileId = typeof merged.bakingProfile === 'object' ? merged.bakingProfile?.id : merged.bakingProfile;
        if (bakingProfileId != null) await req.payload.findByID({ collection: 'baking-profiles', id: bakingProfileId, req, overrideAccess: false, depth: 0 });
        snapshots.set(operation === 'create' ? 'create' : String(originalDoc.id), freezeRecipe(draftSchema.parse({ ...merged, ingredients, process, bakingProfileId })));
      } catch (error) {
        const errors = error instanceof ZodError
          ? error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }))
          : [{ path: 'portionGrams', message: error instanceof Error ? error.message : 'Niepoprawna receptura.' }];
        throw new ValidationError({ collection: 'recipes', errors });
      }
      data.publicationNumber = (originalDoc?.publicationNumber ?? 0) + 1;
      data.publishNow = false;
      return data;
    }],
    afterChange: [async ({ doc, req, operation }) => {
      const snapshots: Map<string, Snapshot> | undefined = req.context.recipeSnapshots instanceof Map ? req.context.recipeSnapshots : undefined;
      const key = operation === 'create' ? 'create' : String(doc.id);
      if (!snapshots?.has(key)) return doc;
      const snapshot = snapshotSchema.parse(snapshots.get(key));
      snapshots.delete(key);
      await req.payload.create({ collection: 'publications', req, overrideAccess: true,
        context: { publicationFromRecipe: true },
        data: { recipe: doc.id, version: doc.publicationNumber, versionKey: `${doc.id}:${doc.publicationNumber}`, audience: doc.audience, snapshot } });
      return doc;
    }],
  },
  fields: [
    { name: 'name', label: 'Nazwa', type: 'text', required: true },
    { name: 'code', label: 'Kod', type: 'text' },
    { name: 'archived', label: 'Archiwizuj recepturę', type: 'checkbox', defaultValue: false,
      access: { create: administrator, update: administrator },
      admin: { position: 'sidebar', description: 'Ukrywa wszystkie wersje w katalogu i jego eksporcie. Odznacz i zapisz, aby przywrócić recepturę.' } },
    { name: 'audience', label: 'Odbiorcy publikacji', type: 'select', defaultValue: 'bakers', required: true, options: [{ label: 'Piekarze', value: 'bakers' }, { label: 'Tylko redakcja', value: 'editors' }] },
    { name: 'standalone', label: 'Pełna samodzielna receptura (nie same dodatki)', type: 'checkbox', defaultValue: true },
    { name: 'yield', label: 'Uzysk (szt.)', type: 'number', min: 1, validate: (value: number | null | undefined) => value == null || Number.isSafeInteger(value) || 'Uzysk musi być całkowity.' },
    { name: 'portionGrams', label: 'Pomocnicza masa porcji ciasta (g)', type: 'text', validate: validMass },
    { name: 'formats', label: 'Formaty produktu', type: 'array', maxRows: MAX_RECIPE_FORMATS, fields: [
      { name: 'name', label: 'Nazwa formatu', type: 'text', required: true, maxLength: 200 },
      { name: 'doughGrams', label: 'Surowe ciasto na sztukę (g)', type: 'text', required: true, validate: validMass },
      { name: 'dividerCapacity', label: 'Pojemność dzielarki (szt. na cykl)', type: 'number', min: 1,
        validate: (value: number | null | undefined) => value == null || (Number.isSafeInteger(value) && value > 0) || 'Podaj dodatnią całkowitą pojemność dzielarki.' },
    ] },
    { name: 'description', label: 'Opis', type: 'textarea' },
    { name: 'ingredients', label: 'Składniki do odważenia', type: 'array', fields: [
      { name: 'ingredient', label: 'Surowiec', type: 'relationship', relationTo: 'ingredients', required: true },
      { name: 'mass', label: 'Masa bazowa (g)', type: 'text', validate: validMass },
    ] },
    { name: 'procedure', label: 'Procedura', type: 'relationship', relationTo: 'recipe-procedures',
      admin: { description: 'Etapy z wybranej procedury są kopiowane do nowej publikacji przy zapisie.' } },
    { name: 'bakingProfile', label: 'Domyślny profil wypieku', type: 'relationship', relationTo: 'baking-profiles',
      admin: { description: 'Użyj „Zapisz i opublikuj”, aby uwzględnić przypisanie w nowej wersji receptury.' } },
    { name: 'process', label: 'Etapy własne (gdy nie wybrano procedury)', type: 'array', fields: [{ name: 'instruction', label: 'Instrukcja, orientacyjny czas i temperatura', type: 'textarea', required: true }] },
    { name: 'publicationNumber', label: 'Ostatnia wersja publikacji', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { create: () => false, update: () => false } },
    { name: 'publishNow', label: 'Opublikuj nową niezmienną wersję przy zapisie', type: 'checkbox', defaultValue: false },
  ],
};

export const Publications: CollectionConfig = {
  slug: 'publications', labels: { singular: 'Opublikowana wersja', plural: 'Historia publikacji' },
  admin: { useAsTitle: 'versionKey', defaultColumns: ['versionKey', 'recipe', 'createdAt'] },
  access: { create: () => false, update: () => false, delete: () => false, read: publicationsRead },
  endpoints: [{ path: '/catalog', method: 'get', handler: async req => {
    const headers = { 'Cache-Control': 'private, no-store' };
    if (!req.user) return Response.json({ message: 'Zaloguj się, aby otworzyć katalog.' }, { status: 401, headers });
    const archived = await req.payload.find({ collection: 'recipes', req, overrideAccess: true,
      where: { archived: { equals: true } }, depth: 0, pagination: false, select: { archived: true } });
    const ids = archived.docs.map(recipe => recipe.id);
    const result = await req.payload.find({ collection: 'publications', req, overrideAccess: false,
      where: ids.length ? { recipe: { not_in: ids } } : undefined,
      depth: 0, pagination: false, sort: '-createdAt' });
    const publications = result.docs.map(doc => ({ doc, profileId: snapshotSchema.safeParse(doc.snapshot).data?.bakingProfileId }));
    const profileIds = [...new Set(publications.flatMap(({ profileId }) => profileId === undefined ? [] : [profileId]))];
    if (!profileIds.length) return Response.json(result, { headers });

    // Expose only settings referenced by publications already visible in this catalog.
    const { docs } = await req.payload.find({ collection: 'baking-profiles', req, overrideAccess: true,
      where: { id: { in: profileIds } }, depth: 0, pagination: false });
    const profiles = new Map<number, BakingProfile>();
    for (const doc of docs) {
      const profile = bakingProfileSchema.safeParse(doc);
      if (profile.success) profiles.set(profile.data.id, profile.data);
    }
    return Response.json({ ...result, docs: publications.map(({ doc, profileId }) =>
      profileId === undefined ? doc : { ...doc, bakingProfile: profiles.get(profileId) }) }, { headers });
  } }],
  hooks: { beforeChange: [({ data, req, operation }) => {
    if (operation !== 'create' || !req.context.publicationFromRecipe) throw new Error('Opublikowane wersje są niezmienne.');
    return data;
  }] },
  fields: [
    { name: 'recipe', label: 'Receptura', type: 'relationship', relationTo: 'recipes', required: true },
    { name: 'version', label: 'Wersja', type: 'number', required: true },
    { name: 'versionKey', label: 'Receptura:wersja', type: 'text', required: true, unique: true },
    { name: 'audience', type: 'select', required: true, options: ['bakers', 'editors'] },
    { name: 'snapshot', label: 'Zamrożona receptura (g)', type: 'json', required: true },
  ],
};
