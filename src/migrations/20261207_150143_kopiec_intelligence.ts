import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`kopiec_intelligence\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`owner_id\` integer NOT NULL,
    \`key\` text NOT NULL,
    \`kind\` text NOT NULL,
    \`evidence_id\` numeric,
    \`body\` text NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE restrict
  );
  `);
  await db.run(sql`CREATE INDEX \`kopiec_intelligence_owner_idx\` ON \`kopiec_intelligence\` (\`owner_id\`);`);
  await db.run(sql`CREATE INDEX \`kopiec_intelligence_updated_at_idx\` ON \`kopiec_intelligence\` (\`updated_at\`);`);
  await db.run(sql`CREATE INDEX \`kopiec_intelligence_created_at_idx\` ON \`kopiec_intelligence\` (\`created_at\`);`);
  await db.run(sql`CREATE UNIQUE INDEX \`owner_key_idx\` ON \`kopiec_intelligence\` (\`owner_id\`,\`key\`);`);
  await db.run(sql`CREATE INDEX \`owner_kind_evidenceId_idx\` ON \`kopiec_intelligence\` (\`owner_id\`,\`kind\`,\`evidence_id\`);`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`kopiec_intelligence\`;`);
}
