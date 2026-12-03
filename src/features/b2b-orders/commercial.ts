import { z } from 'zod';
import { deadlineSchema } from '../production-plans/deadline';
import { instantSchema, publicationEvidenceSchema, publicationSchema, rawDraftSchema, unitSchema, type PublicationEvidence, type RawDraft } from './schema';
import { compare, conversion, divide, issueSchema, multiply, parsePrice, parseQuantity, quantityString, rational, type FieldIssue, type Rational } from './validation';

const exactString = z.string().regex(/^\d+(?:\.\d+)?$/);
export const normalizedOrderSchema = z.strictObject({
  deadline: z.strictObject({ local: z.string(), zone: z.string(), offset: z.string(), instant: instantSchema }),
  items: z.array(z.strictObject({ id: z.string(), contractRowId: z.string(), sku: z.string(), quantity: exactString, unit: unitSchema, unitPriceGrosz: z.string().regex(/^\d+$/), currency: z.literal('PLN'), basis: z.enum(['net', 'gross']), publication: publicationSchema })),
});
export type NormalizedOrder = z.infer<typeof normalizedOrderSchema>;
export const commercialResultSchema = z.strictObject({ status: z.enum(['passed', 'failed', 'unsupported']), issues: z.array(issueSchema), normalized: normalizedOrderSchema.nullable() });
export type CommercialResult = z.infer<typeof commercialResultSchema>;

