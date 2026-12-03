import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPayload, jwtSign } from 'payload';
import { createClient } from '@libsql/client';
import config from '@/payload.config';
import { readWorkforce, saveWorkforce } from '@/features/workforce/service';
assert.match(process.env.DATABASE_URI ?? '', /\/5ciastek-wrk-(?:test|smoke)-[^/]+\/(?:source|smoke|restored)\.db$/);
const directory = dirname(fileURLToPath(process.env.DATABASE_URI!)); const payload = await getPayload({ config });
try {
  if (process.env.WORKFORCE_MODE === 'seed') {
    assert.ok(process.env.SMOKE_PASSWORD && process.env.SMOKE_PASSWORD.length >= 32); assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
    for (const role of ['administrator', 'editor', 'baker'] as const) await payload.create({ collection: 'users', data: { email: `${role}@example.invalid`, role, password: process.env.SMOKE_PASSWORD! } });
    const login = await payload.login({ collection: 'users', data: { email: 'administrator@example.invalid', password: process.env.SMOKE_PASSWORD! } }); assert.ok(login.token);
    const fieldsToSign = JSON.parse(Buffer.from(login.token.split('.')[1], 'base64url').toString());
    const expired = await jwtSign({ fieldsToSign, secret: payload.secret, tokenExpiration: -60 }); await writeFile(join(directory, 'expired-token'), expired.token, { mode: 0o600 });
  } else {
    const expected = JSON.parse(await readFile(join(directory, 'expected.json'), 'utf8'));
    const admin = (await payload.find({ collection: 'users', where: { email: { equals: expected.email } } })).docs[0]; assert.ok(admin);
    assert.deepEqual(await readWorkforce(payload, admin, expected.scheduleKey, expected.selectedId), expected.view);
    if (expected.command) assert.deepEqual(await saveWorkforce(payload, admin, expected.command), expected.first);
    const client = createClient({ url: process.env.DATABASE_URI! });
    try { assert.deepEqual((await client.execute('SELECT * FROM workforce_plan_versions ORDER BY id')).rows, expected.rows.versions); assert.deepEqual((await client.execute('SELECT * FROM workforce_publications ORDER BY id')).rows, expected.rows.receipts); if (expected.legacy) for (const table of Object.keys(expected.legacy)) { assert.match(table, /^[a-z_]+$/); assert.deepEqual((await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, expected.legacy[table]); } assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []); } finally { client.close(); }
    console.log('PASS: independent restored workforce bodies, receipt chain and replay');
  }
  if (process.env.WORKFORCE_MODE === 'seed') await writeFile(join(directory, 'ready'), 'synthetic', { mode: 0o600 });
} finally { await payload.destroy(); }
