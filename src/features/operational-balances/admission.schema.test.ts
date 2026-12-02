import { expect, it } from 'vitest';
import { admissionCommandSchema, admittedSaleSchema, receiptBodySchema } from './admission.schema';
import { COLUMNS } from './csv';
import { parseSalesCsv } from './csv';

const text = `${COLUMNS}\nP,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross`;
it('accepts only the bounded raw command, not client amounts or actor claims', () => {
  const command = { requestKey: 'key', text, zone: 'Europe/Warsaw', mappings: [{ source: 'P', sourceSku: 'CH', publicationId: 1 }] };
  expect(admissionCommandSchema.parse(command)).toEqual(command);
  for (const patch of [{ actor: 99 }, { total: { cents: '1' } }, { text: 'x'.repeat(1024 * 1024 + 1) }, { zone: 'no/such-zone' }]) expect(admissionCommandSchema.safeParse({ ...command, ...patch }).success).toBe(false);
});
it('requires explicit frozen publication, source, time, amount and receipt qualifications', () => {
  expect(admittedSaleSchema.safeParse({ source: {}, cents: '5400' }).success).toBe(false);
  expect(receiptBodySchema.safeParse({ rows: [], total: { cents: '0', quantity: '0' } }).success).toBe(false);
  expect(admittedSaleSchema.safeParse({ schemaVersion: 1, source: parseSalesCsv(text)[0], zone: 'Europe/Warsaw', publication: { id: 1, name: 'Chleb', versionKey: '1:1' }, quantity: 'three', cents: 'not-cents', occurredAt: '2026-11-30T09:00:00.000Z' }).success).toBe(false);
});
