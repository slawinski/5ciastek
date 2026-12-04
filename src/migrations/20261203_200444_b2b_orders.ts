import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`b2b_order_revisions\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order_key\` text NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`schema_version\` numeric NOT NULL,
    \`body\` text NOT NULL,
    \`version\` numeric NOT NULL,
    \`known_intake_identity\` text,
    \`previous_revision_id\` integer,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`previous_revision_id\`) REFERENCES \`b2b_order_revisions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`b2b_order_revisions_order_key_idx\` ON \`b2b_order_revisions\` (\`order_key\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_revisions_actor_idx\` ON \`b2b_order_revisions\` (\`actor_id\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`b2b_order_revisions_known_intake_identity_idx\` ON \`b2b_order_revisions\` (\`known_intake_identity\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_revisions_previous_revision_idx\` ON \`b2b_order_revisions\` (\`previous_revision_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_revisions_updated_at_idx\` ON \`b2b_order_revisions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_revisions_created_at_idx\` ON \`b2b_order_revisions\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`orderKey_version_idx\` ON \`b2b_order_revisions\` (\`order_key\`,\`version\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_1_idx\` ON \`b2b_order_revisions\` (\`actor_id\`,\`request_key\`);`)
  await db.run(sql`CREATE TABLE \`b2b_order_verifications\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order_key\` text NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`schema_version\` numeric NOT NULL,
    \`body\` text NOT NULL,
    \`sequence\` numeric NOT NULL,
    \`revision_id\` integer NOT NULL,
    \`previous_verification_id\` integer,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`revision_id\`) REFERENCES \`b2b_order_revisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`previous_verification_id\`) REFERENCES \`b2b_order_verifications\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_order_key_idx\` ON \`b2b_order_verifications\` (\`order_key\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_actor_idx\` ON \`b2b_order_verifications\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_revision_idx\` ON \`b2b_order_verifications\` (\`revision_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_previous_verification_idx\` ON \`b2b_order_verifications\` (\`previous_verification_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_updated_at_idx\` ON \`b2b_order_verifications\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_verifications_created_at_idx\` ON \`b2b_order_verifications\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`orderKey_sequence_idx\` ON \`b2b_order_verifications\` (\`order_key\`,\`sequence\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_2_idx\` ON \`b2b_order_verifications\` (\`actor_id\`,\`request_key\`);`)
  await db.run(sql`CREATE TABLE \`b2b_order_confirmations\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order_key\` text NOT NULL,
    \`actor_id\` integer NOT NULL,
    \`request_key\` text NOT NULL,
    \`fingerprint\` text NOT NULL,
    \`schema_version\` numeric NOT NULL,
    \`body\` text NOT NULL,
    \`revision_id\` integer NOT NULL,
    \`verification_id\` integer NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`actor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`revision_id\`) REFERENCES \`b2b_order_revisions\`(\`id\`) ON UPDATE no action ON DELETE set null,
    FOREIGN KEY (\`verification_id\`) REFERENCES \`b2b_order_verifications\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`b2b_order_confirmations_order_key_idx\` ON \`b2b_order_confirmations\` (\`order_key\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_confirmations_actor_idx\` ON \`b2b_order_confirmations\` (\`actor_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_confirmations_revision_idx\` ON \`b2b_order_confirmations\` (\`revision_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_confirmations_verification_idx\` ON \`b2b_order_confirmations\` (\`verification_id\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_confirmations_updated_at_idx\` ON \`b2b_order_confirmations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`b2b_order_confirmations_created_at_idx\` ON \`b2b_order_confirmations\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`actor_requestKey_3_idx\` ON \`b2b_order_confirmations\` (\`actor_id\`,\`request_key\`);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`b2b_order_confirmations\`;`)
  await db.run(sql`DROP TABLE \`b2b_order_verifications\`;`)
  await db.run(sql`DROP TABLE \`b2b_order_revisions\`;`)
}
