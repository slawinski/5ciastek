import Button from '@/components/Button';
import type { RawDraft, RawAgreementRow } from '../schema';
import type { OrderMetadata } from '../read';
import { Field, bases, units, fieldId, newAgreementRow } from './controls';
import styles from './OrderWorkspace.module.css';

export default function ContractForm({ draft, onChange, publications }: { draft: RawDraft; onChange: (draft: RawDraft) => void; publications: OrderMetadata['options'] }) {
  const agreement = draft.agreement;
  const changeRow = (id: string, patch: Partial<RawAgreementRow>) => onChange({ ...draft, agreement: { ...agreement, rows: agreement.rows.map(row => row.id === id ? { ...row, ...patch } : row) } });
  return <fieldset id={fieldId(['agreement'])}><legend>4. Jawne warunki umowy</legend>
    <p>Warunki przepisz z właściwej umowy. Publikacja identyfikuje produkt; nie dostarcza ceny, MOQ ani interpretacji.</p>
    <div className={styles.grid}>
      {([['reference', 'Numer umowy'], ['version', 'Wersja umowy'], ['customerReference', 'Kontrahent umowy'], ['validFrom', 'Obowiązuje od (ISO z offsetem)'], ['validUntil', 'Obowiązuje do (ISO z offsetem)']] as const).map(([key, label]) => <Field key={key} label={label} max={key === 'validFrom' || key === 'validUntil' ? 40 : 128} path={['agreement', key]} value={agreement[key]} onChange={value => onChange({ ...draft, agreement: { ...agreement, [key]: value } })} />)}
      <Field label="Granice okresu" path={['agreement', 'boundary']} value={agreement.boundary} options={ [['closed', 'Domknięte — oba końce włącznie']] } onChange={boundary => onChange({ ...draft, agreement: { ...agreement, boundary } })} />
      <Field label="Zastosowanie okresu" path={['agreement', 'applicability']} value={agreement.applicability} options={ [['deadline', 'Według terminu realizacji']] } onChange={applicability => onChange({ ...draft, agreement: { ...agreement, applicability } })} />
    </div>
    <Field label="Poświadczenie źródła warunków" path={['agreement', 'attestation']} multiline max={2000} value={agreement.attestation} onChange={attestation => onChange({ ...draft, agreement: { ...agreement, attestation } })} />
    <div id={fieldId(['agreement', 'rows'])} tabIndex={-1} />
    {agreement.rows.map((row, index) => {
      const n = index + 1, path = ['agreement', 'rows', row.id];
      const options: [string, string][] = publications.map(p => [p.id.toString(), `${p.name} · ${p.versionKey} (#${p.id})`]);
      if (row.publicationId !== null && !publications.some(publication => publication.id === row.publicationId)) options.push([String(row.publicationId), `Zapisany identyfikator #${row.publicationId} — metadane poza odczytaną stroną / niedostępne`]);
      return <fieldset key={row.id} id={fieldId(path)} tabIndex={-1}><legend>Warunki SKU {n}</legend><p>Identyfikator warunków: {row.id}</p><div className={styles.grid}>
        <Field label={`SKU umowy ${n}`} path={[...path, 'sku']} value={row.sku} onChange={sku => changeRow(row.id, { sku })} />
        <Field label={`Publikacja umowy ${n}`} path={[...path, 'publicationId']} value={row.publicationId?.toString() ?? ''} options={options} onChange={value => changeRow(row.id, { publicationId: value ? Number(value) : null })} />
        <Field label={`Jednostka umowy ${n}`} path={[...path, 'unit']} value={row.unit} options={units} onChange={unit => changeRow(row.id, { unit })} />
        <Field label={`Cena umowy PLN ${n}`} path={[...path, 'unitPricePLN']} value={row.unitPricePLN} max={26} onChange={unitPricePLN => changeRow(row.id, { unitPricePLN })} />
        <Field label={`Waluta umowy ${n}`} path={[...path, 'currency']} value={row.currency} options={ [['PLN', 'PLN']] } onChange={currency => changeRow(row.id, { currency })} />
        <Field label={`Podstawa ceny umowy ${n}`} path={[...path, 'basis']} value={row.basis} options={bases} onChange={basis => changeRow(row.id, { basis })} />
        <Field label={`MOQ umowy ${n}`} path={[...path, 'moq']} value={row.moq} max={26} onChange={moq => changeRow(row.id, { moq })} />
        <Field label={`Jednostka MOQ ${n}`} path={[...path, 'moqUnit']} value={row.moqUnit} options={units} onChange={moqUnit => changeRow(row.id, { moqUnit })} />
        <Field label={`Agregacja MOQ ${n}`} path={[...path, 'aggregation']} value={row.aggregation} options={ [['per-sku-order', 'Łącznie per SKU w tym zamówieniu']] } onChange={aggregation => changeRow(row.id, { aggregation })} />
      </div>
      <details open={row.gramsPerPiece !== null}><summary>Opcjonalna źródłowa masa handlowa sztuki — przeliczenia sztuki ↔ masa</summary>
        <p>Nie jest to masa ciasta z receptury. Wymaga osobnego źródła i wersji.</p>
        <label><input type="checkbox" checked={row.gramsPerPiece !== null} onChange={event => changeRow(row.id, { gramsPerPiece: event.target.checked ? { grams: '', sourceReference: '', sourceVersion: '' } : null })} />Podaj masę handlową dla warunków {n}</label>
        {row.gramsPerPiece && <div className={styles.grid}>{([['grams', `Masa sztuki w g ${n}`], ['sourceReference', `Źródło masy sztuki ${n}`], ['sourceVersion', `Wersja źródła masy sztuki ${n}`]] as const).map(([key, label]) => <Field key={key} label={label} path={[...path, 'gramsPerPiece', key]} value={row.gramsPerPiece![key]} max={key === 'grams' ? 26 : 128} onChange={value => changeRow(row.id, { gramsPerPiece: { ...row.gramsPerPiece!, [key]: value } })} />)}</div>}
      </details>
      <Button type="button" onClick={() => onChange({ ...draft, agreement: { ...agreement, rows: agreement.rows.filter(other => other.id !== row.id) } })}>Usuń warunki SKU {n}</Button>
      </fieldset>;
    })}
    <Button type="button" disabled={agreement.rows.length >= 100} onClick={() => onChange({ ...draft, agreement: { ...agreement, rows: [...agreement.rows, newAgreementRow()] } })}>Dodaj warunki SKU</Button>
  </fieldset>;
}
