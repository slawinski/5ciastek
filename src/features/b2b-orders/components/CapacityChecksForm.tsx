import type { ManualCheck, RawDraft } from '../schema';
import { Field, units, fieldId } from './controls';
import styles from './OrderWorkspace.module.css';

export default function CapacityChecksForm({ checks, items, onChange }: { checks: RawDraft['checks']; items: RawDraft['items']; onChange: (checks: RawDraft['checks']) => void }) {
  return <section><h3>6. Ręczne sprawdzenia zdolności</h3><p>To nie jest solver ani rezerwacja. Brak danych nie oznacza zera. Każde źródło opisuje pozostałą zdolność po uwzględnieniu dotychczasowych zobowiązań.</p>
    {(['WRK', 'OPT', 'STK'] as const).map(kind => {
      const check = checks[kind], path = ['checks', kind];
      const change = (next: ManualCheck) => onChange({ ...checks, [kind]: next });
      return <fieldset key={kind} id={fieldId(path)}><legend>{kind} — { { WRK: 'ludzie', OPT: 'produkcja', STK: 'surowce' }[kind] }</legend>
        <Field label={`Stan ${kind}`} path={[...path, 'state']} value={check.state} options={ [['missing', 'Brak danych'], ['unverified', 'Niezweryfikowane'], ['failed', 'Błąd źródła'], ['supported', 'Źródło potwierdza zakres'], ['limited', 'Udokumentowane ograniczenie']] } onChange={state => {
          if (state === 'supported' || state === 'limited') change(check.state === 'supported' || check.state === 'limited' ? { ...check, state } : { state, basis: check.basis, sourceReference: '', sourceVersion: '', checkedAt: '', validUntil: '', deadline: '', lineIds: [], fullMix: false, accountedCommitments: '', residuals: [] });
          else if (state) change({ state, basis: check.basis });
        }} />
        <Field label={`Podstawa ${kind}`} path={[...path, 'basis']} value={check.basis} multiline max={2000} onChange={basis => change({ ...check, basis })} />
        {(check.state === 'supported' || check.state === 'limited') && <>
          <div className={styles.grid}>{([['sourceReference', 'Źródło', 128], ['sourceVersion', 'Wersja źródła', 128], ['checkedAt', 'Sprawdzono (ISO z offsetem)', 40], ['validUntil', 'Aktualne do (ISO z offsetem)', 40], ['deadline', 'Obejmowany termin (ISO z offsetem)', 40]] as const).map(([key, label, max]) => <Field key={key} label={`${label} ${kind}`} path={[...path, key]} value={check[key]} max={max} onChange={value => change({ ...check, [key]: value })} />)}</div>
          <Field label={`Uwzględnione zobowiązania ${kind}`} path={[...path, 'accountedCommitments']} value={check.accountedCommitments} multiline max={2000} onChange={accountedCommitments => change({ ...check, accountedCommitments })} />
          <fieldset id={fieldId([...path, 'lineIds'])}><legend>Zakres pozycji {kind}</legend>
            {!items.length && <p>Najpierw dodaj pozycje zamówienia.</p>}
            {items.map((item, index) => <label key={item.id}><input type="checkbox" checked={check.lineIds.includes(item.id)} onChange={event => change({ ...check, lineIds: event.target.checked ? [...check.lineIds, item.id] : check.lineIds.filter(id => id !== item.id) })} />{kind}: obejmuje pozycję {index + 1} — {item.sku || 'brak SKU'} ({item.id})</label>)}
          </fieldset>
          <label><input type="checkbox" checked={check.fullMix} onChange={event => change({ ...check, fullMix: event.target.checked })} />{kind}: źródło jawnie obejmuje pełny proponowany zestaw</label>
          <details open={check.residuals.length > 0}><summary>Opcjonalne pozostałe ilości {kind} — wyłącznie w jednostkach umowy</summary>
            {items.map((item, index) => {
              const residual = check.residuals.find(row => row.lineId === item.id);
              return <fieldset key={item.id}><legend>{kind}: pozostała zdolność pozycji {index + 1} ({item.sku || 'brak SKU'})</legend>
                <label><input type="checkbox" checked={!!residual} onChange={event => change({ ...check, residuals: event.target.checked ? [...check.residuals, { lineId: item.id, quantity: '', unit: '' }] : check.residuals.filter(row => row.lineId !== item.id) })} />Podaj pozostałą ilość {kind} dla pozycji {index + 1}</label>
                {residual && <div className={styles.grid}>
                  <Field label={`Pozostała ilość ${kind} pozycji ${index + 1}`} path={[...path, 'residuals', item.id, 'quantity']} value={residual.quantity} max={26} onChange={quantity => change({ ...check, residuals: check.residuals.map(row => row.lineId === item.id ? { ...row, quantity } : row) })} />
                  <Field label={`Jednostka pozostałej ilości ${kind} pozycji ${index + 1}`} path={[...path, 'residuals', item.id, 'unit']} value={residual.unit} options={units} onChange={unit => change({ ...check, residuals: check.residuals.map(row => row.lineId === item.id ? { ...row, unit } : row) })} />
                </div>}
              </fieldset>;
            })}
          </details>
        </>}
      </fieldset>;
    })}
  </section>;
}
