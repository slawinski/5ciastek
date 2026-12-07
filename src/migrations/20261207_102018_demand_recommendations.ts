import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE demand_recommendations (
    id integer PRIMARY KEY NOT NULL,
    recommendation_key text NOT NULL,
    revision numeric NOT NULL,
    actor_id integer NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    request_key text NOT NULL,
    fingerprint text NOT NULL,
    source_revision text,
    schema_version numeric NOT NULL,
    body text NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );`);
  await db.run(sql`CREATE INDEX demand_recommendations_actor_idx ON demand_recommendations (actor_id);`);
  await db.run(sql`CREATE INDEX demand_recommendations_source_revision_idx ON demand_recommendations (source_revision);`);
  await db.run(sql`CREATE INDEX demand_recommendations_updated_at_idx ON demand_recommendations (updated_at);`);
  await db.run(sql`CREATE INDEX demand_recommendations_created_at_idx ON demand_recommendations (created_at);`);
  await db.run(sql`CREATE UNIQUE INDEX recommendationKey_revision_idx ON demand_recommendations (recommendation_key, revision);`);
  await db.run(sql`CREATE UNIQUE INDEX actor_requestKey_4_idx ON demand_recommendations (actor_id, request_key);`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE demand_recommendations;`);
}
