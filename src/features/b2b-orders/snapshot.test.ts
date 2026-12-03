import { expect, it } from 'vitest';
import { freezeVerification, encodeSnapshot, verificationSnapshotSchema } from './snapshot';
import { b2bFixture, b2bNow, b2bPublications } from '@/tests/fixtures/b2b-orders';

it('freezes reproducible exact JSON with raw, normalized and frozen publication evidence', () => {
  const draft = b2bFixture(); draft.items[0].quantity = '999999999999999999999999';
  const snapshot = freezeVerification(draft, b2bPublications, b2bNow);
  const json = encodeSnapshot(snapshot);
  expect(verificationSnapshotSchema.parse(JSON.parse(json))).toEqual(snapshot);
  expect(snapshot.commercial.normalized?.items[0].quantity).toBe('999999999999999999999999');
  expect(snapshot.commercial.normalized?.items[0].unitPriceGrosz).toBe('800');
  expect(encodeSnapshot(freezeVerification(draft, b2bPublications, b2bNow))).toBe(json);
  draft.customer.name = 'Zmieniony'; expect(snapshot.input.customer.name).toBe('Syntetyczny K');
  for (const changed of [draft, { ...b2bFixture(), agreement: { ...b2bFixture().agreement, version: 'v2' } }, { ...b2bFixture(), deadline: { ...draft.deadline, local: '2026-12-04T07:00:00' } }]) {
    expect(freezeVerification(changed, b2bPublications, b2bNow).inputDigest).not.toBe(freezeVerification(b2bFixture(), b2bPublications, b2bNow).inputDigest);
  }
  const invalid = b2bFixture(); invalid.items[0].quantity = '-1';
  expect(freezeVerification(invalid, b2bPublications, b2bNow).input.items[0].quantity).toBe('-1');
});
it('pins publication names/versions and large grosz, separately from later source changes', () => {
  const draft = b2bFixture(); draft.items[0].unitPricePLN = '9999999999999999999999.99'; draft.agreement.rows[0].unitPricePLN = draft.items[0].unitPricePLN;
  const sources = { status: 'read' as const, publications: [{ id: 1, name: 'Frozen A', versionKey: 'A:1' }] };
  const snapshot = freezeVerification(draft, sources, b2bNow);
  expect(snapshot.commercial.normalized?.items[0].unitPriceGrosz).toBe('999999999999999999999999');
  sources.publications[0].name = 'Renamed'; sources.publications[0].versionKey = 'A:2';
  expect(snapshot.commercial.normalized?.items[0].publication).toEqual({ id: 1, name: 'Frozen A', versionKey: 'A:1' });
  expect(freezeVerification(draft, sources, b2bNow).inputDigest).not.toBe(snapshot.inputDigest);
  expect(JSON.parse(encodeSnapshot(snapshot))).toEqual(snapshot);
});
