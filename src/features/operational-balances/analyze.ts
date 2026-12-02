import { COLUMNS, parseSalesCsv, type SaleRow } from './csv';
import { discountedSaleCents, saleSchema, validSaleInstant } from './schema';

export interface PublicationOption { id: number; versionKey: string; name: string }
export interface SkuMapping { source: string; sourceSku: string; publicationId: number }
export interface PreviewRow { record: number; source: SaleRow; status: 'accepted' | 'duplicate' | 'conflict' | 'error'; reasons: string[]; cents: string | null }
export interface PreviewGroup { location: string; publicationId: number; channel: string; quantity: string; cents: string }
export interface SalesPreview { rows: PreviewRow[]; groups: PreviewGroup[]; total: { quantity: string; cents: string } }
export interface ExistingSale { source: SaleRow; publication: PublicationOption; zone: string }
const MAX_TOTAL = BigInt(Number.MAX_SAFE_INTEGER);

export function analyzeSales(text: string, zone: string, mappings: SkuMapping[], publications: PublicationOption[], previous: ExistingSale[] = []): SalesPreview {
  const input = parseSalesCsv(text);
  const history = new Map(previous.map(row => [JSON.stringify([row.source.source, row.source.lineId]), row]));
  const identities = new Map<string, Set<string>>();
  for (const row of input) {
    if (!row.source || !row.lineId) continue;
    const key = JSON.stringify([row.source, row.lineId]);
    const contents = identities.get(key) ?? new Set<string>();
    contents.add(JSON.stringify(COLUMNS.map(column => row[column]))); identities.set(key, contents);
  }
  const seen = new Set<string>(), groups = new Map<string, PreviewGroup>();
  let totalQuantity = 0n, totalCents = 0n;
  const rows: PreviewRow[] = input.map((source, index) => {
    const key = JSON.stringify([source.source, source.lineId]);
    const parsed = saleSchema.safeParse(source);
    const reasons = parsed.success ? [] : parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`);
    if (!validSaleInstant(source.occurredAt, zone)) reasons.push('occurredAt: niepoprawna data, strefa zakładu lub offset (także zmiana czasu).');
    const choices = mappings.filter(mapping => mapping.source === source.source && mapping.sourceSku === source.sourceSku);
    const publication = choices.length === 1 ? publications.find(option => option.id === choices[0].publicationId) : undefined;
    if (!publication) reasons.push('Brak jednoznacznego mapowania SKU na dostępną publikację.');
    const base = { record: index + 2, source, reasons, cents: null };
    if ((identities.get(key)?.size ?? 0) > 1) return { ...base, status: 'conflict', reasons: ['Sprzeczne treści tej samej pozycji źródła — cała grupa wykluczona.', ...reasons] };
    const stored = history.get(key);
    if (stored && (COLUMNS.some(column => stored.source[column] !== source[column]) || stored.zone !== zone || (publication && (stored.publication.id !== publication.id || stored.publication.versionKey !== publication.versionKey)))) {
      return { ...base, status: 'conflict', reasons: ['Pozycja została już przyjęta z inną treścią, publikacją lub strefą.', ...reasons] };
    }
    if (!parsed.success || !publication || reasons.length) return { ...base, status: 'error' };
    if (stored) return { ...base, status: 'duplicate', reasons: ['Identyczna pozycja jest już zapisana — nie doliczono ponownie.'] };
    if (seen.has(key)) return { ...base, status: 'duplicate', reasons: ['Identyczna pozycja — nie doliczono ponownie.'] };
    seen.add(key);
    const sale = parsed.data;
    const cents = discountedSaleCents(sale);
    totalQuantity += BigInt(sale.quantity); totalCents += cents;
    if (totalQuantity > MAX_TOTAL || totalCents > MAX_TOTAL) throw new Error('Suma przekracza obsługiwany zakres. Podgląd nie został obliczony.');
    const groupKey = JSON.stringify([sale.location, publication.id, sale.channel]);
    const group = groups.get(groupKey) ?? { location: sale.location, publicationId: publication.id, channel: sale.channel, quantity: '0', cents: '0' };
    group.quantity = String(BigInt(group.quantity) + BigInt(sale.quantity)); group.cents = String(BigInt(group.cents) + cents); groups.set(groupKey, group);
    return { ...base, status: 'accepted', cents: String(cents) };
  });
  return { rows, groups: [...groups.values()], total: { quantity: String(totalQuantity), cents: String(totalCents) } };
}

export function formatPLN(cents: string): string {
  return `${BigInt(cents) / 100n},${(BigInt(cents) % 100n).toString().padStart(2, '0')} PLN`;
}
