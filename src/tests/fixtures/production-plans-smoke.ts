import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPayload, jwtSign } from 'payload';
import config from '@/payload.config';
import { readPlan } from '@/features/production-plans/service';
import { createClient } from '@libsql/client';

assert.match(process.env.DATABASE_URI ?? '', /\/5ciastek-plans-(?:test|smoke)-[^/]+\/(?:smoke|restored)\.db$/);
const payload = await getPayload({ config });
try {
  if (process.env.PLANS_FIXTURE_MODE === 'users') {
    assert.ok(process.env.SMOKE_PASSWORD && process.env.SMOKE_PASSWORD.length >= 32);
    assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
    for (const role of ['administrator', 'editor', 'baker'] as const) await payload.create({ collection: 'users', data: { email: `${role}@example.invalid`, role, password: process.env.SMOKE_PASSWORD! } });
    const login = await payload.login({ collection: 'users', data: { email: 'administrator@example.invalid', password: process.env.SMOKE_PASSWORD! } });
    assert.ok(login.token);
    const fieldsToSign = JSON.parse(Buffer.from(login.token.split('.')[1], 'base64url').toString());
    const expired = await jwtSign({ fieldsToSign, secret: payload.secret, tokenExpiration: -60 });
    await writeFile(join(dirname(fileURLToPath(process.env.DATABASE_URI!)), 'expired-token'), expired.token, { mode: 0o600 });
  } else {
    assert.match(process.env.PLANS_EXPECTED ?? '', /\/5ciastek-plans-(?:test|smoke)-[^/]+\/expected\.json$/);
    const expected = JSON.parse(await readFile(process.env.PLANS_EXPECTED!, 'utf8'));
    const admin = (await payload.find({ collection: 'users', where: { email: { equals: expected.email } } })).docs[0]; assert.ok(admin);
    assert.deepEqual(await readPlan(payload, admin, expected.planKey), expected.plan);
    const client = createClient({ url: process.env.DATABASE_URI! });
    try {
      for (const table of ['publications', 'scenario_revisions', 'scenario_runs', 'scenario_comparisons']) assert.deepEqual((await client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows, expected.legacy[table]);
      assert.deepEqual((await client.execute('PRAGMA foreign_key_check')).rows, []);
    } finally { client.close(); }
    console.log('PASS: independent-process restored PLN bodies/current/history and legacy publications/scenario/comparison readback');
  }
} finally { await payload.destroy(); }
