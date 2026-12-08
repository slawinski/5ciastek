import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-sqlite';

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE production_record_groups (
    id integer PRIMARY KEY NOT NULL,
    site_id text NOT NULL,
    batch_id text NOT NULL,
    actor_id text NOT NULL,
    request_key text NOT NULL,
    fingerprint text NOT NULL,
    command_id text NOT NULL,
    first_sequence numeric NOT NULL,
    last_sequence numeric NOT NULL,
    batch_revision numeric NOT NULL,
    schema_version numeric NOT NULL,
    kind text NOT NULL,
    receipt text NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  )`);
  await db.run(sql`CREATE UNIQUE INDEX production_record_groups_command_id_idx ON production_record_groups (command_id)`);
  await db.run(sql`CREATE INDEX production_record_groups_updated_at_idx ON production_record_groups (updated_at)`);
  await db.run(sql`CREATE INDEX production_record_groups_created_at_idx ON production_record_groups (created_at)`);
  await db.run(sql`CREATE UNIQUE INDEX siteId_actorId_requestKey_idx ON production_record_groups (site_id, actor_id, request_key)`);
  await db.run(sql`CREATE UNIQUE INDEX siteId_firstSequence_idx ON production_record_groups (site_id, first_sequence)`);
  await db.run(sql`CREATE UNIQUE INDEX siteId_lastSequence_idx ON production_record_groups (site_id, last_sequence)`);
  await db.run(sql`CREATE INDEX siteId_batchId_firstSequence_idx ON production_record_groups (site_id, batch_id, first_sequence)`);
  await db.run(sql`CREATE UNIQUE INDEX siteId_batchId_batchRevision_idx ON production_record_groups (site_id, batch_id, batch_revision)`);
  await db.run(sql`CREATE TABLE production_record_events (
    id integer PRIMARY KEY NOT NULL,
    site_id text NOT NULL,
    batch_id text NOT NULL,
    sequence numeric NOT NULL,
    event_id text NOT NULL,
    group_id integer NOT NULL REFERENCES production_record_groups(id) ON DELETE RESTRICT,
    body text NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  )`);
  await db.run(sql`CREATE UNIQUE INDEX production_record_events_event_id_idx ON production_record_events (event_id)`);
  await db.run(sql`CREATE INDEX production_record_events_group_idx ON production_record_events (group_id)`);
  await db.run(sql`CREATE INDEX production_record_events_updated_at_idx ON production_record_events (updated_at)`);
  await db.run(sql`CREATE INDEX production_record_events_created_at_idx ON production_record_events (created_at)`);
  await db.run(sql`CREATE UNIQUE INDEX siteId_sequence_idx ON production_record_events (site_id, sequence)`);
  await db.run(sql`CREATE INDEX siteId_batchId_sequence_idx ON production_record_events (site_id, batch_id, sequence)`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE production_record_events`);
  await db.run(sql`DROP TABLE production_record_groups`);
}
