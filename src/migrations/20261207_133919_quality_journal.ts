import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`quality_journal\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`fixture_revision\` text NOT NULL,
    \`device_id\` text NOT NULL,
    \`sequence\` numeric NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`acknowledgment_for\` text,
    \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );`)
  await db.run(sql`CREATE INDEX \`quality_journal_actor_idx\` ON \`quality_journal\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`quality_journal_updated_at_idx\` ON \`quality_journal\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`quality_journal_created_at_idx\` ON \`quality_journal\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`fixtureRevision_deviceId_sequence_idx\` ON \`quality_journal\` (\`fixture_revision\`,\`device_id\`,\`sequence\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_6_idx\` ON \`quality_journal\` (\`actor_id\`,\`request_key\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`fixtureRevision_deviceId_acknowledgmentFor_idx\` ON \`quality_journal\` (\`fixture_revision\`,\`device_id\`,\`acknowledgment_for\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`quality_journal\`;`)
}
