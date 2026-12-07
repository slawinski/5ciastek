import assert from 'node:assert/strict';
import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const target = process.env.DATABASE_URI;
assert.ok(target && target.startsWith('file:///') && target === process.env.CONFIRM_DATABASE_URI);
const path = fileURLToPath(target);
const directory = dirname(path);
assert.ok(pathToFileURL(path).href === target && basename(path) === 'smoke.db');
assert.ok(/^5ciastek-owner-dashboard-[A-Za-z0-9]+$/.test(basename(directory)));
assert.equal(dirname(directory), await realpath(tmpdir()));
const parent = await lstat(directory);
const file = await lstat(path);
assert.ok(parent.isDirectory() && parent.uid === process.getuid?.() && (parent.mode & 0o777) === 0o700);
assert.ok(file.isFile() && file.uid === parent.uid && file.nlink === 1);
const password = process.env.OWNER_DASHBOARD_SMOKE_PASSWORD;
assert.ok(password && /^[a-f0-9]{64}$/.test(password));

// Only load Payload after checking the explicitly confirmed, owned disposable target.
const { getPayload } = await import('payload');
const payload = await getPayload({ config: (await import('@/payload.config')).default });
try {
  assert.equal((payload.db as { clientConfig?: { url: string } }).clientConfig?.url, target);
  assert.equal((await payload.count({ collection: 'users' })).totalDocs, 0);
  const ids = new Map<string, number>();
  for (const name of ['full', 'restricted', 'unmapped', 'baker'] as const) {
    const user = await payload.create({ collection: 'users', data: {
      email: `${name}@example.invalid`, role: name === 'baker' ? 'baker' : 'administrator', password,
    } });
    ids.set(name, user.id);
  }
  console.log(`AST_SMOKE_GRANTS ${JSON.stringify({ full: ids.get('full'), restricted: ids.get('restricted') })}`);
} finally {
  await payload.destroy();
}
