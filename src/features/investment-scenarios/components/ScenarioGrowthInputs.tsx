'use client';
import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { growthCaseLabels, type GrowthCase, type ScenarioGrowthInput } from '../schema-growth';
import { missing } from '../reference';
import type { ScenarioV2Input } from '../schema-v2';
import type { FormValue, PublicationOption } from './ScenarioInputs';
import { ScenarioWeekInputs } from './ScenarioWeekInputs';
import { ScenarioMonthInputs } from './ScenarioMonthInputs';
import styles from './ScenarioWorkspace.module.css';

export const growthFamilies = {
  'additional-person': 'Dodatkowa osoba', 'additional-shift': 'Dodatkowa zmiana', mixer: 'Miesiarka',
  retarder: 'Retarder', oven: 'Piec', 'second-store': 'Drugi sklep', 'b2b-growth': 'Wzrost B2B',
};
type Family = ScenarioGrowthInput['family'];
type FieldError = { path: string; message: string };
const windowDraft = () => ({ start: '', end: '', evidence: missing('day') });
const breakEvenDraft = (kind: GrowthCase['breakEven']['kind']): GrowthCase['breakEven'] => kind === 'constant-ratio'
  ? { kind, mix: [], evidence: missing('day') } : { kind, evidence: missing('day') };

function familyDraft(kind: Family['kind'], operational: ScenarioV2Input): Family {
  const roleId = operational.resources.find(row => row.kind === 'role')?.id ?? '';
  const resourceId = operational.resources.find(row => row.kind === 'equipment')?.id ?? '';
  switch (kind) {
    case 'additional-person': return { kind, roleId, headcount: missing('person'), skills: missing('day'), availability: missing('day'), operationIds: [] };
    case 'additional-shift': return { kind, roleIds: [], handoff: missing('day'), overnightCoverage: missing('day'), shifts: [] };
    case 'mixer': return { kind, resourceId, model: '', setupMinutes: missing('min'), cleaningMinutes: missing('min'), operationIds: [] };
    case 'retarder': return { kind, resourceId, handoff: missing('day'), technologicalWindowMinutes: missing('min'), operationIds: [] };
    case 'oven': return { kind, resourceId, chamber: '', turnaroundMinutes: missing('min'), operationIds: [] };
    case 'second-store': return { kind, channel: '', roleId, transferMinutes: missing('min'), transferWindow: windowDraft(), staffedSalesCapacity: missing('piece') };
    case 'b2b-growth': return { kind, channel: '', orderCapacity: missing('piece'), packingCapacity: missing('piece'), dispatchCapacity: missing('piece'), dispatchWindow: windowDraft(), paymentTerms: missing('day') };
  }
}

export function newGrowthDraft(week: ScenarioV2Input): ScenarioGrowthInput {
  const operational = structuredClone(week);
  operational.month = null;
  operational.investment = { equipment: missing('PLN'), premises: missing('PLN'), deposit: missing('PLN'), initialStock: missing('PLN') };
  // Keep the v2 envelope for the process/stock evaluator, not the opening estimates.
  operational.finance = { period: week.period, taxBasis: 'gross', costs: [], requiredSales: { budget: missing('PLN'), period: week.period, mix: [] },
    cashReceipts: missing('PLN'), cashPayments: missing('PLN'), ownerCharges: missing('PLN'), ownerValue: missing('PLN'), bottleneckMinutes: missing('min') };
  operational.products = operational.products.map(row => ({ ...row, price: missing('PLN/piece'), unitCost: missing('PLN/piece') }));
  operational.resources = operational.resources.map(row => ({ ...row, cost: missing('PLN') }));
  return { schemaVersion: 3, name: '', family: familyDraft('additional-person', operational), operational,
    baseline: { id: '', description: '', version: '', period: { start: '', end: '' }, source: '' },
    growth: { horizon: { start: '', operatingStart: '', end: '' }, currency: 'PLN', taxBasis: 'gross', calendar: [], cases:
      (Object.keys(growthCaseLabels) as GrowthCase['kind'][]).map(kind => ({ kind, rationale: '', drivers: [], sales: [], costs: [], cash: [], labor: [], breakEven: breakEvenDraft('all-fixed') })) },
  };
}

