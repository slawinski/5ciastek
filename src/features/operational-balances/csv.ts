export const COLUMNS = ['source', 'lineId', 'sourceSku', 'location', 'occurredAt', 'quantity', 'unit', 'unitPricePLN', 'discountPercent', 'channel', 'basis'] as const;
export const MAX_BYTES = 1024 * 1024;
export const MAX_ROWS = 5000;
export type SaleRow = Record<typeof COLUMNS[number], string>;

/** KoPieC CSVv1 only: fail the whole file on grammar/shape errors, never truncate. */
export function parseSalesCsv(input: string): SaleRow[] {
  if (new TextEncoder().encode(input).length > MAX_BYTES) throw new Error('Plik przekracza 1 MiB. Podgląd nie został obliczony.');
  const text = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let fields: string[] = [], field = '', state: 'plain' | 'quoted' | 'closed' = 'plain', touched = false, blank = false;
  function finish() {
    fields.push(field);
    if (!touched && fields.length === 1 && field === '') blank = true;
    else {
      if (blank) throw new Error('Pusty rekord wewnątrz pliku CSV.');
      records.push(fields);
      if (records.length > MAX_ROWS + 1) throw new Error('Plik przekracza 5000 pozycji. Podgląd nie został obliczony.');
    }
    fields = []; field = ''; state = 'plain'; touched = false;
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (state === 'quoted') {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else field += char;
      continue;
    }
    if (char === ',') { fields.push(field); field = ''; state = 'plain'; touched = true; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r') { if (text[i + 1] !== '\n') throw new Error('CSV wymaga zakończeń LF albo CRLF.'); i++; }
      finish();
    } else if (char === '"' && state === 'plain' && field === '') { state = 'quoted'; touched = true; }
    else {
      if (state === 'closed' || char === '"') throw new Error('Niepoprawne cudzysłowy w CSV.');
      field += char; touched = true;
    }
  }
  if (state === 'quoted') throw new Error('Niezamknięty cudzysłów w CSV.');
  if (touched || fields.length || field) finish();
  const header = records.shift();
  if (!header || header.length !== COLUMNS.length || COLUMNS.some(key => header.filter(name => name === key).length !== 1)) throw new Error(`Wymagane nagłówki CSV (każdy raz): ${COLUMNS.join(',')}`);
  return records.map((record, index) => {
    if (record.length !== header.length) throw new Error(`Rekord ${index + 2}: liczba pól nie odpowiada nagłówkowi.`);
    return Object.fromEntries(COLUMNS.map(key => [key, record[header.indexOf(key)]])) as SaleRow;
  });
}