/** No lookups, defaults, VAT arithmetic or payable totals: all evidence is an input. */
export function evaluateCommercial(raw: RawDraft, source: PublicationEvidence): CommercialResult {
  const parsed = rawDraftSchema.safeParse(raw), evidence = publicationEvidenceSchema.parse(source);
  if (!parsed.success) return { status: 'failed', normalized: null, issues: parsed.error.issues.map(i => ({ path: i.path.map(p => typeof p === 'number' ? p : String(p)), code: 'structure', message: i.message })) };
  const draft = parsed.data, issues: FieldIssue[] = [];
  const issue = (path: (string | number)[], code: string, message: string) => issues.push({ path, code, message });
  const required = (value: string, path: (string | number)[]) => { if (!value) issue(path, 'required', 'Uzupełnij pole.'); };
  for (const field of ['reference', 'name', 'contactName', 'contactRole'] as const) required(draft.customer[field], ['customer', field]);
  if (!draft.customer.email && !draft.customer.phone) issue(['customer', 'email'], 'contact', 'Podaj e-mail lub telefon kontaktowy.');
  if (draft.customer.email && !z.email().safeParse(draft.customer.email).success) issue(['customer', 'email'], 'contact', 'Niepoprawny e-mail.');
  if (draft.customer.phone && (!/^\+?[\d ()\-./]+$/.test(draft.customer.phone) || (draft.customer.phone.match(/\d/g)?.length ?? 0) < 3)) issue(['customer', 'phone'], 'contact', 'Niepoprawny telefon.');
  required(draft.fulfillment.mode, ['fulfillment', 'mode']); required(draft.fulfillment.instructions, ['fulfillment', 'instructions']);
  required(draft.source.namespace, ['source', 'namespace']);
  if (draft.source.customerReference && draft.source.customerReference !== draft.customer.reference) issue(['source', 'customerReference'], 'customer', 'Źródło wskazuje innego kontrahenta.');
  if (draft.source.occurredAt && !instantSchema.safeParse(draft.source.occurredAt).success) issue(['source', 'occurredAt'], 'instant', 'Niepoprawna chwila źródła.');
  const deadline = deadlineSchema.safeParse(draft.deadline);
  if (!deadline.success) for (const i of deadline.error.issues) issue(['deadline', ...i.path.map(p => typeof p === 'number' ? p : String(p))], 'deadline', i.message);
  const agreement = draft.agreement;
  for (const field of ['reference', 'version', 'customerReference', 'attestation'] as const) required(agreement[field], ['agreement', field]);
  if (agreement.customerReference !== draft.customer.reference) issue(['agreement', 'customerReference'], 'customer', 'Umowa dotyczy innego kontrahenta.');
  for (const [field, supported] of [['boundary', 'closed'], ['applicability', 'deadline']] as const) {
    if (agreement[field] !== supported) issue(['agreement', field], 'unsupported', 'Wybierz obsługiwaną interpretację: domknięty okres według terminu dostawy.');
  }
  const start = instantSchema.safeParse(agreement.validFrom), end = instantSchema.safeParse(agreement.validUntil);
  if (!start.success) issue(['agreement', 'validFrom'], 'instant', 'Podaj początek obowiązywania ze strefą lub offsetem.');
  if (!end.success) issue(['agreement', 'validUntil'], 'instant', 'Podaj koniec obowiązywania ze strefą lub offsetem.');
  if (start.success && end.success && Date.parse(start.data) > Date.parse(end.data)) issue(['agreement', 'validUntil'], 'validity', 'Koniec poprzedza początek obowiązywania.');
  if (deadline.success && start.success && Date.parse(deadline.data.instant) < Date.parse(start.data)) issue(['deadline', 'local'], 'validity', 'Termin przed okresem obowiązywania umowy.');
  if (deadline.success && end.success && Date.parse(deadline.data.instant) > Date.parse(end.data)) issue(['deadline', 'local'], 'validity', 'Termin po okresie obowiązywania umowy.');
  const unique = (values: { id: string }[], base: (string | number)[]) => values.forEach((v, index) => {
    required(v.id, [...base, index, 'id']);
    if (values.filter(other => other.id === v.id).length > 1) issue([...base, index, 'id'], 'duplicate-id', 'Identyfikator nie jest jednoznaczny.');
  });
  unique(draft.items, ['items']); unique(agreement.rows, ['agreement', 'rows']);
  if (!draft.items.length) issue(['items'], 'required', 'Dodaj pozycję zamówienia.');
  if (!agreement.rows.length) issue(['agreement', 'rows'], 'required', 'Dodaj warunki umowy.');
  if (evidence.status === 'failed') issue(['agreement', 'rows'], 'source-failed', 'Nie udało się odczytać źródła publikacji.');
  const publications = evidence.status === 'read' ? evidence.publications : [];
  agreement.rows.forEach((row, index) => {
    const path = ['agreement', 'rows', index];
    required(row.sku, [...path, 'sku']); required(row.unit, [...path, 'unit']); required(row.basis, [...path, 'basis']);
    if (row.currency !== 'PLN') issue([...path, 'currency'], 'currency', 'Wymagana jawna waluta PLN.');
    if (parsePrice(row.unitPricePLN) === null) issue([...path, 'unitPricePLN'], 'price', 'Podaj nieujemną cenę PLN, do 2 miejsc po kropce i 24 cyfr.');
    if (!parseQuantity(row.moq, row.moqUnit)) issue([...path, 'moq'], 'quantity', 'Podaj dodatnie MOQ z dokładnością jednostki.');
    required(row.moqUnit, [...path, 'moqUnit']);
    if (row.aggregation !== 'per-sku-order') issue([...path, 'aggregation'], 'unsupported', 'Wybierz jawne MOQ per-sku-order.');
    if (agreement.rows.filter(other => other.sku === row.sku).length > 1) issue([...path, 'sku'], 'ambiguous-row', 'Niejednoznaczne warunki dla tego SKU.');
    if (evidence.status === 'read' && publications.filter(p => p.id === row.publicationId).length !== 1) issue([...path, 'publicationId'], 'publication-mapping', 'Wskaż jedną dostępną publikację SKU.');
    if (row.gramsPerPiece) {
      if (!parseQuantity(row.gramsPerPiece.grams, 'g')) issue([...path, 'gramsPerPiece', 'grams'], 'quantity', 'Podaj dodatnią masę sprzedażową w gramach.');
      required(row.gramsPerPiece.sourceReference, [...path, 'gramsPerPiece', 'sourceReference']); required(row.gramsPerPiece.sourceVersion, [...path, 'gramsPerPiece', 'sourceVersion']);
    }
    const moq = parseQuantity(row.moq, row.moqUnit), moqFactor = conversion(row.moqUnit, row.unit, row.gramsPerPiece);
    if (row.unit && row.moqUnit && !moqFactor) issue([...path, 'moqUnit'], 'conversion', 'Brak źródłowej konwersji jednostki MOQ.');
    if (moq && moqFactor && quantityString(multiply(moq, moqFactor), row.unit) === null) issue([...path, 'moq'], 'inexact-conversion', 'MOQ nie daje dokładnej ilości w jednostce umowy.');
  });
  const normalizedItems: NormalizedOrder['items'] = [];
  const quantities = new Map<string, { quantity: Rational; index: number }[]>();
  draft.items.forEach((item, index) => {
    const path = ['items', index];
    required(item.sku, [...path, 'sku']); required(item.unit, [...path, 'unit']); required(item.basis, [...path, 'basis']);
    if (item.currency !== 'PLN') issue([...path, 'currency'], 'currency', 'Wymagana jawna waluta PLN.');
    const quantity = parseQuantity(item.quantity, item.unit), price = parsePrice(item.unitPricePLN);
    if (!quantity) issue([...path, 'quantity'], 'quantity', 'Podaj dodatnią ilość z dokładnością jednostki, bez wykładnika i do 24 cyfr.');
    if (price === null) issue([...path, 'unitPricePLN'], 'price', 'Podaj nieujemną cenę PLN, do 2 miejsc po kropce i 24 cyfr.');
    const rows = agreement.rows.filter(row => row.id === item.contractRowId);
    if (rows.length !== 1) { issue([...path, 'contractRowId'], 'row-selection', 'Wybierz jednoznaczną pozycję umowy.'); return; }
    const row = rows[0], rowPrice = parsePrice(row.unitPricePLN);
    if (item.sku !== row.sku) issue([...path, 'sku'], 'sku', 'SKU nie odpowiada wybranej pozycji umowy.');
    if (item.basis !== row.basis) issue([...path, 'basis'], 'basis', 'Podstawa netto/brutto nie odpowiada umowie.');
    const factor = conversion(item.unit, row.unit, row.gramsPerPiece);
    if (!factor) issue([...path, 'unit'], 'conversion', 'Brak dokładnej, źródłowej konwersji jednostek.');
    if (price !== null && rowPrice !== null && factor && compare(divide(rational(price), factor), rational(rowPrice)) !== 0n) issue([...path, 'unitPricePLN'], 'price-mismatch', 'Cena jednostkowa nie odpowiada umowie po dokładnej konwersji.');
    const converted = quantity && factor ? multiply(quantity, factor) : null;
    const normalizedQuantity = converted ? quantityString(converted, row.unit) : null;
    if (converted && normalizedQuantity === null) issue([...path, 'quantity'], 'inexact-conversion', 'Konwersja nie daje dokładnej ilości w jednostce umowy.');
    if (converted && normalizedQuantity !== null) {
      const group = quantities.get(row.id) ?? []; group.push({ quantity: converted, index }); quantities.set(row.id, group);
    }
    const publication = publications.find(p => p.id === row.publicationId);
    if (normalizedQuantity !== null && rowPrice !== null && publication && row.unit && row.basis) normalizedItems.push({ id: item.id, contractRowId: row.id, sku: item.sku, quantity: normalizedQuantity, unit: row.unit, unitPriceGrosz: String(rowPrice), currency: 'PLN', basis: row.basis, publication: { ...publication } });
  });
  agreement.rows.forEach(row => {
    const group = quantities.get(row.id), moq = parseQuantity(row.moq, row.moqUnit), factor = conversion(row.moqUnit, row.unit, row.gramsPerPiece);
    if (!group || !moq || !factor || row.aggregation !== 'per-sku-order') return;
    const total = group.reduce((sum, entry) => rational(sum.numerator * entry.quantity.denominator + entry.quantity.numerator * sum.denominator, sum.denominator * entry.quantity.denominator), rational(0n));
    if (compare(total, multiply(moq, factor)) < 0n) for (const entry of group) issue(['items', entry.index, 'quantity'], 'moq', 'Łączna ilość wybranej pozycji jest mniejsza od MOQ umowy.');
  });
  return { status: issues.some(i => i.code === 'unsupported') ? 'unsupported' : issues.length ? 'failed' : 'passed', issues, normalized: issues.length || !deadline.success ? null : { deadline: deadline.data, items: normalizedItems } };
}
