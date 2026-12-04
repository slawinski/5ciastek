import type { ManualCheck, PublicationEvidence, RawDraft } from '@/features/b2b-orders/schema';

/** Synthetic K-v1 chooses its own interpretation; these are not business defaults. */
export const b2bPublications: PublicationEvidence = { status: 'read', publications: [{ id: 1, versionKey: 'recipe:1:v1', name: 'Syntetyczny A' }] };
export const b2bNow = '2026-12-03T10:00:00.000Z';
export function b2bFixture(): RawDraft {
  return {
    source: { kind: 'form', namespace: 'synthetic', customerReference: 'K', orderReference: 'K/123', documentReference: 'mail-1', documentVersion: '1', occurredAt: '', excerpt: '' },
    customer: { reference: 'K', name: 'Syntetyczny K', contactName: 'Kontakt testowy', contactRole: 'zakupy', email: 'synthetic@example.invalid', phone: '' },
    fulfillment: { mode: 'pickup', instructions: 'Odbiór o wskazanym terminie.' },
    deadline: { local: '2026-12-04T06:00:00', zone: 'Europe/Warsaw', offset: '+01:00' },
    items: [{ id: 'L1', contractRowId: 'R1', sku: 'A', quantity: '30', unit: 'piece', unitPricePLN: '8', currency: 'PLN', basis: 'net' }],
    agreement: { reference: 'K', version: 'v1', customerReference: 'K', attestation: 'Ręcznie przepisano syntetyczne warunki K-v1.', validFrom: '2026-12-01T00:00:00.000Z', validUntil: '2026-12-31T23:59:59.000Z', boundary: 'closed', applicability: 'deadline', rows: [{ id: 'R1', sku: 'A', publicationId: 1, unit: 'piece', unitPricePLN: '8', currency: 'PLN', basis: 'net', moq: '20', moqUnit: 'piece', aggregation: 'per-sku-order', gramsPerPiece: null }] },
    checks: { WRK: { state: 'missing', basis: 'Brak grafiku.' }, OPT: { state: 'missing', basis: 'Brak źródła OPT.' }, STK: { state: 'missing', basis: 'Brak źródła STK.' } },
  };
}
export function b2bSupportedCheck(): Extract<ManualCheck, { state: 'supported' }> {
  return { state: 'supported', basis: 'Ręczne sprawdzenie pełnego zestawu.', sourceReference: 'synthetic-check', sourceVersion: 'v1', checkedAt: b2bNow, validUntil: '2026-12-05T00:00:00.000Z', deadline: '2026-12-04T05:00:00.000Z', lineIds: ['L1'], fullMix: true, accountedCommitments: 'Uwzględniono potwierdzone 50 szt.; bez zmiany zobowiązania.', residuals: [] };
}
