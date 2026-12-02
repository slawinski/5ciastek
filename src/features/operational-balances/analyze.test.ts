import { expect, it } from 'vitest';
import { analyzeSales, type PublicationOption } from './analyze';
import { COLUMNS, parseSalesCsv } from './csv';

const row = 'P,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross';
const publications: PublicationOption[] = [{ id: 1, versionKey: '1:1', name: 'Chleb' }];
const mappings = [{ source: 'P', sourceSku: 'CH', publicationId: 1 }];
const analyze = (rows: string[], mapping = mappings) => analyzeSales(`${COLUMNS}\n${rows.join('\n')}`, 'Europe/Warsaw', mapping, publications);
it('counts a mapped line once with exact 54 PLN, and does not accumulate previews', () => {
  const result = analyze([row, row]);
  expect(result.rows.map(r => r.status)).toEqual(['accepted', 'duplicate']);
  expect(result.total).toEqual({ quantity: '3', cents: '5400' });
  expect(analyze([row]).total).toEqual(result.total);
});
it('excludes every conflicting identity regardless of order, including invalid alternatives', () => {
  for (const changed of [row.replace(',3,', ',4,'), row.replace(',3,', ',-1,')]) {
    for (const rows of [[row, changed, row], [changed, row, row], [row, row, changed]]) {
      expect(analyze(rows).rows.every(r => r.status === 'conflict')).toBe(true);
      expect(analyze(rows).total.cents).toBe('0');
    }
  }
});
it('exposes mapping and row errors and never interprets a net quantity as gross', () => {
  expect(analyze([row], []).rows[0].reasons.join()).toMatch(/mapowania/);
  expect(analyze([row], [{ ...mappings[0], publicationId: 999 }]).total.quantity).toBe('0');
  const result = analyze([row.replace(',piece,', ',kg,').replace(',gross', ',net')]);
  expect(result.rows[0].status).toBe('error'); expect(result.rows[0].reasons.length).toBeGreaterThanOrEqual(2);
  expect(analyze([row.replace('P,7,', ',,')]).rows[0].status).toBe('error');
});
it('rounds each line half-up once, then sums, and separates location/channel', () => {
  const tiny = row.replace(',20.00,', ',0.05,');
  expect(analyze([tiny, tiny.replace('P,7,', 'P,8,')]).total.cents).toBe('28');
  expect(analyze([row.replace(',10,retail', ',100,retail')]).total.cents).toBe('0');
  expect(analyze([row, row.replace('P,7,', 'P,8,').replace(',A,', ',B,').replace(',retail,', ',b2b,')]).groups).toHaveLength(2);
  expect(() => analyze([row.replace(',3,', ',9007199254740991,')])).toThrow(/zakres/);
});
it('keeps decimal discounts, zero prices and numeric source spellings exact', () => {
  expect(analyze([row.replace(',10,retail', ',12.5,retail')]).total.cents).toBe('5250');
  expect(analyze([row.replace(',10,retail', ',0,retail')]).total.cents).toBe('6000');
  expect(analyze([row.replace(',20.00,', ',0.00,')]).total).toEqual({ quantity: '3', cents: '0' });
  expect(analyze([row, row.replace(',20.00,', ',20.0,')]).rows.every(result => result.status === 'conflict')).toBe(true);
});
it('fails the whole preview when the aggregate exceeds its exact displayed range', () => {
  const large = row.replace(',3,', ',1,').replace(',20.00,', ',90071992547409.90,').replace(',10,retail', ',0,retail');
  expect(analyze([large]).total.cents).toBe('9007199254740990');
  expect(() => analyze([large, large.replace('P,7,', 'P,8,')])).toThrow(/zakres/);
});
it('excludes historical duplicates and conflicts before calculating new totals', () => {
  const source = parseSalesCsv(`${COLUMNS}\n${row}`)[0];
  const previous = [{ source, publication: publications[0], zone: 'Europe/Warsaw' }];
  const result = analyzeSales(`${COLUMNS}\n${row}`, 'Europe/Warsaw', mappings, publications, previous);
  expect(result.rows[0].status).toBe('duplicate'); expect(result.total.cents).toBe('0');
  for (const changed of [row.replace(',3,', ',4,'), row.replace(',piece,', ',kg,')]) expect(analyzeSales(`${COLUMNS}\n${changed}`, 'Europe/Warsaw', mappings, publications, previous).rows[0].status).toBe('conflict');
  expect(analyzeSales(`${COLUMNS}\n${row}`, 'Europe/Paris', mappings, publications, previous).rows[0].status).toBe('conflict');
  expect(analyzeSales(`${COLUMNS}\n${row}`, 'Europe/Warsaw', [{ ...mappings[0], publicationId: 2 }], [{ id: 2, name: 'New', versionKey: '1:2' }], previous).rows[0].status).toBe('conflict');
});
it('separates each grouping dimension independently with exact amounts', () => {
  for (const changed of [row.replace(',A,', ',B,'), row.replace(',retail,', ',b2b,'), row.replace(',CH,', ',OTHER,')]) {
    const result = analyzeSales(`${COLUMNS}\n${row}\n${changed.replace('P,7,', 'P,8,')}`, 'Europe/Warsaw', [...mappings, { source: 'P', sourceSku: 'OTHER', publicationId: 2 }], [...publications, { id: 2, name: 'Other', versionKey: '2:1' }]);
    expect(result.groups).toHaveLength(2); expect(result.groups.map(group => group.cents)).toEqual(['5400', '5400']); expect(result.total.quantity).toBe('6');
  }
});
