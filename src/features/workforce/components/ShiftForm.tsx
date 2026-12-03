import Button from '@/components/Button';
import { InputField } from '@/components/InputField';
import { paymentSchema, type ShiftInput, type WorkerInput } from '../schema';
import { emptyPoint, fieldId, IntervalFields } from './WorkerForm';
export default function ShiftForm({ shift, index, workers, onChange, onRemove }: { shift: ShiftInput; index: number; workers: WorkerInput[]; onChange: (shift: ShiftInput) => void; onRemove: () => void }) {
  const path = `shifts.${index}`;
  return <fieldset><legend>Zmiana {index + 1}</legend><label htmlFor={fieldId(`${path}.workerId`)}>Osoba zmiany {index + 1}</label><select id={fieldId(`${path}.workerId`)} value={shift.workerId} onChange={event => onChange({ ...shift, workerId: event.target.value })}><option value="">Wybierz osobę</option>{workers.map(worker => <option key={worker.id} value={worker.id}>{worker.label || 'Nienazwana osoba'}</option>)}</select>
    <IntervalFields path={path} value={shift} onChange={value => onChange({ ...shift, ...value })} />
    <InputField id={fieldId(`${path}.positionLabel`)} name={`${path}.positionLabel`} label={`Ręczny opis powiązania zmiany ${index + 1} (bez integracji PLN)`} value={shift.positionLabel} onChange={event => onChange({ ...shift, positionLabel: event.target.value })} />
    {shift.breaks.map((pause, i) => <fieldset key={pause.id}><legend>Przerwa {i + 1} zmiany {index + 1}</legend><IntervalFields path={`${path}.breaks.${i}`} value={pause} onChange={value => onChange({ ...shift, breaks: shift.breaks.map(row => row.id === pause.id ? { ...row, ...value } : row) })} />
      <InputField id={fieldId(`${path}.breaks.${i}.kind`)} name={`${path}.breaks.${i}.kind`} label={`Rodzaj przerwy ${i + 1} zmiany ${index + 1}`} value={pause.kind} onChange={event => onChange({ ...shift, breaks: shift.breaks.map(row => row.id === pause.id ? { ...row, kind: event.target.value } : row) })} />
      <label htmlFor={fieldId(`${path}.breaks.${i}.payment`)}>Reguła płatności przerwy {i + 1} zmiany {index + 1}</label><select id={fieldId(`${path}.breaks.${i}.payment`)} value={pause.payment} onChange={event => onChange({ ...shift, breaks: shift.breaks.map(row => row.id === pause.id ? { ...row, payment: paymentSchema.parse(event.target.value) } : row) })}><option value="unknown">Nieznana</option><option value="paid">Zadana: płatna</option><option value="unpaid">Zadana: niepłatna</option></select><Button type="button" onClick={() => onChange({ ...shift, breaks: shift.breaks.filter(row => row.id !== pause.id) })}>Usuń przerwę {i + 1} zmiany {index + 1}</Button>
    </fieldset>)}
    <Button type="button" onClick={() => onChange({ ...shift, breaks: [...shift.breaks, { id: crypto.randomUUID(), start: emptyPoint(), end: emptyPoint(), kind: 'przerwa', payment: 'unknown' }] })}>Dodaj przerwę zmiany {index + 1}</Button><Button type="button" onClick={onRemove}>Usuń zmianę {index + 1}</Button>
  </fieldset>;
}
