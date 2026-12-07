import assert from 'node:assert/strict';
import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';

const target = process.env.DATABASE_URI;
const password = process.env.QUALITY_JOURNAL_SMOKE_PASSWORD;
assert.ok(target && target.startsWith('file:///') && target === process.env.CONFIRM_DATABASE_URI);
assert.ok(password && /^[a-f0-9]{64}$/.test(password));
const path = fileURLToPath(target);
const directory = dirname(path);
assert.ok(pathToFileURL(path).href === target && basename(path) === 'smoke.db');
assert.match(basename(directory), /^5ciastek-quality-journal-[A-Za-z0-9]+$/);
assert.equal(dirname(directory), await realpath(tmpdir()));
const parent = await lstat(directory);
const file = await lstat(path);
assert.ok(parent.isDirectory() && parent.uid === process.getuid?.() && (parent.mode & 0o777) === 0o700);
assert.ok(file.isFile() && file.uid === parent.uid && file.nlink === 1 && file.size === 0);

const { getPayload, readMigrationFiles } = await import('payload');
const payload = await getPayload({ config: (await import('@/payload.config')).default });
const client = createClient({ url: target });
try {
  assert.equal((payload.db as { clientConfig?: { url: string } }).clientConfig?.url, target);
  const migrations = await readMigrationFiles({ payload });
  const qlt = migrations.find(migration => migration.name === '20261207_133919_quality_journal');
  assert.ok(qlt);
  const qltIndex = migrations.indexOf(qlt);
  await payload.db.migrate({ migrations: migrations.slice(0, qltIndex) });
  assert.equal((await client.execute("SELECT name FROM sqlite_master WHERE name = 'quality_journal'")).rows.length, 0);
  const createUser = (name: string, role: 'baker' | 'administrator') => payload.create({ collection: 'users',
    data: { email: `${name}@example.invalid`, role, password } });
  // Users assigns administrator to the first account, regardless of the requested role.
  const viewer = await createUser('viewer', 'administrator');
  const operator = await createUser('operator', 'baker');
  const ungranted = await createUser('ungranted', 'administrator');
  assert.equal(viewer.role, 'administrator');
  assert.equal(operator.role, 'baker');
  assert.equal(ungranted.role, 'administrator');

  const baseline = () => Promise.all([
    client.execute("SELECT name, sql FROM sqlite_master WHERE tbl_name != 'quality_journal' ORDER BY name"),
    client.execute('SELECT * FROM users ORDER BY id'),
  ]).then(results => results.map(({ rows }) => rows));
  const before = await baseline();
  await payload.db.migrate({ migrations: migrations.slice(0, qltIndex + 1) });
  assert.deepEqual(await baseline(), before);
  assert.equal((await client.execute('SELECT COUNT(*) AS n FROM quality_journal')).rows[0].n, 0);
  assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
  // The comparison proves the QLT migration in isolation. Boot the app on the current schema.
  if (qltIndex + 1 < migrations.length) await payload.db.migrate({ migrations });
  console.log(`QLT_SMOKE_GRANTS ${JSON.stringify({ operator: operator.id, viewer: viewer.id })}`);
} finally {
  client.close();
  await payload.destroy();
}
