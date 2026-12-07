import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { lstatSync } from 'node:fs';
import { lstat, mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BasePayload, type Payload, type PayloadRequest } from 'payload';
import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { createClient } from '@libsql/client';
import { readPlan } from '../production-plans/service';
import { readWorkforce } from '../workforce/service';
import { getSchedulerFixture } from './fixtures';
import type { SchedulerFixture } from './model';

type Selection = SchedulerFixture['selection'];
type ProductContact = SchedulerFixture['publications'][number] & { itemId: string };
type FailureCode = 'authentication' | 'plan_source' | 'workforce_source' | 'projection';
type Lifecycle = {
  plan: { status: 'current_approved' | 'draft_variant' | 'historical_approved';
    selectedApprovalId: number | null; current: { id: number; revisionId: number } | null };
  workforce: { status: 'official' | 'draft_variant' | 'historical_cancelled' | 'historical_published';
    selectedPublicationId: number | null; selectedCancellationId: number | null; officialRevisionId: number | null;
    current: { id: number; revisionId: number; kind: 'publish' | 'cancel' } | null };
};
export type ConnectedRead = { ok: false; code: FailureCode } | {
  ok: true; fixture: SchedulerFixture; lifecycle: Lifecycle;
};
type Read = (headers: Headers, selection: Selection, contacts: readonly ProductContact[]) => Promise<ConnectedRead>;
type OwnedDemo = { payload: Payload; target: string; read: Read; businessRows: () => ReturnType<typeof auditRows> };

/** CLI/process-local only. No target can be passed in; config is loaded once per invocation. */
export async function withConnectedTarget<T>(run: (demo: OwnedDemo) => Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(await realpath(tmpdir()), '5ciastek-connected-'));
  const created = await lstat(directory);
  const ownsDirectory = () => {
    const stat = lstatSync(directory, { throwIfNoEntry: false });
    return stat?.isDirectory() && stat.dev === created.dev && stat.ino === created.ino;
  };
  const path = join(directory, 'sources.db');
  const target = pathToFileURL(path).href;
  const owned = new BasePayload();
  const configEnv = { DATABASE_URI: target, PAYLOAD_SECRET: randomBytes(32).toString('hex'),
    PAYLOAD_DROP_DATABASE: 'false', NODE_ENV: 'test' } as const;
  const previous = Object.entries(configEnv).map(([key]) => [key, process.env[key]] as const);
  try {
    assert.ok(created.isDirectory() && (created.mode & 0o077) === 0 && await realpath(directory) === directory);
    await assert.rejects(lstat(path), { code: 'ENOENT' });
    const migration = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
      env: { ...configEnv, PATH: process.env.PATH, NODE_ENV: 'production', CONFIRM_DATABASE_URI: target,
        VERIFIED_BACKUP_PATH: '', PAYLOAD_CONFIG_PATH: resolve('src/payload.config.ts') },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    assert.equal(migration.status, 0, 'Migration failed');
    const migrated = await lstat(path);
    assert.ok(migrated.isFile() && migrated.nlink === 1 && await realpath(path) === path);
    Object.assign(process.env, configEnv);
    const config = await (await import('@/payload.config')).default;
    // SanitizedConfig deep-requires Pino's options; the runtime accepts partial options.
    const logger = { options: { level: 'silent' } } as NonNullable<typeof config.logger>;
    await owned.init({ config: { ...config, telemetry: false, logger,
      typescript: { ...config.typescript, autoGenerate: false } }, disableDBConnect: true, disableOnInit: true });
    const effective = owned.db as typeof owned.db & Partial<Pick<SQLiteAdapter, 'clientConfig' | 'push'>>;
    const ownsDatabase = () => {
      if (!ownsDirectory()) return false;
      const current = lstatSync(path, { throwIfNoEntry: false });
      return current?.isFile() && current.nlink === 1 && current.dev === migrated.dev && current.ino === migrated.ino;
    };
    assert.ok(effective.clientConfig?.url === target && effective.push === false &&
      !effective.client && effective.connect && ownsDatabase(), 'Effective target is not the owned SQLite database');
    await effective.connect();
    return await run({ payload: owned, target,
      read: (headers, selection, contacts) => readConnected(owned, headers, selection, contacts),
      businessRows: () => {
        assert.ok(ownsDatabase(), 'Audit target is not the owned SQLite database');
        return auditRows(target);
      },
    });
  } finally {
    try { if (owned.db) await owned.destroy(); }
    finally {
      for (const [key, value] of previous) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      if (ownsDirectory()) await rm(directory, { recursive: true, force: true });
    }
  }
}

/** Independent audit connection; rows are never sent to the solver or printed. */
async function auditRows(target: string) {
  const tables = ['publications', 'plan_revisions', 'plan_revisions_rels', 'plan_approvals',
    'workforce_plan_versions', 'workforce_publications'] as const;
  const client = createClient({ url: target });
  try {
    const [{ rows: recipes }, { rows: plans }, { rows: links }, { rows: approvals }, { rows: schedules }, { rows: publications }] =
      await Promise.all(tables.map(table => client.execute(`SELECT * FROM ${table} ORDER BY id`)));
    return { recipes, plans, links, approvals, schedules, publications };
  } finally { client.close(); }
}

