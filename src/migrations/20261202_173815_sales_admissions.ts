import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// Generated admission DDL only. Excluded unrelated regeneration of the legacy
// plan-lock FKs; the matching snapshot retains their installed NO ACTION rules.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`sales_admission_rows\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`identity_key\` text NOT NULL,
    \`source\` text NOT NULL,
    \`line_id\` text NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`publication_id\` integer NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`publication_id\`) REFERENCES \`publications\`(\`id\`) ON UPDATE no action ON DELETE set null
  );`)
  await db.run(sql`CREATE UNIQUE INDEX \`sales_admission_rows_identity_key_idx\` ON \`sales_admission_rows\` (\`identity_key\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_rows_actor_idx\` ON \`sales_admission_rows\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_rows_publication_idx\` ON \`sales_admission_rows\` (\`publication_id\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_rows_updated_at_idx\` ON \`sales_admission_rows\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_rows_created_at_idx\` ON \`sales_admission_rows\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`sales_admission_batches\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`request_key\` text NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`summary\` text NOT NULL,
    \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );`)
  await db.run(sql`CREATE UNIQUE INDEX \`sales_admission_batches_request_key_idx\` ON \`sales_admission_batches\` (\`request_key\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_batches_actor_idx\` ON \`sales_admission_batches\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_batches_updated_at_idx\` ON \`sales_admission_batches\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sales_admission_batches_created_at_idx\` ON \`sales_admission_batches\` (\`created_at\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`sales_admission_batches\`;`)
  await db.run(sql`DROP TABLE \`sales_admission_rows\`;`)
}
