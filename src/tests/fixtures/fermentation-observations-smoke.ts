import assert from 'node:assert/strict';
import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const target = process.env.DATABASE_URI;
assert.ok(target && target.startsWith('file:///') && target === process.env.CONFIRM_DATABASE_URI && !/[?#]/.test(target), 'Confirm the FER smoke target');
const path = fileURLToPath(target);
const directory = dirname(path);
assert.ok(basename(path) === 'source.db' && /^5ciastek-fer-smoke-[A-Za-z0-9]+$/.test(basename(directory)));
assert.equal(dirname(await realpath(directory)), await realpath(tmpdir()));
assert.equal((await lstat(directory)).mode & 0o777, 0o700);
assert.ok((await lstat(path)).isFile());
const password = process.env.FER_SMOKE_PASSWORD;
assert.ok(password && /^[a-f0-9]{48}$/.test(password));

// Load Payload only after refusing non-disposable targets.
const { getPayload } = await import('payload');
const payload = await getPayload({ config: (await import('@/payload.config')).default });
try {
  assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
  for (const [name, role] of [['administrator', 'administrator'], ['baker', 'baker'], ['other', 'baker'], ['editor', 'editor']] as const) {
    await payload.create({ collection: 'users', data: { email: `${name}@example.invalid`, role, password } });
  }
} finally { await payload.destroy(); }