async function selectedPlan(payload: Payload, user: NonNullable<PayloadRequest['user']>, pin: Selection['plan'], contacts: readonly ProductContact[]) {
  const history = await readPlan(payload, user, pin.planKey);
  const row = history.revisions.find(row => row.planKey === pin.planKey && row.id === pin.id && row.version === pin.version);
  assert.ok(row);
  const { horizon, process, laborPolicy } = getSchedulerFixture('basic')!;
  assert.ok(row.body.items.length === contacts.length && new Set(row.body.items.map(item => item.id)).size === contacts.length);
  const publications = [];
  for (const item of row.body.items) {
    const contact = contacts.find(candidate => candidate.itemId === item.id);
    const bake = process.operations.find(operation => operation.itemId === item.id && operation.bake)?.bake;
    assert.ok(contact && contact.id === item.publicationId && contact.versionKey === item.versionKey &&
      bake?.loads.reduce((total, load) => total + load, 0) === item.quantity);
    const actual = await payload.findByID({ collection: 'publications', id: item.publicationId, user, overrideAccess: false, depth: 0 });
    assert.ok(actual.id === item.publicationId && actual.versionKey === item.versionKey);
    publications.push({ id: actual.id, versionKey: actual.versionKey });
  }
  const approval = history.approvals.find(receipt => receipt.revisionId === pin.id);
  const lifecycle: Lifecycle['plan'] = {
    status: history.current?.revisionId === pin.id ? 'current_approved' : approval ? 'historical_approved' : 'draft_variant',
    selectedApprovalId: approval?.id ?? null,
    current: history.current && { id: history.current.id, revisionId: history.current.revisionId },
  };
  return { row, publications, lifecycle, horizon, process, laborPolicy };
}

async function selectedWorkforce(payload: Payload, user: NonNullable<PayloadRequest['user']>, pin: Selection['workforce']) {
  const { selected: row, current, official } = await readWorkforce(payload, user, pin.scheduleKey, pin.id);
  assert.ok(row && row.scheduleKey === pin.scheduleKey && row.id === pin.id && row.version === pin.version);
  const expectedWorkers = pin.version === 1 ? ['baker-a'] : ['baker-a', 'baker-b'];
  assert.ok((pin.version === 1 || pin.version === 2) && row.body.input.workers.length === expectedWorkers.length &&
    expectedWorkers.every(id => row.body.input.workers.some(worker => worker.id === id)));
  // Exact authorized receipt queries do not infer historical publication from a page.
  const access = { collection: 'workforce-publications' as const, user, overrideAccess: false as const, depth: 0, limit: 1 };
  const { docs: [published] } = await payload.find({ ...access, where: { scheduleKey: { equals: pin.scheduleKey }, publishedVersion: { equals: row.id } } });
  const cancelled = published && (await payload.find({ ...access, where: { scheduleKey: { equals: pin.scheduleKey },
    revision: { equals: row.id }, cancelledPublication: { equals: published.id } } })).docs[0];
  const lifecycle: Lifecycle['workforce'] = {
    status: official?.id === row.id ? 'official' : cancelled ? 'historical_cancelled' : published ? 'historical_published' : 'draft_variant',
    selectedPublicationId: published?.id ?? null, selectedCancellationId: cancelled?.id ?? null, officialRevisionId: official?.id ?? null,
    current: current && { id: current.id, revisionId: current.revisionId, kind: current.kind },
  };
  return { row, lifecycle };
}

async function readConnected(payload: Payload, headers: Headers, selection: Selection, contacts: readonly ProductContact[]): Promise<ConnectedRead> {
  let code: FailureCode = 'authentication';
  try {
    const { user } = await payload.auth({ headers });
    if (!user) return { ok: false, code };
    code = 'plan_source';
    const plan = await selectedPlan(payload, user, selection.plan, contacts);
    code = 'workforce_source';
    const workforce = await selectedWorkforce(payload, user, selection.workforce);
    code = 'projection';
    // Neither snapshot is projected into the compiler contact until both reads pass.
    const planBody = plan.row.body;
    const { schemaVersion, input, shifts } = workforce.row.body;
    const fixture: SchedulerFixture = {
      id: 'connected-basic', version: 1, schemaVersion: 1, horizon: plan.horizon, selection,
      planHistory: [{
        ...selection.plan,
        body: {
          schemaVersion: planBody.schemaVersion,
          items: planBody.items.map(({ id, publicationId, versionKey, quantity, deadline }) =>
            ({ id, publicationId, versionKey, quantity, deadline })),
        },
      }],
      workforceHistory: [{
        ...selection.workforce,
        body: {
          schemaVersion,
          input: {
            zone: input.zone,
            workers: input.workers.map(({ id, skills, availability }) => ({
              id,
              skills: skills.map(({ id, state }) => ({ id, state })),
              availability: {
                known: availability.known,
                intervals: availability.intervals.map(({ start, end }) => ({ start, end })),
              },
            })),
          },
          shifts: shifts.map(({ id, workerId, startAt, endAt, breaks }) => ({
            id, workerId, startAt, endAt,
            breaks: breaks.map(({ id, payment, startAt, endAt }) => ({ id, payment, startAt, endAt })),
          })),
        },
      }],
      publications: plan.publications, process: { ...plan.process, publications: plan.publications },
      laborPolicy: { source: { id: 'connected-synthetic-rest-and-extra', version: selection.workforce.version }, workforce: selection.workforce,
        workers: [...plan.laborPolicy.workers, ...(selection.workforce.version === 2 ? [{ workerId: 'baker-b', rest: [], extra: [] }] : [])] },
    };
    return { ok: true, fixture, lifecycle: { plan: plan.lifecycle, workforce: workforce.lifecycle } };
  } catch {
    return { ok: false, code };
  }
}
