import type { RawDraft } from '../schema';
import { Field, fieldId } from './controls';
import styles from './OrderWorkspace.module.css';

export default function CustomerSourceForm({ draft, onChange, identityLocked }: { draft: RawDraft; onChange: (draft: RawDraft) => void; identityLocked: boolean }) {
  const source = draft.source, customer = draft.customer;
  return <>
    <fieldset id={fieldId(['source'])}><legend>1. Pochodzenie przyjęcia</legend>
      <p>Wskaż własny numer przyjęcia, jeżeli źródło nie ma numeru. Nie rozpoznajemy automatycznie duplikatów między kanałami.</p>
      <Field label="Rodzaj źródła" path={['source', 'kind']} value={source.kind} onChange={kind => onChange({ ...draft, source: { ...source, kind } })} options={ [['form', 'Formularz'], ['email', 'E-mail — ręczna transkrypcja'], ['manual-source', 'Inne źródło — ręczna transkrypcja']] } />
      <fieldset disabled={identityLocked}><legend>Stała tożsamość przyjęcia {identityLocked ? '(zapisana)' : ''}</legend><div className={styles.grid}>
        {([['namespace', 'Przestrzeń źródła'], ['customerReference', 'Kontrahent w źródle'], ['orderReference', 'Numer przyjęcia / zamówienia źródłowego']] as const).map(([key, label]) => <Field key={key} label={label} path={['source', key]} value={source[key]} onChange={value => onChange({ ...draft, source: { ...source, [key]: value } })} />)}
      </div></fieldset>
      <details open={source.kind !== 'form'}><summary>Dokument i wybrany fragment źródła</summary>
        <p className={styles.notice}>Zapisz tylko niezbędny, wybrany fragment. Usuń zbędne dane osobowe, stopki i cudzą korespondencję. Treść nie jest automatycznie odczytywana ani wykonywana.</p>
        <div className={styles.grid}>{([['documentReference', 'Dokument źródłowy', 128], ['documentVersion', 'Wersja dokumentu źródłowego', 128], ['occurredAt', 'Czas źródła (ISO z offsetem, opcjonalny)', 40]] as const).map(([key, label, max]) => <Field key={key} label={label} max={max} path={['source', key]} value={source[key]} onChange={value => onChange({ ...draft, source: { ...source, [key]: value } })} />)}</div>
        <Field label="Wybrany fragment źródła" path={['source', 'excerpt']} value={source.excerpt} multiline max={16384} onChange={excerpt => onChange({ ...draft, source: { ...source, excerpt } })} />
      </details>
    </fieldset>
    <fieldset id={fieldId(['customer'])}><legend>2. Kontrahent i kontakt</legend><div className={styles.grid}>
      {([['reference', 'Identyfikator kontrahenta', 128], ['name', 'Nazwa kontrahenta', 200], ['contactName', 'Osoba kontaktowa', 200], ['contactRole', 'Rola kontaktu', 200], ['email', 'E-mail', 254], ['phone', 'Telefon', 64]] as const).map(([key, label, max]) => <Field key={key} label={label} max={max} path={['customer', key]} value={customer[key]} onChange={value => onChange({ ...draft, customer: { ...customer, [key]: value } })} />)}
    </div><p>Podaj co najmniej jeden kanał kontaktowy: e-mail lub telefon.</p></fieldset>
    <fieldset id={fieldId(['deadline'])}><legend>3. Realizacja i termin</legend>
      <Field label="Sposób realizacji" path={['fulfillment', 'mode']} value={draft.fulfillment.mode} options={ [['pickup', 'Odbiór'], ['delivery', 'Dostawa']] } onChange={mode => onChange({ ...draft, fulfillment: { ...draft.fulfillment, mode } })} />
      <Field label="Instrukcje realizacji" path={['fulfillment', 'instructions']} value={draft.fulfillment.instructions} multiline max={2000} onChange={instructions => onChange({ ...draft, fulfillment: { ...draft.fulfillment, instructions } })} />
      <p>Przepisz termin, strefę i offset ze źródła. Nie uzupełniamy automatycznie strefy ani nie przesuwamy daty.</p><div className={styles.grid}>
        {([['local', 'Termin lokalny (z sekundami)', 19], ['zone', 'Strefa IANA', 100], ['offset', 'Offset UTC', 6]] as const).map(([key, label, max]) => <Field key={key} label={label} max={max} path={['deadline', key]} value={draft.deadline[key]} onChange={value => onChange({ ...draft, deadline: { ...draft.deadline, [key]: value } })} />)}
      </div>
    </fieldset>
  </>;
}
