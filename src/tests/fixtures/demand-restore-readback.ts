import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPayload } from 'payload';
import config from '@/payload.config';
import { readDemandRecommendation, type DemandRecommendationDetail, type DemandRevision, type DemandCorrectionBody } from '@/features/demand-history/recommendation.service';

const expected: { ownerId: number; view: DemandRecommendationDetail; second: DemandRevision<DemandCorrectionBody>; rowCount: number }
  = JSON.parse(await readFile(process.argv[2], 'utf8'));
const payload = await getPayload({ config });
try {
  const owner = await payload.findByID({ collection: 'users', id: expected.ownerId });
  const { recommendationKey } = expected.view.original;
  assert.deepEqual(await readDemandRecommendation(payload, owner, recommendationKey, expected.view.selected?.id), expected.view);
  assert.deepEqual((await readDemandRecommendation(payload, owner, recommendationKey, expected.second.id)).selected, expected.second);
  assert.equal((await payload.count({ collection: 'demand-recommendations' })).totalDocs, expected.rowCount);
} finally { await payload.destroy(); }