const freshAccrual = () => ({ id: crypto.randomUUID(), date: '', settlements: [], unsettled: missing('PLN') });
const newRows: Record<string, (parentPath: string) => FormValue> = {
  roleIds: () => '', operationIds: () => '', shifts: () => ({ id: crypto.randomUUID(), date: '', ...windowDraft() }),
  calendar: () => ({ date: '', profileDate: null, evidence: missing('day'), openingWip: missing('day'), closingWip: missing('day'), replenishment: missing('day'), outsidePeriodWork: missing('day'), channels: [], carry: [] }),
  channels: () => ({ channel: '', window: windowDraft(), capacity: missing('piece'), roleId: null }),
  carry: () => ({ lotId: '', units: missing('piece') }),
  drivers: () => ({ id: '', assumption: missing('piece') }),
  sales: () => ({ ...freshAccrual(), productId: '', channel: '', units: missing('piece'), unitPrice: missing('PLN/piece'), dueBy: null, allocations: [] }),
  costs: () => ({ ...freshAccrual(), category: 'rent', behavior: 'fixed', grossCost: false, amount: missing('PLN') }),
  cash: () => ({ id: crypto.randomUUID(), kind: 'capex', date: null, amount: missing('PLN') }),
  settlements: () => ({ id: crypto.randomUUID(), date: null, amount: missing('PLN') }),
  labor: () => ({ roleId: '', costId: '', basis: 'roster', allocations: [] }),
  periodEvidence: () => ({ period: { start: '', end: '' }, denominators: { batches: missing('batch'), personMinutes: missing('person-min'), bottleneckMinutes: missing('min') }, owner: { economicValue: missing('PLN'), charges: missing('PLN'), net: missing('PLN') }, laborTime: [], preparationCosts: [] }),
  laborTime: () => ({ costId: '', personMinutes: missing('person-min'), hourlyRate: missing('PLN/person-hour') }),
  preparationCosts: () => ({ expenseId: '', costId: '' }),
  mix: () => ({ productId: '', channel: '', share: missing('ratio') }),
  allocations: (path): FormValue => path.includes('.labor.') ? { productId: '', share: missing('ratio') } : { lotId: '', units: missing('piece') },
};

