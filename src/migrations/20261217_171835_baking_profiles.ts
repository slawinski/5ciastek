import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE baking_profiles (
    id integer PRIMARY KEY NOT NULL, name text NOT NULL, oven text, program text, revision numeric NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  )`);
  await db.run(sql`CREATE INDEX baking_profiles_updated_at_idx ON baking_profiles (updated_at)`);
  await db.run(sql`CREATE INDEX baking_profiles_created_at_idx ON baking_profiles (created_at)`);
  await db.run(sql`CREATE TABLE baking_profiles_steps (
    _order integer NOT NULL, _parent_id integer NOT NULL, id text PRIMARY KEY NOT NULL,
    temperature_c numeric NOT NULL, minutes numeric, instruction text,
    FOREIGN KEY (_parent_id) REFERENCES baking_profiles (id) ON DELETE CASCADE
  )`);
  await db.run(sql`CREATE INDEX baking_profiles_steps_order_idx ON baking_profiles_steps (_order)`);
  await db.run(sql`CREATE INDEX baking_profiles_steps_parent_id_idx ON baking_profiles_steps (_parent_id)`);
  await db.run(sql`ALTER TABLE recipes ADD COLUMN baking_profile_id integer REFERENCES baking_profiles (id) ON DELETE SET NULL`);
  await db.run(sql`CREATE INDEX recipes_baking_profile_idx ON recipes (baking_profile_id)`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX recipes_baking_profile_idx`);
  await db.run(sql`ALTER TABLE recipes DROP COLUMN baking_profile_id`);
  await db.run(sql`DROP TABLE baking_profiles_steps`);
  await db.run(sql`DROP TABLE baking_profiles`);
}
