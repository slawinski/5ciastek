import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { APIError, createLocalReq, getPayload } from 'payload';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import sharp from 'sharp';
import { down, up } from '@/migrations/20261207_111857_fermentation_observations';

const occurredAt = { local: '2026-12-07T08:00:00', zone: 'Europe/Warsaw', offset: '+01:00' };
const source = { kind: 'manual', reference: 'Syntetyczny notatnik' } as const;
const status = (code: number) => (error: unknown) => error instanceof APIError && error.status === code;

test('isolated FER storage, access and migrations', async t => {
  const directory = await mkdtemp(join(tmpdir(), '5ciastek-fer-test-'));
  process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
  process.env.DATABASE_URI = `file:${join(directory, 'source.db')}`;
  try {
    const migrated = spawnSync(process.execPath, ['scripts/migrate.mjs'], { env: { ...process.env, CONFIRM_DATABASE_URI: process.env.DATABASE_URI }, encoding: 'utf8' });
    assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
    const payload = await getPayload({ config: (await import('@/payload.config')).default });
    const client = createClient({ url: process.env.DATABASE_URI });
    try {
      const password = randomBytes(24).toString('hex');
      const createUser = (role: 'administrator' | 'baker' | 'editor') => payload.create({ collection: 'users', data: {
        role, email: `${randomUUID()}@example.invalid`, password,
      } });
      const admin = await createUser('administrator');
      const baker = await createUser('baker');
      const editorial = { user: admin, overrideAccess: false } as const;
      const flour = await payload.create({ collection: 'ingredients', ...editorial, data: { name: 'Mąka żytnia', kind: 'flour', flourType: 'żytnia' } });
      const recipe = await payload.create({ collection: 'recipes', ...editorial, data: { name: 'Razowy v1', audience: 'bakers', yield: 5,
        description: 'Syntetyczny wypiek', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
      const [v1] = (await payload.find({ collection: 'publications', ...editorial, depth: 0 })).docs;
      const { saveObservation, readObservation, listObservations, saveObservationPhoto } = await import('@/features/fermentation-observations/service');
      const command = { kind: 'create', requestKey: randomUUID(), publicationId: v1.id, context: { kind: 'context', occurredAt, source,
        hydration: { value: '80.00', unit: '%', basis: 'masa mąki', source } } } as const;
      const first = await saveObservation(payload, baker, { command });
      await payload.update({ collection: 'ingredients', id: flour.id, ...editorial, data: { name: 'Zmieniona mąka' } });
      await payload.update({ collection: 'recipes', id: recipe.id, ...editorial, data: { name: 'Razowy v2', publishNow: true } });
      for (const options of [{}, { revisionId: first.revisionId }]) {
        const dossier = await readObservation(payload, baker, first.batchId, options);
        assert.equal(dossier.publication.versionKey, v1.versionKey);
        assert.equal(dossier.publication.name, 'Razowy v1');
        assert.deepEqual(dossier.publication.ingredients.map(row => [row.name, row.grams]), [['Mąka żytnia', '500.000']]);
        assert.deepEqual(dossier.context.fact.hydration, { value: '80', unit: '%', basis: 'masa mąki', source });
      }
      const { batchId } = first;
      const other = await createUser('baker');
      const editor = await createUser('editor');
      const tagged = { occurredAt, source };
      const result = { kind: 'result', ...tagged, elapsedMinutes: '240' } as const;
      const appendResult = { batchId, command: { kind: 'append', requestKey: randomUUID(), expectedRevision: 1, fact: result } } as const;
      const assessment = (resultId: string, text: string) => ({ kind: 'assessment', ...tagged, resultId,
        judgment: { kind: 'description', text } } as const);
      const collection = 'fermentation-observations' as const;

      await t.test('fresh actor and REC visibility govern creation, list, exact read and retry', async () => {
        const privateRecipe = await payload.create({ collection: 'recipes', ...editorial, data: { name: 'Prywatna', audience: 'editors', yield: 5,
          description: 'Syntetyczne', process: [{ instruction: 'Wypiek' }], ingredients: [{ ingredient: flour.id, mass: '500' }], publishNow: true } });
        const [hidden] = (await payload.find({ collection: 'publications', ...editorial, where: { recipe: { equals: privateRecipe.id } } })).docs;
        // The second unpublished recipe has an ID distinct from all publication IDs.
        const draftData = { name: 'Szkic', audience: 'bakers' } as const;
        await payload.create({ collection: 'recipes', ...editorial, data: draftData });
        const draft = await payload.create({ collection: 'recipes', ...editorial, data: draftData });
        for (const publicationId of [draft.id, hidden.id]) {
          await assert.rejects(saveObservation(payload, baker, { command: { ...command, requestKey: randomUUID(), publicationId } }), status(404));
        }
        assert.deepEqual(await listObservations(payload, other), { batches: [], nextCursor: null });
        await assert.rejects(readObservation(payload, other, batchId), status(404));
        await assert.rejects(saveObservation(payload, other, { batchId, command: { kind: 'correct', requestKey: randomUUID(),
          expectedRevision: 1, factId: first.factId, reason: 'Inny właściciel', after: command.context } }), status(404));
        assert.equal((await readObservation(payload, admin, batchId)).ownerId, baker.id);
        assert.equal((await listObservations(payload, admin)).batches[0].batchId, batchId);
        for (const actor of [admin, editor, null]) await assert.rejects(saveObservation(payload, actor, appendResult), status(403));
        for (const actor of [editor, null]) {
          await assert.rejects(listObservations(payload, actor), status(403));
          await assert.rejects(readObservation(payload, actor, batchId), status(403));
        }
        const denyStored = async (denied: number) => {
          for (const revisionId of [undefined, first.revisionId]) await assert.rejects(readObservation(payload, baker, batchId, { revisionId }), status(denied));
          await assert.rejects(saveObservation(payload, baker, { command }), status(denied));
          await assert.rejects(saveObservation(payload, baker, appendResult), status(denied));
        };
        await payload.update({ collection: 'users', id: baker.id, ...editorial, data: { role: 'editor' } });
        try {
          await assert.rejects(listObservations(payload, baker), status(403));
          await denyStored(403);
        } finally { await payload.update({ collection: 'users', id: baker.id, ...editorial, data: { role: 'baker' } }); }
        // REC publications are immutable through Payload; simulate a visibility change at storage.
        const audience = (value: string) => client.execute({ sql: 'UPDATE publications SET audience = ? WHERE id = ?', args: [value, v1.id] });
        await audience('editors');
        try {
          assert.deepEqual(await listObservations(payload, baker), { batches: [], nextCursor: null });
          await denyStored(404);
          assert.equal((await readObservation(payload, admin, batchId)).publication.versionKey, v1.versionKey);
        } finally { await audience('bakers'); }
      });

      await t.test('one winning save per head, rollback after INSERT, and exact normalized retry', async () => {
        const hooks = payload.collections[collection].config.hooks!.afterChange ??= [];
        hooks.push(() => { throw new Error('injected after INSERT'); });
        try { await assert.rejects(saveObservation(payload, baker, appendResult), status(503)); } finally { hooks.pop(); }
        assert.deepEqual((await client.execute('SELECT revision, request_key FROM fermentation_observations')).rows.map(row => [row.revision, row.request_key]), [[1, command.requestKey]]);
        assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);
        const competing = { ...appendResult, command: { ...appendResult.command, requestKey: randomUUID() } };
        const race = await Promise.allSettled([saveObservation(payload, baker, appendResult), saveObservation(payload, baker, competing)]);
        assert.equal(race.filter(outcome => outcome.status === 'fulfilled').length, 1);
        const loser = race.find(outcome => outcome.status === 'rejected');
        assert.ok(loser && status(409)(loser.reason));
        const winnerInput = race[0].status === 'fulfilled' ? appendResult : competing;
        const saved = await saveObservation(payload, baker, winnerInput);
        assert.equal(saved.revision, 2);
        const assessed = { batchId, command: { kind: 'append', requestKey: randomUUID(), expectedRevision: 2,
          fact: assessment(saved.factId, 'Pierwotna ocena') } } as const;
        const old = await saveObservation(payload, baker, assessed);
        assert.deepEqual(await saveObservation(payload, baker, { ...winnerInput, command: { ...winnerInput.command,
          fact: { ...result, elapsedMinutes: '240.00' } } }), saved);
        await assert.rejects(saveObservation(payload, baker, { ...winnerInput, command: { ...winnerInput.command,
          fact: { ...result, elapsedMinutes: '241' } } }), status(409));
        await assert.rejects(saveObservation(payload, baker, { batchId, command: { ...assessed.command,
          requestKey: randomUUID(), expectedRevision: 3, fact: assessment(saved.factId, 'Podmiana') } }), status(409));
        const correction = { batchId, command: { kind: 'correct', requestKey: randomUUID(), expectedRevision: 3,
          factId: old.factId, reason: 'Odczyt notatki', after: assessment(saved.factId, 'Poprawiona ocena') } } as const;
        const tampered = { ...correction, command: { ...correction.command, actorId: other.id } };
        await assert.rejects(saveObservation(payload, baker, tampered), status(400));
        const corrected = await saveObservation(payload, baker, correction);
        await assert.rejects(saveObservation(payload, baker, { ...correction, command: { ...correction.command, requestKey: randomUUID() } }), status(409));
        const current = await readObservation(payload, baker, batchId);
        const pinned = await readObservation(payload, baker, batchId, { revisionId: old.revisionId });
        assert.equal(current.head.revisionId, corrected.revisionId);
        assert.equal(pinned.head.revisionId, old.revisionId);
        assert.deepEqual(pinned.results[0].assessment?.fact.judgment, { kind: 'description', text: 'Pierwotna ocena' });
        assert.deepEqual(current.results[0].assessment?.fact.judgment, { kind: 'description', text: 'Poprawiona ocena' });
        assert.equal(current.results[0].assessment?.updated.actorId, baker.id);
        assert.equal(current.results[0].assessment?.updated.recordedAt, corrected.recordedAt);
        assert.ok(current.head.kind === 'correct' && pinned.head.kind === 'append');
        assert.deepEqual(current.head.before, pinned.head.fact);
        assert.deepEqual(current.head.after, current.results[0].assessment?.fact);
        assert.equal(current.head.reason, 'Odczyt notatki');
        assert.deepEqual(current.audit.entries.map(row => row.revision), [4, 3, 2, 1]);
      });

      await t.test('generic collection access, bypass mutations and account deletion are denied', async () => {
        const photo = 'fermentation-photos' as const;
        const lookup = (await client.execute('SELECT id FROM fermentation_observations ORDER BY revision LIMIT 1')).rows[0];
        const id = Number(lookup.id);
        for (const user of [baker, other, admin, editor, null]) {
          for (const target of [collection, photo]) {
            await assert.rejects(payload.find({ collection: target, user, overrideAccess: false }), status(403));
            await assert.rejects(payload.findByID({ collection: target, id, user, overrideAccess: false }), status(403));
          }
        }
        for (const target of [collection, photo]) {
          await assert.rejects(payload.find({ collection: target, user: admin, overrideAccess: true }), status(403));
          await assert.rejects(payload.findByID({ collection: target, id, user: admin, overrideAccess: true }), status(403));
        }
        const fake = await createLocalReq({ user: baker, context: { fermentation: { actorId: baker.id } } }, payload);
        const transactionId = await payload.db.beginTransaction();
        assert.ok(transactionId);
        fake.transactionID = transactionId;
        try {
          await assert.rejects(payload.find({ collection, req: fake, overrideAccess: false }), status(403));
          await assert.rejects(payload.create({ collection, req: fake, overrideAccess: true, data: { batchId, revisionId: randomUUID(),
            revision: 5, actor: other.id, publication: v1.id, requestKey: randomUUID(), fingerprint: '0'.repeat(64), schemaVersion: 1, body: {} } }), status(403));
        } finally { await payload.db.rollbackTransaction(transactionId); }
        const where = { id: { equals: id } };
        for (const overrideAccess of [false, true]) {
          const args = { collection, user: admin, overrideAccess };
          await assert.rejects(payload.update({ ...args, id, data: {} }), status(403));
          await assert.rejects(payload.delete({ ...args, id }), status(403));
          await assert.rejects(payload.update({ ...args, where, data: {} }), status(403));
          await assert.rejects(payload.delete({ ...args, where }), status(403));
          await assert.rejects(payload.create({ ...args, collection: photo, data: { batchId, photoId: randomUUID(),
            introducedBy: id, digest: '0'.repeat(64), width: 1, height: 1, jpegBase64: 'AAAA' } }), status(403));
        }
        await assert.rejects(payload.delete({ collection: 'users', id: baker.id, ...editorial }), /historią fermentacji/);
        const bulk = await payload.delete({ collection: 'users', ...editorial, where: { id: { equals: baker.id } } });
        assert.equal(bulk.docs.length, 0);
        assert.match(bulk.errors[0].message, /historią fermentacji/);
        assert.equal((await readObservation(payload, baker, batchId)).ownerId, baker.id);
      });

      await t.test('exact pins, visible-only list pagination and invalid chain fail closed', async () => {
        const second = await saveObservation(payload, baker, { command: { ...command, requestKey: randomUUID() } });
        await saveObservation(payload, other, { command }); // The same key is independent across actors.
        const page = await listObservations(payload, baker, { limit: 1 });
        assert.ok(page.nextCursor);
        const last = await listObservations(payload, baker, { after: page.nextCursor, limit: 1 });
        assert.equal(last.nextCursor, null);
        assert.deepEqual([...page.batches, ...last.batches].map(batch => batch.batchId).sort(), [batchId, second.batchId].sort());
        for (const revisionId of [randomUUID(), second.revisionId]) await assert.rejects(readObservation(payload, baker, batchId, { revisionId }), status(404));
        const { head } = await readObservation(payload, baker, batchId);
        const update = (body: object) => client.execute({ sql: 'UPDATE fermentation_observations SET body = ? WHERE revision_id = ?', args: [JSON.stringify(body), head.revisionId] });
        try {
          for (const corrupt of [{ ...head, factId: 'missing-target' }, { ...head, previousRevisionId: randomUUID() }, { schemaVersion: 999 }]) {
            await update(corrupt);
            await assert.rejects(readObservation(payload, baker, batchId), status(404));
            await assert.rejects(readObservation(payload, baker, batchId, { revisionId: head.revisionId }), status(404));
            assert.equal((await readObservation(payload, baker, batchId, { revisionId: first.revisionId })).head.revision, 1);
          }
        } finally { await update(head); }
      });

      await t.test('photo commit, digest replay, historic GET and generic access denials', async () => {
        const { GET } = await import('@/app/(app)/fermentation-observations/[batchKey]/photos/[photoId]/route');
        const photos = 'fermentation-photos' as const;
        const original = await readObservation(payload, baker, batchId);
        const image = (background: string) => sharp({ create: { width: 40, height: 20, channels: 3, background } });
        const jpeg = await image('#d7a464').withMetadata({ orientation: 6 }).jpeg().toBuffer();
        const samePixels = await image('#d7a464').withMetadata({ orientation: 6, density: 144 }).jpeg().toBuffer();
        const png = await image('#926032').png().toBuffer();
        const fact = { kind: 'photo', ...tagged, resultId: original.results[0].id } as const;
        const input = { batchId, file: new File([jpeg], 'private-filename.png', { type: 'image/png' }),
          command: { kind: 'append', requestKey: randomUUID(), expectedRevision: original.head.revision, fact } } as const;
        const counts = async () => (await client.execute('SELECT (SELECT COUNT(*) FROM fermentation_observations) AS revisions, (SELECT COUNT(*) FROM fermentation_photos) AS photos')).rows[0];
        const before = await counts();
        const audience = (value: string) => client.execute({ sql: 'UPDATE publications SET audience = ? WHERE id = ?', args: [value, v1.id] });
        for (const actor of [other, admin, editor, null]) {
          await assert.rejects(saveObservationPhoto(payload, actor, { ...input, file: new File(['invalid'], 'invalid.jpg') }), status(actor === other ? 404 : 403));
        }
        for (const file of [new File(['invalid'], 'invalid.jpg'), new File([Buffer.alloc(6 * 1024 * 1024 + 1)], 'big.png')]) {
          await assert.rejects(saveObservationPhoto(payload, baker, { ...input, file }), status(400));
        }
        const suppliedId = { ...input, command: { ...input.command, fact: { ...fact, photoId: randomUUID() } } };
        await assert.rejects(saveObservationPhoto(payload, baker, suppliedId), status(400));
        await assert.rejects(saveObservation(payload, baker, { batchId, command: suppliedId.command }), status(400));
        assert.deepEqual(await counts(), before);

        class FileWithRevocation extends File {
          override async arrayBuffer() {
            await audience('editors');
            return super.arrayBuffer();
          }
        }
        try {
          await assert.rejects(saveObservationPhoto(payload, baker, { ...input, file: new FileWithRevocation([jpeg], 'crumb.jpg') }), status(404));
        } finally { await audience('bakers'); }
        assert.deepEqual(await counts(), before);

        const hooks = payload.collections[photos].config.hooks!.afterChange ??= [];
        let photoInserted = false;
        hooks.push(() => { photoInserted = true; throw new Error('injected after photo INSERT'); });
        try { await assert.rejects(saveObservationPhoto(payload, baker, input), status(503)); } finally { hooks.pop(); }
        assert.equal(photoInserted, true);
        assert.deepEqual(await counts(), before);
        assert.equal(Object.keys(payload.db.sessions ?? {}).length, 0);

        const saved = await saveObservationPhoto(payload, baker, input);
        const pinned = await readObservation(payload, baker, batchId, { revisionId: saved.revisionId });
        const oldId = pinned.results[0].photo?.fact.photoId;
        assert.ok(oldId);
        assert.equal((await readObservation(payload, baker, batchId, { revisionId: original.head.revisionId })).results[0].photo, undefined);
        assert.deepEqual(await saveObservationPhoto(payload, baker, { ...input, file: new File([jpeg], 'renamed.jpg') }), saved);
        assert.notDeepEqual(jpeg, samePixels);
        const { normalizePhoto } = await import('@/features/fermentation-observations/photo');
        assert.deepEqual(await normalizePhoto(jpeg), await normalizePhoto(samePixels));
        await assert.rejects(saveObservationPhoto(payload, baker, { ...input, file: new File([samePixels], 'changed.jpg') }), status(409));
        const correction = await saveObservationPhoto(payload, baker, { batchId, file: new File([png], 'replacement.png'),
          command: { kind: 'correct', requestKey: randomUUID(), expectedRevision: saved.revision, factId: saved.factId, reason: 'Właściwe zdjęcie', after: fact } });
        assert.deepEqual(await saveObservationPhoto(payload, baker, input), saved);
        const dossier = await readObservation(payload, baker, batchId);
        const newId = dossier.results[0].photo?.fact.photoId;
        assert.ok(newId && newId !== oldId);
        assert.equal(dossier.head.revisionId, correction.revisionId);
        assert.equal((await counts()).photos, 2);

        const cookies = await Promise.all([baker, admin, other, editor].map(async user => {
          const login = await payload.login({ collection: 'users', data: { email: user.email, password } });
          assert.ok(login.token);
          return `payload-token=${login.token}`;
        }));
        const get = (cookie?: string, photoId = oldId, batchKey = batchId) => GET(new Request(`http://localhost/fermentation-observations/${batchKey}/photos/${photoId}`,
          { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({ batchKey, photoId }) });
        const read = async (cookie: string, photoId: string) => {
          const response = await get(cookie, photoId);
          assert.equal(response.status, 200);
          assert.equal(response.headers.get('cache-control'), 'private, no-store');
          assert.equal(response.headers.get('content-type'), 'image/jpeg');
          assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
          assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
          const stored = (await client.execute({ sql: 'SELECT id, jpeg_base64 FROM fermentation_photos WHERE photo_id = ?', args: [photoId] })).rows[0];
          const bytes = Buffer.from(await response.arrayBuffer());
          assert.equal(bytes.toString('base64'), stored.jpeg_base64);
          for (const overrideAccess of [false, true]) await assert.rejects(payload.findByID({ collection: photos,
            id: Number(stored.id), ...editorial, overrideAccess }), status(403));
          assert.ok(!JSON.stringify(dossier).includes(bytes.toString('base64')));
          return sharp(bytes).metadata();
        };
        const oldImage = await read(cookies[0], oldId);
        assert.equal(oldImage.exif, undefined);
        assert.deepEqual([oldImage.width, oldImage.height], [20, 40]);
        const replacement = await read(cookies[1], newId);
        assert.deepEqual([replacement.width, replacement.height], [40, 20]);

        const deny = async (pending: Promise<Response>) => {
          const response = await pending;
          assert.equal(response.status, 404);
          assert.equal(response.headers.get('cache-control'), 'private, no-store');
          assert.equal(response.headers.get('content-type'), null);
          assert.equal(await response.text(), '');
        };
        for (const cookie of [undefined, cookies[2], cookies[3]]) await deny(get(cookie));
        await deny(get(cookies[0], randomUUID()));
        const sibling = await saveObservation(payload, baker, { command: { ...command, requestKey: randomUUID() } });
        await deny(get(cookies[0], oldId, sibling.batchId));
        await audience('editors');
        try {
          await deny(get(cookies[0]));
          await assert.rejects(saveObservationPhoto(payload, baker, input), status(404));
        } finally { await audience('bakers'); }

        // Simulate separately authorized photo retention: no routine CRUD can erase this row.
        await client.execute({ sql: 'DELETE FROM fermentation_photos WHERE photo_id = ?', args: [oldId] });
        await deny(get(cookies[0]));
        assert.equal((await readObservation(payload, baker, batchId, { revisionId: saved.revisionId })).results[0].photo?.fact.photoId, oldId);
      });

      await t.test('registered additive migration and rollback preserve populated legacy schema and rows', async () => {
        const snapshot = async (name: string): Promise<{ tables: Record<string, object> }> => JSON.parse(await readFile(`src/migrations/${name}.json`, 'utf8'));
        const old = await snapshot('20261207_102018_demand_recommendations');
        const next = await snapshot('20261207_111857_fermentation_observations');
        const newTables = ['fermentation_observations', 'fermentation_photos'];
        assert.deepEqual(Object.keys(next.tables).filter(table => !old.tables[table]).sort(), newTables);
        for (const [table, definition] of Object.entries(old.tables)) assert.deepEqual(next.tables[table], definition, table);
        await client.execute('INSERT INTO payload_locked_documents (id) VALUES (1)');
        await client.execute({ sql: 'INSERT INTO payload_locked_documents_rels (parent_id, path, publications_id) VALUES (1, ?, ?)', args: ['document', v1.id] });
        const registered = await client.execute("SELECT name FROM payload_migrations WHERE name = '20261207_111857_fermentation_observations'");
        assert.equal(registered.rows.length, 1);
        const copyPath = join(directory, 'migration-copy.db');
        await client.execute({ sql: 'VACUUM INTO ?', args: [copyPath] });
        const copy = createClient({ url: `file:${copyPath}` });
        try {
          const legacy = () => Promise.all([
            copy.execute("SELECT name, sql FROM sqlite_master WHERE tbl_name NOT LIKE 'fermentation_%' ORDER BY name"),
            ...['users', 'ingredients', 'recipes', 'publications', 'payload_locked_documents_rels'].map(table => copy.execute(`SELECT * FROM ${table} ORDER BY id`)),
          ]).then(results => results.map(({ rows }) => rows));
          const before = await legacy();
          const args = { db: drizzle(copy), payload, req: await createLocalReq({}, payload) };
          await down(args);
          assert.deepEqual(await legacy(), before);
          await up(args);
          assert.deepEqual(await legacy(), before);
          assert.deepEqual((await copy.execute('PRAGMA foreign_key_check')).rows, []);
          for (const table of newTables) assert.equal((await copy.execute(`SELECT COUNT(*) AS n FROM ${table}`)).rows[0].n, 0);
          for (const [index, columns] of [['batchId_revision_idx', ['batch_id', 'revision']], ['actor_requestKey_5_idx', ['actor_id', 'request_key']]] as const) {
            assert.ok((await copy.execute('PRAGMA index_list(fermentation_observations)')).rows.some(row => row.name === index && row.unique === 1));
            assert.deepEqual((await copy.execute(`PRAGMA index_info(${index})`)).rows.map(row => row.name), columns);
          }
        } finally { copy.close(); }
      });
    } finally { client.close(); await payload.destroy(); }
  } finally { await rm(directory, { recursive: true, force: true }); }
});