export const growthLabels: Record<string, string> = {
  name: 'Nazwa wariantu rozwoju', family: 'Dowody dla rodziny wariantu', baseline: 'Podstawa odniesienia',
  id: 'Identyfikator', description: 'Opis podstawy', version: 'Wersja', period: 'Okres', source: 'Źródło',
  horizon: 'Horyzont oceny', start: 'Początek', operatingStart: 'Początek działalności', end: 'Koniec', taxBasis: 'Podstawa kwot', currency: 'Waluta',
  roleId: 'Identyfikator roli', roleIds: 'Identyfikatory ról', operationIds: 'Przypisane operacje', headcount: 'Liczba osób', skills: 'Umiejętności', availability: 'Dostępność obsady',
  handoff: 'Przekazanie pracy', overnightCoverage: 'Obsada urządzeń przez noc', shifts: 'Terminy zmian', resourceId: 'Identyfikator urządzenia', model: 'Model',
  setupMinutes: 'Czas ustawienia', cleaningMinutes: 'Czas czyszczenia', technologicalWindowMinutes: 'Okno technologiczne (min)', chamber: 'Komora wypieku', turnaroundMinutes: 'Czas między wypiekami',
  channel: 'Kanał sprzedaży', transferMinutes: 'Czas transferu', transferWindow: 'Okno transferu', staffedSalesCapacity: 'Zdolność obsadzonej sprzedaży',
  orderCapacity: 'Limit zamówień', packingCapacity: 'Zdolność pakowania', dispatchCapacity: 'Zdolność wysyłki', dispatchWindow: 'Okno wysyłki', paymentTerms: 'Warunki płatności',
  calendar: 'Daty obsługi i profile tygodnia', date: 'Data', profileDate: 'Data wzorca tygodnia (lub brak)', evidence: 'Podstawa źródłowa', openingWip: 'Produkcja w toku na otwarciu',
  closingWip: 'Produkcja w toku na zamknięciu', replenishment: 'Odtworzenie zapasu', outsidePeriodWork: 'Praca poza okresem', channels: 'Kanały obsługi', window: 'Okno obsługi', capacity: 'Zdolność obsługi', carry: 'Przeniesienie partii',
  rationale: 'Uzasadnienie założeń przypadku', drivers: 'Założenia różniące przypadki', assumption: 'Wartość założenia', sales: 'Sprzedaż (przychód należny)',
  costs: 'Koszty poniesione (OPEX)', cash: 'Nakłady i inne przepływy gotówki', labor: 'Podstawa i alokacja pracy', breakEven: 'Podstawa progu rentowności',
  periodEvidence: 'Dowody dla okresu', denominators: 'Mianowniki wskaźników', batches: 'Liczba partii', personMinutes: 'Osobominuty', bottleneckMinutes: 'Minuty ograniczenia',
  owner: 'Niezależne dane właściciela', economicValue: 'Wartość pracy właściciela', charges: 'Podatki i składki właściciela', net: 'Dochód netto właściciela',
  laborTime: 'Źródłowy czas i stawki', hourlyRate: 'Stawka za osobogodzinę', preparationCosts: 'Powiązania kosztów odtworzenia', expenseId: 'Identyfikator wydatku z oceny miesiąca',
  kind: 'Rodzaj', grossCost: 'Uwzględnij w koszcie marży brutto', category: 'Kategoria kosztu', behavior: 'Charakter kosztu', reversesId: 'Identyfikator korygowanej pozycji',
  settlements: 'Rozliczenia (daty płatności)', unsettled: 'Pozostało do rozliczenia', amount: 'Kwota', productId: 'Identyfikator produktu', units: 'Liczba sztuk', unitPrice: 'Cena jednostkowa',
  dueBy: 'Godzina wymagana (lub brak)', allocations: 'Przydziały', lotId: 'Identyfikator partii', costId: 'Identyfikator kosztu pracy', basis: 'Podstawa kosztu', share: 'Udział (suma 1)', mix: 'Miks sprzedaży',
  status: 'Status danych', value: 'Wartość', unit: 'Jednostka', context: 'Kontekst zastosowania', reason: 'Powód braku', observationRef: 'Identyfikator oryginalnego pomiaru',
};
export const growthCashLabels = { capex: 'CAPEX', deposit: 'Kaucja', 'initial-stock': 'Zapas początkowy', replenishment: 'Odtworzenie zapasu', 'other-in': 'Inny wpływ', 'other-out': 'Inny wydatek', 'owner-withdrawal': 'Wypłata właściciela', 'owner-tax': 'Podatek właściciela', 'sale-reversal': 'Korekta wpływu', 'cost-reversal': 'Korekta płatności' };
const options: Record<string, Record<string, string>> = {
  taxBasis: { gross: 'Brutto', net: 'Netto' }, basis: { roster: 'Obsada', 'allocated-time': 'Przydzielony czas' },
  category: { ingredients: 'Surowce', packaging: 'Opakowania', labor: 'Praca', energy: 'Energia', service: 'Serwis', rent: 'Najem', seller: 'Sprzedawca', transfer: 'Transfer', other: 'Inny koszt' },
  behavior: { fixed: 'Stały', variable: 'Zmienny' }, status: { missing: 'Brak danych', estimated: 'Estymacja', measured: 'Pomiar' },
  unit: { piece: 'szt.', person: 'osoby', 'person-min': 'osobominuty', min: 'min', day: 'dzień', g: 'g', kg: 'kg', PLN: 'PLN', 'PLN/piece': 'PLN/szt.', 'PLN/person-hour': 'PLN/osobogodz.', '%': '%', ratio: 'udział' },
};

