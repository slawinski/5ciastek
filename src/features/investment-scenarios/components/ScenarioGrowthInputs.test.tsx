// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { useState } from 'react';
import { weeklyFixture } from '../reference';
import { scenarioGrowthSchema, type ScenarioGrowthInput } from '../schema-growth';
import { newGrowthDraft, ScenarioGrowthInputs } from './ScenarioGrowthInputs';

afterEach(cleanup);
const families = [
  ['additional-person', 'Dodatkowa osoba', 'headcount', 'Liczba osób'],
  ['additional-shift', 'Dodatkowa zmiana', 'handoff', 'Przekazanie pracy'],
  ['mixer', 'Miesiarka', 'setupMinutes', 'Czas ustawienia'],
  ['retarder', 'Retarder', 'technologicalWindowMinutes', 'Okno technologiczne (min)'],
  ['oven', 'Piec', 'turnaroundMinutes', 'Czas między wypiekami'],
  ['second-store', 'Drugi sklep', 'staffedSalesCapacity', 'Zdolność obsadzonej sprzedaży'],
  ['b2b-growth', 'Wzrost B2B', 'packingCapacity', 'Zdolność pakowania'],
] as const;

it.each(families)('round-trips an edited family constraint for %s with all three cases', (kind, label, key, legend) => {
  const draft = newGrowthDraft(weeklyFixture());
  draft.name = 'Rozwój';
  draft.baseline = { id: 'baza', description: 'Piekarnia', version: '1', source: 'Źródło bazowe', period: { start: '2026-11-01', end: '2026-11-30' } };
  draft.growth.horizon = { start: '2027-01-01', operatingStart: '2027-01-01', end: '2027-01-31' };
  draft.growth.cases.forEach(row => { row.rationale = 'Jawne dane syntetyczne'; });
  let edited = draft;
  function Editor() {
    const [value, setValue] = useState(draft);
    return <ScenarioGrowthInputs publications={[]} value={value} onChange={next => { edited = next as ScenarioGrowthInput; setValue(edited); }} />;
  }
  const view = render(<Editor />);
  fireEvent.change(screen.getByLabelText('Rodzina wariantu'), { target: { value: kind } });
  const family = screen.getByText('Dowody dla rodziny wariantu');
  fireEvent.click(family);
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  if (kind === 'mixer') edit('Model', 'M1');
  if (kind === 'oven') edit('Komora wypieku', 'Komora 1');
  if (kind === 'second-store' || kind === 'b2b-growth') {
    edit('Kanał sprzedaży', 'kanał-2');
    const window = screen.getByText(kind === 'second-store' ? 'Okno transferu' : 'Okno wysyłki');
    fireEvent.click(window);
    const fields = within(window.parentElement!);
    fireEvent.change(fields.getByLabelText('Początek'), { target: { value: '08:00' } });
    fireEvent.change(fields.getByLabelText('Koniec'), { target: { value: '09:00' } });
  }
  const source = within(screen.getByRole('group', { name: legend }));
  fireEvent.change(source.getByLabelText('Powód braku'), { target: { value: 'Notatka o brakującym dowodzie' } });
  const saved = scenarioGrowthSchema.parse(JSON.parse(JSON.stringify(edited)));
  expect(saved.family).toMatchObject({ kind, [key]: { status: 'missing', reason: 'Notatka o brakującym dowodzie' } });
  view.unmount();
  render(<ScenarioGrowthInputs publications={[]} value={saved} onChange={() => {}} revealPath={`input.family.${key}.reason`} />);
  expect((screen.getByLabelText('Rodzina wariantu') as HTMLSelectElement).selectedOptions[0].textContent).toBe(label);
  expect(within(screen.getByRole('group', { name: legend })).getByDisplayValue('Notatka o brakującym dowodzie')).toBeTruthy();
  for (const kind of ['Pesymistyczny', 'Bazowy', 'Optymistyczny']) expect(screen.getByText(kind)).toBeTruthy();
});
