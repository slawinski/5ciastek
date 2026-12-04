import { expect, it } from 'vitest';
import { rawDraftSchema } from './schema';
import { b2bFixture } from '@/tests/fixtures/b2b-orders';

it('keeps bounded incomplete and invalid business fields editable, not verified', () => {
  const draft = b2bFixture();
  draft.items[0].quantity = '-1'; draft.items[0].basis = ''; draft.agreement.validFrom = '';
  expect(rawDraftSchema.parse(draft).items[0].quantity).toBe('-1');
  expect(rawDraftSchema.safeParse({ ...draft, actor: 'forged' }).success).toBe(false);
});
it('bounds all fields, item counts, UTF-8 excerpt and the whole normalized draft', () => {
  const draft = b2bFixture();
  for (const bad of [
    { ...draft, items: Array.from({ length: 101 }, () => draft.items[0]) },
    { ...draft, source: { ...draft.source, excerpt: 'ą'.repeat(8193) } },
    { ...draft, customer: { ...draft.customer, name: 'x'.repeat(201) } },
    { ...draft, items: Array.from({ length: 100 }, () => ({ ...draft.items[0], id: 'ą'.repeat(128), contractRowId: 'ą'.repeat(128), sku: 'ą'.repeat(128), currency: 'ą'.repeat(128) })), agreement: { ...draft.agreement, rows: Array.from({ length: 100 }, () => ({ ...draft.agreement.rows[0], id: 'ą'.repeat(128), sku: 'ą'.repeat(128), currency: 'ą'.repeat(128), aggregation: 'ą'.repeat(128), gramsPerPiece: { grams: '1', sourceReference: 'ą'.repeat(128), sourceVersion: 'ą'.repeat(128) } })) }, source: { ...draft.source, excerpt: 'ą'.repeat(8192) } },
  ]) expect(rawDraftSchema.safeParse(bad).success).toBe(false);
  draft.customer.name = '  Syntetyczny K  ';
  expect(rawDraftSchema.parse(draft).customer.name).toBe('Syntetyczny K');
});
