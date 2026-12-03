import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'
// Generated workforce DDL; unrelated legacy lock-FK regeneration excluded.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`workforce_plan_versions\` (
    \`id\` integer PRIMARY KEY NOT NULL, \`schedule_key\` text NOT NULL, \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL, \`fingerprint\` text NOT NULL, \`version\` numeric NOT NULL,
    \`previous_version_id\` integer, \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`previous_version_id\`) REFERENCES \`workforce_plan_versions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );`)
  await db.run(sql`CREATE INDEX \`workforce_plan_versions_schedule_key_idx\` ON \`workforce_plan_versions\` (\`schedule_key\`);`)
  await db.run(sql`CREATE INDEX \`workforce_plan_versions_actor_idx\` ON \`workforce_plan_versions\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`workforce_plan_versions_previous_version_idx\` ON \`workforce_plan_versions\` (\`previous_version_id\`);`)
  await db.run(sql`CREATE INDEX \`workforce_plan_versions_updated_at_idx\` ON \`workforce_plan_versions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`workforce_plan_versions_created_at_idx\` ON \`workforce_plan_versions\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`scheduleKey_version_idx\` ON \`workforce_plan_versions\` (\`schedule_key\`,\`version\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_idx\` ON \`workforce_plan_versions\` (\`actor_id\`,\`request_key\`);`)
  await db.run(sql`CREATE TABLE \`workforce_publications\` (
    \`id\` integer PRIMARY KEY NOT NULL, \`schedule_key\` text NOT NULL, \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL, \`fingerprint\` text NOT NULL, \`sequence\` numeric NOT NULL, \`kind\` text NOT NULL,
    \`revision_id\` integer NOT NULL, \`published_version_id\` integer, \`previous_receipt_id\` integer,
    \`cancelled_publication_id\` integer, \`reason\` text,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`revision_id\`) REFERENCES \`workforce_plan_versions\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`published_version_id\`) REFERENCES \`workforce_plan_versions\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`previous_receipt_id\`) REFERENCES \`workforce_publications\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`cancelled_publication_id\`) REFERENCES \`workforce_publications\`(\`id\`) ON UPDATE no action ON DELETE set null
  );`)
  await db.run(sql`CREATE INDEX \`workforce_publications_schedule_key_idx\` ON \`workforce_publications\` (\`schedule_key\`);`)
  await db.run(sql`CREATE INDEX \`workforce_publications_actor_idx\` ON \`workforce_publications\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`workforce_publications_revision_idx\` ON \`workforce_publications\` (\`revision_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`workforce_publications_published_version_idx\` ON \`workforce_publications\` (\`published_version_id\`);`)
  await db.run(sql`CREATE INDEX \`workforce_publications_previous_receipt_idx\` ON \`workforce_publications\` (\`previous_receipt_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`workforce_publications_cancelled_publication_idx\` ON \`workforce_publications\` (\`cancelled_publication_id\`);`)
  await db.run(sql`CREATE INDEX \`workforce_publications_updated_at_idx\` ON \`workforce_publications\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`workforce_publications_created_at_idx\` ON \`workforce_publications\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`scheduleKey_sequence_idx\` ON \`workforce_publications\` (\`schedule_key\`,\`sequence\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_kind_requestKey_idx\` ON \`workforce_publications\` (\`actor_id\`,\`kind\`,\`request_key\`);`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`workforce_publications\`;`)
  await db.run(sql`DROP TABLE \`workforce_plan_versions\`;`)
}
