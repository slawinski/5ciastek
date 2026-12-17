import { buildConfig, type CollectionConfig } from 'payload';
import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { durableSQLiteAdapter } from './db/sqlite';
import { Users, Ingredients, Recipes, Publications, RecipeProcedures, BakingProfiles } from './collections/recipes';
import { ScenarioRevisions, ScenarioRuns } from './collections/investment-scenarios';
import { ScenarioComparisons } from './collections/scenario-comparisons';
import { PlanRevisions, PlanApprovals } from './collections/production-plans';
import { SalesAdmissionRows, SalesAdmissionBatches } from './collections/sales-admissions';
import { WorkforceVersions, WorkforcePublications } from './collections/workforce';
import { B2BOrderRevisions, B2BOrderVerifications, B2BOrderConfirmations } from './collections/b2b-orders';
import { DemandRecommendations } from './collections/demand-recommendations';
import { FermentationObservations, FermentationPhotos } from './collections/fermentation-observations';
import { QualityJournal } from './collections/quality-journal';
import { KopiecIntelligence } from './collections/kopiec-intelligence';
import { ProductionRecordEvents, ProductionRecordGroups } from './collections/production-records';
import { isEditorialCollection, unfinishedFeaturesEnabled } from './features/release/scope';

if (!process.env.PAYLOAD_SECRET || process.env.PAYLOAD_SECRET.length < 32) {
  throw new Error('PAYLOAD_SECRET must contain at least 32 characters.');
}
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI must name an explicit database.');

const fullRelease = unfinishedFeaturesEnabled();
const recipeEditor: CollectionConfig = {
  ...Recipes,
  admin: { ...Recipes.admin, components: { edit: { SaveButton: '/src/features/recipes/components/RecipeSaveActions#RecipeSaveActions' } } },
  fields: Recipes.fields.map(field => {
    if (field.type === 'checkbox' && field.name === 'publishNow') return { ...field, admin: { ...field.admin, hidden: true } };
    if (field.type === 'relationship' && field.name === 'bakingProfile' && field.relationTo === 'baking-profiles') return { ...field, admin: { ...field.admin,
      description: 'Użyj „Zapisz i opublikuj”, aby uwzględnić przypisanie w nowej wersji receptury.' } };
    return field;
  }),
};

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET,
  admin: { user: 'users', importMap: { baseDir: process.cwd() } },
  graphQL: { disable: true },
  db: durableSQLiteAdapter({
    client: { url: process.env.DATABASE_URI }, transactionOptions: {}, push: process.env.NODE_ENV === 'test' ? false : undefined,
    beforeSchemaInit: [args => {
      // Payload passes the adapter here, but omits it from the SQLite hook type.
      const { adapter, schema } = args as typeof args & { adapter: SQLiteAdapter };
      const owner = adapter.rawTables.kopiec_intelligence.columns.owner.reference;
      if (!owner) throw new Error('Missing Kopiec Intelligence owner foreign key.');
      owner.onDelete = 'restrict';
      const eventGroup = adapter.rawTables.production_record_events.columns.group.reference;
      if (!eventGroup) throw new Error('Missing production record event group foreign key.');
      eventGroup.onDelete = 'restrict';
      return schema;
    }],
  }),
  collections: [Users, Ingredients, recipeEditor, Publications, RecipeProcedures, BakingProfiles, ScenarioRevisions, ScenarioRuns, ScenarioComparisons, PlanRevisions, PlanApprovals, SalesAdmissionRows, SalesAdmissionBatches, WorkforceVersions, WorkforcePublications, B2BOrderRevisions, B2BOrderVerifications, B2BOrderConfirmations, DemandRecommendations, FermentationObservations, FermentationPhotos, QualityJournal, KopiecIntelligence, ProductionRecordGroups, ProductionRecordEvents].map(collection =>
    fullRelease || isEditorialCollection(collection.slug)
      ? collection
      : { ...collection, admin: { ...collection.admin, hidden: true } },
  ),
});
