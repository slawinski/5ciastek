import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`plan_revisions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`plan_key\` text NOT NULL,
  	\`version\` numeric NOT NULL,
  	\`creator_id\` integer NOT NULL,
  	\`author_id\` integer NOT NULL,
  	\`previous_revision_id\` integer,
  	\`request_key\` text NOT NULL,
  	\`fingerprint\` text NOT NULL,
  	\`schema_version\` numeric NOT NULL,
  	\`body\` text NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`creator_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`author_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`previous_revision_id\`) REFERENCES \`plan_revisions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`plan_revisions_plan_key_idx\` ON \`plan_revisions\` (\`plan_key\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_creator_idx\` ON \`plan_revisions\` (\`creator_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_author_idx\` ON \`plan_revisions\` (\`author_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_previous_revision_idx\` ON \`plan_revisions\` (\`previous_revision_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_updated_at_idx\` ON \`plan_revisions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_created_at_idx\` ON \`plan_revisions\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`planKey_version_idx\` ON \`plan_revisions\` (\`plan_key\`,\`version\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`author_requestKey_idx\` ON \`plan_revisions\` (\`author_id\`,\`request_key\`);`)
  await db.run(sql`CREATE TABLE \`plan_revisions_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`publications_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`plan_revisions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`publications_id\`) REFERENCES \`publications\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`plan_revisions_rels_order_idx\` ON \`plan_revisions_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_rels_parent_idx\` ON \`plan_revisions_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_rels_path_idx\` ON \`plan_revisions_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`plan_revisions_rels_publications_id_idx\` ON \`plan_revisions_rels\` (\`publications_id\`);`)
  await db.run(sql`CREATE TABLE \`plan_approvals\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`plan_key\` text NOT NULL,
  	\`number\` numeric NOT NULL,
  	\`revision_id\` integer NOT NULL,
  	\`previous_approval_id\` integer,
  	\`approver_id\` integer NOT NULL,
  	\`request_key\` text NOT NULL,
  	\`fingerprint\` text NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`revision_id\`) REFERENCES \`plan_revisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`previous_approval_id\`) REFERENCES \`plan_approvals\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`approver_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`plan_approvals_plan_key_idx\` ON \`plan_approvals\` (\`plan_key\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`plan_approvals_revision_idx\` ON \`plan_approvals\` (\`revision_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_approvals_previous_approval_idx\` ON \`plan_approvals\` (\`previous_approval_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_approvals_approver_idx\` ON \`plan_approvals\` (\`approver_id\`);`)
  await db.run(sql`CREATE INDEX \`plan_approvals_updated_at_idx\` ON \`plan_approvals\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`plan_approvals_created_at_idx\` ON \`plan_approvals\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`planKey_number_idx\` ON \`plan_approvals\` (\`plan_key\`,\`number\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`approver_requestKey_idx\` ON \`plan_approvals\` (\`approver_id\`,\`request_key\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`plan_revisions_id\` integer REFERENCES plan_revisions(id);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`plan_approvals_id\` integer REFERENCES plan_approvals(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_plan_revisions_id_idx\` ON \`payload_locked_documents_rels\` (\`plan_revisions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_plan_approvals_id_idx\` ON \`payload_locked_documents_rels\` (\`plan_approvals_id\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Remove only locks on PLN documents before their non-cascading targets.
  await db.run(sql`DELETE FROM \`payload_locked_documents\` WHERE \`id\` IN (
    SELECT \`parent_id\` FROM \`payload_locked_documents_rels\`
    WHERE \`plan_revisions_id\` IS NOT NULL OR \`plan_approvals_id\` IS NOT NULL
  );`)
  // Drop dependants before immutable required relationships, with FKs enabled.
  await db.run(sql`DROP TABLE \`plan_approvals\`;`)
  await db.run(sql`DROP TABLE \`plan_revisions_rels\`;`)
  await db.run(sql`DROP TABLE \`plan_revisions\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`ingredients_id\` integer,
  	\`recipes_id\` integer,
  	\`publications_id\` integer,
  	\`scenario_revisions_id\` integer,
  	\`scenario_runs_id\` integer,
  	\`scenario_comparisons_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`ingredients_id\`) REFERENCES \`ingredients\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recipes_id\`) REFERENCES \`recipes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`publications_id\`) REFERENCES \`publications\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`scenario_revisions_id\`) REFERENCES \`scenario_revisions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`scenario_runs_id\`) REFERENCES \`scenario_runs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`scenario_comparisons_id\`) REFERENCES \`scenario_comparisons\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "ingredients_id", "recipes_id", "publications_id", "scenario_revisions_id", "scenario_runs_id", "scenario_comparisons_id") SELECT "id", "order", "parent_id", "path", "users_id", "ingredients_id", "recipes_id", "publications_id", "scenario_revisions_id", "scenario_runs_id", "scenario_comparisons_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_ingredients_id_idx\` ON \`payload_locked_documents_rels\` (\`ingredients_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_recipes_id_idx\` ON \`payload_locked_documents_rels\` (\`recipes_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_publications_id_idx\` ON \`payload_locked_documents_rels\` (\`publications_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_scenario_revisions_id_idx\` ON \`payload_locked_documents_rels\` (\`scenario_revisions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_scenario_runs_id_idx\` ON \`payload_locked_documents_rels\` (\`scenario_runs_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_scenario_comparisons_id_idx\` ON \`payload_locked_documents_rels\` (\`scenario_comparisons_id\`);`)
}
