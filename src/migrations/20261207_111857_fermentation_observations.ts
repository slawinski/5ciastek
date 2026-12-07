import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`fermentation_observations\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`batch_id\` text NOT NULL,
    \`revision_id\` text NOT NULL,
    \`revision\` numeric NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`publication_id\` integer NOT NULL,
    \`request_key\` text NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`schema_version\` numeric NOT NULL,
    \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`publication_id\`) REFERENCES \`publications\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`fermentation_observations_revision_id_idx\` ON \`fermentation_observations\` (\`revision_id\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_observations_actor_idx\` ON \`fermentation_observations\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_observations_publication_idx\` ON \`fermentation_observations\` (\`publication_id\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_observations_updated_at_idx\` ON \`fermentation_observations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_observations_created_at_idx\` ON \`fermentation_observations\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`batchId_revision_idx\` ON \`fermentation_observations\` (\`batch_id\`,\`revision\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_5_idx\` ON \`fermentation_observations\` (\`actor_id\`,\`request_key\`);`)
  await db.run(sql`CREATE TABLE \`fermentation_photos\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`batch_id\` text NOT NULL,
    \`photo_id\` text NOT NULL,
    \`introduced_by_id\` integer NOT NULL,
    \`digest\` text NOT NULL,
    \`width\` numeric NOT NULL,
    \`height\` numeric NOT NULL,
    \`jpeg_base64\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`introduced_by_id\`) REFERENCES \`fermentation_observations\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`fermentation_photos_photo_id_idx\` ON \`fermentation_photos\` (\`photo_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`fermentation_photos_introduced_by_idx\` ON \`fermentation_photos\` (\`introduced_by_id\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_photos_updated_at_idx\` ON \`fermentation_photos\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`fermentation_photos_created_at_idx\` ON \`fermentation_photos\` (\`created_at\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`fermentation_photos\`;`)
  await db.run(sql`DROP TABLE \`fermentation_observations\`;`)
}
