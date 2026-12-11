import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE recipe_procedures (
    id integer PRIMARY KEY NOT NULL, name text NOT NULL, key text NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );`);
  await db.run(sql`CREATE UNIQUE INDEX recipe_procedures_key_idx ON recipe_procedures (key);`);
  await db.run(sql`CREATE INDEX recipe_procedures_updated_at_idx ON recipe_procedures (updated_at);`);
  await db.run(sql`CREATE INDEX recipe_procedures_created_at_idx ON recipe_procedures (created_at);`);
  await db.run(sql`CREATE TABLE recipe_procedures_steps (
    _order integer NOT NULL, _parent_id integer NOT NULL, id text PRIMARY KEY NOT NULL, instruction text NOT NULL,
    FOREIGN KEY (_parent_id) REFERENCES recipe_procedures(id) ON DELETE CASCADE
  );`);
  await db.run(sql`CREATE INDEX recipe_procedures_steps_order_idx ON recipe_procedures_steps (_order);`);
  await db.run(sql`CREATE INDEX recipe_procedures_steps_parent_id_idx ON recipe_procedures_steps (_parent_id);`);
  await db.run(sql`ALTER TABLE recipes ADD COLUMN procedure_id integer REFERENCES recipe_procedures(id);`);
  await db.run(sql`CREATE INDEX recipes_procedure_idx ON recipes (procedure_id);`);
  await db.run(sql`ALTER TABLE payload_locked_documents_rels ADD COLUMN recipe_procedures_id integer REFERENCES recipe_procedures(id) ON DELETE CASCADE;`);
  await db.run(sql`CREATE INDEX payload_locked_documents_rels_recipe_procedures_id_idx ON payload_locked_documents_rels (recipe_procedures_id);`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX payload_locked_documents_rels_recipe_procedures_id_idx;`);
  await db.run(sql`ALTER TABLE payload_locked_documents_rels DROP COLUMN recipe_procedures_id;`);
  await db.run(sql`DROP INDEX recipes_procedure_idx;`);
  await db.run(sql`ALTER TABLE recipes DROP COLUMN procedure_id;`);
  await db.run(sql`DROP TABLE recipe_procedures_steps;`);
  await db.run(sql`DROP TABLE recipe_procedures;`);
}
