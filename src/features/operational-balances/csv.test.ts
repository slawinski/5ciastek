import { expect, it } from 'vitest';
import { COLUMNS, MAX_BYTES, MAX_ROWS, parseSalesCsv } from './csv';

const row = 'P,7,CH,A,2026-11-30T10:00:00+01:00,3,piece,20.00,10,retail,gross';
it('parses BOM, reordered headers, CRLF, escaped quotes and quoted newlines', () => {
  const text = `\ufeff${COLUMNS.join(',')}\r\n${row.replace(',A,', ',"Sklep, ""A""\nCentrum",')}\r\n\r\n`;
  expect(parseSalesCsv(text)[0].location).toBe('Sklep, "A"\nCentrum');
  const reversed = `${[...COLUMNS].reverse().join(',')}\n${row.split(',').reverse().join(',')}`;
  expect(parseSalesCsv(reversed)[0].lineId).toBe('7');
});
it('rejects structural errors without returning partial rows', () => {
  for (const text of ['', 'source,lineId', `${COLUMNS},customer\n${row},x`, `${COLUMNS}\n${row}\n\n${row}`, `${COLUMNS}\n${row},x`, `${COLUMNS}\n"unclosed`, `${COLUMNS}\nP"x`, `${COLUMNS}\n"P"x`]) expect(() => parseSalesCsv(text)).toThrow();
  expect(() => parseSalesCsv(`${COLUMNS.slice(0, -1)},source\n${row}`)).toThrow();
  expect(parseSalesCsv(COLUMNS.join(','))).toEqual([]);
});
it('enforces complete byte and record limits, counting duplicate rows', () => {
  const text = `${COLUMNS}\n${row}`;
  expect(parseSalesCsv(text + ' '.repeat(MAX_BYTES - new TextEncoder().encode(text).length))).toHaveLength(1);
  expect(() => parseSalesCsv(text + ' '.repeat(MAX_BYTES))).toThrow(/MiB/);
  expect(parseSalesCsv(`${COLUMNS}\n${Array(MAX_ROWS).fill(row).join('\n')}`)).toHaveLength(MAX_ROWS);
  expect(() => parseSalesCsv(`${COLUMNS}\n${Array(MAX_ROWS + 1).fill(row).join('\n')}`)).toThrow(/5000/);
});