function GrowthField({ path, value, onChange, errors, revealPath, label }: {
  path: string; value: FormValue; onChange: (value: FormValue) => void; errors: FieldError[]; revealPath: string; label?: string;
}) {
  const key = path.split('.').at(-1)!;
  const title = label ?? growthLabels[key] ?? key;
  const id = `input-${path}`;
  const messages = errors.filter(row => row.path === path).map(row => row.message);
  const error = messages.length > 0 && <p id={`${id}-error`}>{messages.join(' ')}</p>;
  const invalid = messages.length ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};
  const child = (field: string, value: FormValue, update: (next: FormValue) => void, label?: string) =>
    <GrowthField key={field} path={`${path}.${field}`} value={value} onChange={update} errors={errors} revealPath={revealPath} label={label} />;
  if (Array.isArray(value)) return <fieldset id={id} tabIndex={-1} {...invalid}><legend>{title}</legend>{error}
    {value.map((row, i) => <div key={i} className={styles.row}>
      {child(String(i), row, next => onChange(value.map((item, index) => index === i ? next : item)), `${title} ${i + 1}`)}
      <Button type="button" onClick={() => onChange(value.filter((_, index) => index !== i))}>Usuń: {title} {i + 1}</Button>
    </div>)}
    <Button type="button" onClick={() => onChange([...value, newRows[key](path)])}>Dodaj: {title.toLocaleLowerCase('pl')}</Button>
  </fieldset>;
  if (value !== null && typeof value === 'object') {
    const isEvidence = 'status' in value;
    const entries = Object.entries(value).filter(([field]) => !(field === 'kind' && key === 'family'));
    const content = <>{error}<div className={styles.fields}>{entries.map(([field, item]) => {
      const fieldPath = `${path}.${field}`;
      const fieldId = `input-${fieldPath}`;
      const choices = field === 'kind' && key === 'breakEven' ? { 'all-fixed': 'Wszystkie koszty stałe', 'constant-ratio': 'Stały udział kosztów zmiennych' } :
        field === 'kind' && /^input\.growth\.cases\.\d+\.cash\.\d+$/.test(path) ? growthCashLabels : field === 'status' ? options.status : null;
      const update = (next: FormValue) => {
        if (field === 'status') {
          onChange(next === 'missing' ? { status: next, unit: value.unit, reason: 'Brak danych' } : value.status === 'missing'
            ? { status: next, unit: value.unit, value: '', source: '', date: '', version: '', period: '', context: '' } : { ...value, status: next });
        } else if (field === 'kind' && key === 'breakEven') {
          onChange({ ...breakEvenDraft(next as GrowthCase['breakEven']['kind']), evidence: value.evidence });
        } else if (field === 'kind' && choices === growthCashLabels) {
          const { reversesId, ...rest } = value;
          onChange({ ...rest, kind: next, ...(next === 'sale-reversal' || next === 'cost-reversal' ? { reversesId: reversesId ?? '' } : {}) });
        } else onChange({ ...value, [field]: next });
      };
      if (choices) return <label key={field} className={styles.selectLabel} htmlFor={fieldId}>{growthLabels[field]}
        <select id={fieldId} value={String(item)} onChange={event => update(event.target.value)}>{Object.entries(choices).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select>
      </label>;
      if (field === 'unit' && key !== 'assumption') return <p key={field}>Jednostka: {options.unit[String(item)] ?? String(item)}</p>;
      return child(field, item, update, field === 'date' && isEvidence ? 'Data źródła' : undefined);
    })}</div>
    {isEvidence && value.status !== 'missing' && !('observationRef' in value) && <Button type="button" onClick={() => onChange({ ...value, observationRef: '' })}>Wskaż oryginalny pomiar</Button>}
    {isEvidence && 'observationRef' in value && <Button type="button" onClick={() => { const next = { ...value }; delete next.observationRef; onChange(next); }}>Usuń identyfikator pomiaru</Button>}
    {'channels' in value && !('carry' in value) && <Button type="button" onClick={() => onChange({ ...value, carry: [] })}>Dodaj przeniesienie partii</Button>}
    {'rationale' in value && !('periodEvidence' in value) && <Button type="button" onClick={() => onChange({ ...value, periodEvidence: [] })}>Wskaż dowody dla okresu</Button>}</>;
    return isEvidence ? <fieldset id={id} tabIndex={-1} {...invalid}><legend>{title}</legend>{content}</fieldset> :
      <details className={styles.group} open={revealPath === path || revealPath.startsWith(`${path}.`) || undefined}><summary id={id} {...invalid}>{title}</summary>{content}</details>;
  }
  const isWindow = /\.(window|transferWindow|dispatchWindow|shifts\.\d+)\./.test(path);
  const type = key === 'dueBy' || (isWindow && ['start', 'end'].includes(key)) ? 'time' : ['date', 'start', 'end', 'operatingStart', 'profileDate'].includes(key) ? 'date' : 'text';
  const nullable = key === 'profileDate' || key === 'dueBy' || (key === 'date' && /\.(cash|settlements)\.\d+\.date$/.test(path)) || (key === 'roleId' && path.includes('.channels.'));
  if (key === 'currency') return <p>Waluta: PLN</p>;
  if (typeof value === 'boolean') return <div><label htmlFor={id}><input id={id} type="checkbox" checked={value} {...invalid} onChange={event => onChange(event.target.checked)} /> {title}</label>{error}</div>;
  if (options[key]) return <div><label className={styles.selectLabel} htmlFor={id}>{title}<select id={id} value={String(value)} {...invalid} onChange={event => onChange(event.target.value)}>{Object.entries(options[key]).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>{error}</div>;
  return <div><InputField id={id} name={path} label={title} type={type} value={String(value ?? '')} {...invalid} onChange={event => {
    const next = event.target.value;
    onChange(nullable && !next ? null : key === 'value' ? next.replace(',', '.') : next);
  }} />{error}</div>;
}

export function ScenarioGrowthInputs({ value, onChange, publications, revealPath = '', errors = [] }: {
  value: ScenarioGrowthInput; onChange: (value: FormValue) => void; publications: PublicationOption[]; revealPath?: string; errors?: FieldError[];
}) {
  const field = (path: string, value: FormValue, onChange: (value: FormValue) => void, label?: string) =>
    <GrowthField path={`input.${path}`} value={value} onChange={onChange} errors={errors} revealPath={revealPath} label={label} />;
  return <div className={styles.workspace}>
    <h3>Rozwój piekarni</h3>
    {field('name', value.name, name => onChange({ ...value, name }))}
    <label className={styles.selectLabel} htmlFor="input-input.family.kind">Rodzina wariantu<select id="input-input.family.kind" value={value.family.kind} onChange={event => onChange({ ...value, family: familyDraft(event.target.value as Family['kind'], value.operational) })}>
      {Object.entries(growthFamilies).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
    </select></label>
    {field('family', value.family, family => onChange({ ...value, family }))}
    {field('baseline', value.baseline, baseline => onChange({ ...value, baseline }))}
    <p>Wzorzec operacyjny: {value.operational.name}. Sprawdź jego daty, publikacje i źródła przed obliczeniem.</p>
    <ScenarioWeekInputs growth value={value.operational} onChange={operational => onChange({ ...value, operational })} publications={publications} revealPath={revealPath} />
    {value.operational.openingWip.length > 0 && <ScenarioMonthInputs value={value.operational} onChange={operational => onChange({ ...value, operational })} publications={publications} revealPath={revealPath} path="input.operational.month" />}
    <section><h3>Horyzont i warunki rozwoju</h3><p>Podaj daty lokalne i źródła. Nie kopiujemy automatycznie tygodnia na miesiąc. Aby uzgodnić brak kosztu lub nakładu, podaj jawne zero ze źródłem.</p>
      {field('growth.horizon', value.growth.horizon, horizon => onChange({ ...value, growth: { ...value.growth, horizon } }))}
      {field('growth.taxBasis', value.growth.taxBasis, taxBasis => onChange({ ...value, growth: { ...value.growth, taxBasis } }))}
      {field('growth.calendar', value.growth.calendar, calendar => onChange({ ...value, growth: { ...value.growth, calendar } }))}
    </section>
    <section id="input-input.growth.cases" tabIndex={-1}><h3>Trzy przypadki ekonomiczne</h3><p>Stosuj te same identyfikatory założeń w trzech przypadkach. Daty wpływów i wydatków wpisuj oddzielnie od dat sprzedaży i kosztu.</p>
      {value.growth.cases.map(({ kind, ...row }, index) => <div key={kind}>{field(`growth.cases.${index}`, row, next => {
        if (next && typeof next === 'object' && !Array.isArray(next)) onChange({ ...value, growth: { ...value.growth, cases: value.growth.cases.map((row, i) => i === index ? { ...next, kind } : row) } });
      }, growthCaseLabels[kind])}</div>)}
    </section>
  </div>;
}
