import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`recipes_formats\` (
    \`_order\` integer NOT NULL,
    \`_parent_id\` integer NOT NULL,
    \`id\` text PRIMARY KEY NOT NULL,
    \`name\` text NOT NULL,
    \`dough_grams\` text NOT NULL,
    \`divider_capacity\` numeric,
    FOREIGN KEY (\`_parent_id\`) REFERENCES \`recipes\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );`);
  await db.run(sql`CREATE INDEX \`recipes_formats_order_idx\` ON \`recipes_formats\` (\`_order\`);`);
  await db.run(sql`CREATE INDEX \`recipes_formats_parent_id_idx\` ON \`recipes_formats\` (\`_parent_id\`);`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`recipes_formats\`;`);
}
