import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { observeComparison, readComparison, saveComparison } from '@/features/investment-scenarios/comparison-service';
import { runScenario, saveScenario } from '@/features/investment-scenarios/service';

assert.match(process.env.DATABASE_URI ?? '', /\/5ciastek-scenarios-test-[^/]+\/restored\.db$/);
assert.match(process.env.SCENARIO_EXPECTED ?? '', /\/5ciastek-scenarios-test-[^/]+\/expected\.json$/);
const expected = JSON.parse(await readFile(process.env.SCENARIO_EXPECTED!, 'utf8'));
const payload = await getPayload({ config });
try {
  const admin = (await payload.find({ collection: 'users', where: { email: { equals: 'owner@example.invalid' } } })).docs[0];
  const other = (await payload.find({ collection: 'users', where: { email: { equals: 'other@example.invalid' } } })).docs[0];
  assert.ok(admin); assert.ok(other);
  assert.deepEqual((await payload.find({ collection: 'scenario-revisions', user: admin, overrideAccess: false, depth: 0, sort: 'id', limit: 0 })).docs, expected.revisions);
  assert.deepEqual((await payload.find({ collection: 'scenario-runs', user: admin, overrideAccess: false, depth: 0, sort: 'id', limit: 0 })).docs, expected.runs);
  assert.deepEqual((await payload.find({ collection: 'scenario-comparisons', user: admin, overrideAccess: false, depth: 0, sort: 'id', limit: 0 })).docs, expected.comparisons);
  for (const pinned of expected.pinned) {
    assert.deepEqual(await readComparison(payload, admin, pinned.comparisonKey), pinned);
    await assert.rejects(readComparison(payload, other, pinned.comparisonKey));
    for (const selected of pinned.runs) {
      const run = expected.runs.find((row: { id: number }) => row.id === selected.runId);
      assert.deepEqual(await runScenario(payload, admin, { revisionId: selected.revisionId, requestKey: run.requestKey }), run);
    }
  }
  for (const replay of expected.replay) assert.equal((await saveComparison(payload, admin, replay.command)).id, replay.id);
  assert.equal((await saveScenario(payload, admin, expected.growthSave.command)).id, expected.growthSave.id);
  const observed = await observeComparison(payload, admin, expected.observation);
  assert.equal(observed.status, 'compared');
  assert.equal(observed.delta, '-100.00');
  assert.equal((await payload.find({ collection: 'scenario-comparisons', user: other, overrideAccess: false, depth: 3 })).totalDocs, 0);
  assert.equal((await payload.find({ collection: 'scenario-runs', user: other, overrideAccess: false, depth: 0 })).totalDocs, 1);
  assert.equal((await payload.find({ collection: 'publications', user: admin, overrideAccess: false })).totalDocs, 3);
  console.log('PASS: restored immutable v1/v2/v3 revisions and runs, manifest v1/v2 lineage, replay, observation and owner isolation.');
} finally { await payload.destroy(); }
