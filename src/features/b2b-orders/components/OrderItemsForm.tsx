import Button from '@/components/Button';
import type { RawDraft, RawItem } from '../schema';
import { Field, bases, units, fieldId, newItem } from './controls';
import styles from './OrderWorkspace.module.css';

export default function OrderItemsForm({ draft, onChange }: { draft: RawDraft; onChange: (draft: RawDraft) => void }) {
  const change = (id: string, patch: Partial<RawItem>) => onChange({ ...draft, items: draft.items.map(item => item.id === id ? { ...item, ...patch } : item) });
  return <fieldset id={fieldId(['items'])} tabIndex={-1}><legend>5. Zamawiane pozycje</legend><p>Zamawiana cena, SKU i ilość pozostają odrębne od warunków umowy. Używaj kropki dziesiętnej; nie zaokrąglamy danych.</p>
    {draft.items.map((item, index) => {
      const n = index + 1, path = ['items', item.id];
      return <fieldset key={item.id} id={fieldId(path)} tabIndex={-1}><legend>Pozycja {n}</legend><p>Identyfikator pozycji: {item.id}</p><div className={styles.grid}>
        <Field label={`Warunki dla pozycji ${n}`} path={[...path, 'contractRowId']} value={item.contractRowId} options={draft.agreement.rows.map(row => [row.id, `${row.sku || 'Brak SKU'} · ${row.id}`])} onChange={contractRowId => change(item.id, { contractRowId })} />
        <Field label={`SKU pozycji ${n}`} path={[...path, 'sku']} value={item.sku} onChange={sku => change(item.id, { sku })} />
        <Field label={`Ilość pozycji ${n}`} path={[...path, 'quantity']} value={item.quantity} max={26} onChange={quantity => change(item.id, { quantity })} />
        <Field label={`Jednostka pozycji ${n}`} path={[...path, 'unit']} value={item.unit} options={units} onChange={unit => change(item.id, { unit })} />
        <Field label={`Cena pozycji PLN ${n}`} path={[...path, 'unitPricePLN']} value={item.unitPricePLN} max={26} onChange={unitPricePLN => change(item.id, { unitPricePLN })} />
        <Field label={`Waluta pozycji ${n}`} path={[...path, 'currency']} value={item.currency} options={ [['PLN', 'PLN']] } onChange={currency => change(item.id, { currency })} />
        <Field label={`Podstawa ceny pozycji ${n}`} path={[...path, 'basis']} value={item.basis} options={bases} onChange={basis => change(item.id, { basis })} />
      </div><Button type="button" onClick={() => onChange({ ...draft, items: draft.items.filter(other => other.id !== item.id) })}>Usuń pozycję {n}</Button></fieldset>;
    })}
    <Button type="button" disabled={draft.items.length >= 100} onClick={() => onChange({ ...draft, items: [...draft.items, newItem()] })}>Dodaj pozycję</Button>
  </fieldset>;
}
