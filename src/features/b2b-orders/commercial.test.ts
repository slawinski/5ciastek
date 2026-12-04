import { expect, it } from 'vitest';
import { evaluateCommercial } from './commercial';
import { b2bFixture, b2bPublications } from '@/tests/fixtures/b2b-orders';

const paths = (draft: ReturnType<typeof b2bFixture>) => evaluateCommercial(draft, b2bPublications).issues.map(i => i.path.join('.'));
it('AE2 reports B/10/7 independently against selected A/20/8; A/30/8 passes', () => {
  const draft = b2bFixture();
  expect(evaluateCommercial(draft, b2bPublications)).toMatchObject({ status: 'passed', normalized: { items: [{ quantity: '30', unitPriceGrosz: '800', publication: { id: 1, versionKey: 'recipe:1:v1' } }] } });
  Object.assign(draft.items[0], { sku: 'B', quantity: '10', unitPricePLN: '7' });
  expect(paths(draft).sort()).toEqual(['items.0.quantity', 'items.0.sku', 'items.0.unitPricePLN']);
  expect(evaluateCommercial(draft, b2bPublications).normalized).toBeNull();
});
it('does not default absent agreement data and accepts expressly sourced zero', () => {
  for (const field of ['unitPricePLN', 'moq', 'basis', 'unit', 'aggregation'] as const) {
    const draft = b2bFixture(); draft.agreement.rows[0][field] = '';
    expect(paths(draft)).toContain(`agreement.rows.0.${field}`);
  }
  for (const field of ['validFrom', 'validUntil', 'boundary', 'applicability', 'attestation'] as const) {
    const draft = b2bFixture(); draft.agreement[field] = '';
    expect(paths(draft)).toContain(`agreement.${field}`);
  }
  const draft = b2bFixture(); draft.items[0].unitPricePLN = '0'; draft.agreement.rows[0].unitPricePLN = '0';
  expect(evaluateCommercial(draft, b2bPublications).normalized?.items[0].unitPriceGrosz).toBe('0');
  draft.items[0].unitPricePLN = ''; expect(paths(draft)).toContain('items.0.unitPricePLN');
});
it.each(['1.5', '1e3', '1,000', '-1', '0', 'NaN', '1'.repeat(25)])('rejects invalid piece quantity %s without coercion', quantity => {
  const draft = b2bFixture(); draft.items[0].quantity = quantity;
  expect(paths(draft)).toContain('items.0.quantity');
});
it('converts exact 0.001 g increments and rational prices without rounding', () => {
  const draft = b2bFixture();
  Object.assign(draft.agreement.rows[0], { unit: 'kg', unitPricePLN: '8', moq: '0.000001', moqUnit: 'kg' });
  Object.assign(draft.items[0], { quantity: '0.001', unit: 'g', unitPricePLN: '0.00' });
  expect(paths(draft)).toContain('items.0.unitPricePLN'); // 0 is not 0.000008 PLN/g
  draft.agreement.rows[0].unitPricePLN = '0';
  expect(evaluateCommercial(draft, b2bPublications).normalized?.items[0]).toMatchObject({ quantity: '0.000001', unit: 'kg' });
  Object.assign(draft.agreement.rows[0], { unit: 'g', moq: '0.001', moqUnit: 'g' });
  Object.assign(draft.items[0], { quantity: '0.000001', unit: 'kg' });
  expect(evaluateCommercial(draft, b2bPublications).normalized?.items[0].quantity).toBe('0.001');
  for (const [unit, quantity] of [['g', '0.0001'], ['kg', '0.0000001']] as const) {
    Object.assign(draft.items[0], { unit, quantity }); expect(paths(draft)).toContain('items.0.quantity');
  }
});
it('requires a saleable mass source and whole target pieces, not recipe portion mass', () => {
  const draft = b2bFixture(); Object.assign(draft.items[0], { unit: 'kg', quantity: '1', unitPricePLN: '16' }); draft.agreement.rows[0].moq = '1';
  expect(paths(draft)).toContain('items.0.unit');
  draft.agreement.rows[0].gramsPerPiece = { grams: '500', sourceReference: 'spec-A', sourceVersion: 'v1' };
  expect(evaluateCommercial(draft, b2bPublications).normalized?.items[0]).toMatchObject({ quantity: '2', unit: 'piece', unitPriceGrosz: '800' });
  draft.items[0].quantity = '0.75'; expect(paths(draft)).toContain('items.0.quantity');
  draft.agreement.rows[0].gramsPerPiece.sourceReference = ''; expect(paths(draft)).toContain('agreement.rows.0.gramsPerPiece.sourceReference');
});
it('also rejects a MOQ conversion that would require fractional target pieces', () => {
  const draft = b2bFixture();
  Object.assign(draft.agreement.rows[0], { moq: '0.75', moqUnit: 'kg', gramsPerPiece: { grams: '500', sourceReference: 'sale-A', sourceVersion: '1' } });
  expect(paths(draft)).toContain('agreement.rows.0.moq');
});
it('aggregates repeated row quantities for MOQ, retains line price errors and rejects duplicate rows', () => {
  const draft = b2bFixture(); draft.items[0].quantity = '10'; draft.items.push({ ...draft.items[0], id: 'L2' });
  expect(evaluateCommercial(draft, b2bPublications).status).toBe('passed');
  draft.items[1].unitPricePLN = '7'; expect(paths(draft)).toEqual(['items.1.unitPricePLN']);
  draft.agreement.rows.push({ ...draft.agreement.rows[0], id: 'R2' });
  expect(evaluateCommercial(draft, b2bPublications).issues.some(i => i.code === 'ambiguous-row')).toBe(true);
  draft.items[0].contractRowId = 'dangling'; expect(paths(draft)).toContain('items.0.contractRowId');
});
it('uses explicit closed validity endpoints, rejects unsupported interpretations and PLN-invalid deadlines', () => {
  const draft = b2bFixture(); draft.agreement.validFrom = '2026-12-04T05:00:00.000Z'; draft.agreement.validUntil = draft.agreement.validFrom;
  expect(evaluateCommercial(draft, b2bPublications).status).toBe('passed');
  draft.agreement.validUntil = '2026-12-04T04:59:59.000Z'; expect(paths(draft)).toContain('agreement.validUntil');
  for (const field of ['boundary', 'applicability'] as const) { const other = b2bFixture(); other.agreement[field] = 'unsupported'; expect(evaluateCommercial(other, b2bPublications).status).toBe('unsupported'); }
  draft.agreement.rows[0].aggregation = 'per-line'; expect(evaluateCommercial(draft, b2bPublications).status).toBe('unsupported');
  for (const [local, offset] of [['2026-03-29T02:30:00', '+01:00'], ['2026-02-30T06:00:00', '+01:00'], ['2026-12-04T06:00:00', '+02:00']]) {
    const other = b2bFixture(); other.deadline.local = local; other.deadline.offset = offset; expect(paths(other)).toContain('deadline.local');
  }
  for (const [offset, instant] of [['+02:00', '2026-10-25T00:30:00.000Z'], ['+01:00', '2026-10-25T01:30:00.000Z']]) {
    const other = b2bFixture(); other.deadline = { local: '2026-10-25T02:30:00', zone: 'Europe/Warsaw', offset }; other.agreement.validFrom = '2026-10-01T00:00:00.000Z';
    expect(evaluateCommercial(other, b2bPublications).normalized?.deadline.instant).toBe(instant);
  }
  const uninterpreted = b2bFixture(); uninterpreted.agreement.boundary = '';
  expect(evaluateCommercial(uninterpreted, b2bPublications)).toMatchObject({ status: 'unsupported', normalized: null, issues: [{ path: ['agreement', 'boundary'], code: 'unsupported' }] });
});
it('distinguishes publication lookup failure, empty results and ambiguous mapping without mutating sources', () => {
  const draft = b2bFixture();
  expect(evaluateCommercial(draft, { status: 'failed' }).issues.some(i => i.code === 'source-failed')).toBe(true);
  expect(evaluateCommercial(draft, { status: 'read', publications: [] }).issues.some(i => i.code === 'publication-mapping')).toBe(true);
  expect(evaluateCommercial(draft, { status: 'read', publications: [...(b2bPublications.status === 'read' ? b2bPublications.publications : []), { id: 1, versionKey: 'other', name: 'other' }] }).status).toBe('failed');
});
it('keeps customer/contact, currency and net/gross failures local without VAT conversion', () => {
  const draft = b2bFixture(); draft.customer.email = ''; draft.customer.phone = 'letters'; draft.agreement.customerReference = 'OTHER';
  draft.items[0].basis = 'gross'; draft.items[0].currency = 'EUR';
  expect(paths(draft)).toEqual(expect.arrayContaining(['customer.phone', 'agreement.customerReference', 'items.0.basis', 'items.0.currency']));
  draft.customer.phone = ''; expect(paths(draft)).toContain('customer.email');
});
it.each(['1e2', '1,00', '-1', 'Infinity', '0.001', '1'.repeat(25)])('rejects invalid price %s', unitPricePLN => {
  const draft = b2bFixture(); draft.items[0].unitPricePLN = unitPricePLN;
  expect(paths(draft)).toContain('items.0.unitPricePLN');
});
