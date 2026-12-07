// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ScenarioComparison } from './ScenarioComparison';
import ScenarioWorkspace from './ScenarioWorkspace';
import type { PinnedGrowthRun, PinnedRun } from '../comparison';
import { newGrowthDraft } from './ScenarioGrowthInputs';
import { evaluateScenarioGrowth } from '../evaluate-growth';
import { reportGrowthSchema } from '../versioned';
import { weeklyFixture } from '../reference';
import { evaluateScenarioV2 } from '../evaluate-v2';
import { freezeRecipe } from '@/features/recipes/publication';
const actions = vi.hoisted(() => ({ list: vi.fn(), prepare: vi.fn(), save: vi.fn(), load: vi.fn(), observe: vi.fn() }));
vi.mock('../comparison.actions', () => ({ listComparisonOptionsAction: actions.list, prepareComparisonAction: actions.prepare, saveComparisonAction: actions.save, loadComparisonAction: actions.load, observeComparisonAction: actions.observe }));
vi.mock('../scenario.actions', () => ({ loadWorkspaceAction: vi.fn(async () => ({ ok: true, scenarios: [], publications: [], revision: null, run: null, revisions: [] })), saveScenarioAction: vi.fn(), runScenarioAction: vi.fn() }));
function run(id: number): PinnedRun {
  const input = weeklyFixture();
  const publications = input.products.map(product => ({ productId: product.id, publicationId: product.publicationId, versionKey: `${product.id}:1`, snapshot: freezeRecipe({ name: product.id, yield: 1, standalone: true, description: 'Test', process: [{ instruction: 'Etap' }], ingredients: [{ ingredient: { id: 1, name: 'Mąka', kind: 'flour', flourType: 'pszenna' }, mass: '500' }] }) }));
  const saved = { input, publications };
  return { runId: id, revisionId: id, revisionNumber: 1, scenarioKey: `variant-${id}`, fingerprint: 'a'.repeat(64), engineVersion: 'investment-scenario/2', body: { input: saved, output: evaluateScenarioV2(saved) } };
}
function growthRun(id: number): PinnedGrowthRun {
  const { body, ...identity } = run(id);
  const draft = newGrowthDraft(body.input.input);
  draft.name = `Rozwój ${id}`;
  draft.baseline = { id: 'baza', version: '1', description: 'Piekarnia', source: 'Notatka źródłowa', period: { start: '2026-11-01', end: '2026-11-30' } };
  draft.growth.horizon = { start: '2027-01-01', operatingStart: '2027-01-01', end: '2027-01-31' };
  draft.growth.cases.forEach(row => { row.rationale = 'Jawne założenia'; });
  if (id === 3) draft.family = { kind: 'second-store', roleId: 'seller', channel: 'sklep-2', transferMinutes: { status: 'missing', unit: 'min', reason: 'Brak okna transferu' }, transferWindow: { start: '08:00', end: '09:00', evidence: { status: 'missing', unit: 'day', reason: 'Brak okna transferu' } }, staffedSalesCapacity: { status: 'missing', unit: 'piece', reason: 'Brak danych o obsadzonej sprzedaży' } };
  const input = { input: draft, publications: body.input.publications };
  const output = evaluateScenarioGrowth(input);
  // These are already-qualified stored runs at the action boundary; U1 owns qualification arithmetic.
  if (id < 3) output.feasibility = { ...output.feasibility, status: 'feasible', cases: output.feasibility.cases.map(row => ({ ...row, status: 'feasible', reasons: [] })) };
  return { ...identity, engineVersion: 'investment-scenario/3', body: { input, output: reportGrowthSchema.parse(output) } };
}
beforeEach(() => {
  vi.resetAllMocks(); actions.list.mockResolvedValue({ ok: true, revisions: [1, 2].map(id => ({ id, number: 1, scenarioKey: `variant-${id}`, name: `Wariant ${id}` })), comparisons: [] });
  actions.prepare.mockImplementation(async ({ revisionId }) => ({ ok: true, run: run(revisionId) }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('reopens three pinned growth variants and counts only the qualified two', async () => {
  actions.load.mockResolvedValue({ ok: true, comparison: { comparisonKey: 'growth', runs: [growthRun(1), growthRun(2), growthRun(3)] } });
  render(<ScenarioComparison comparisonKey="growth" />);
  await screen.findByText('Wykonalne technologicznie: 2 z 3.');
  expect(screen.getAllByText('Wykonalność technologiczna niezweryfikowana').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByText('Różnice wejść i źródeł'));
  expect((await screen.findAllByText(/Brak danych o obsadzonej sprzedaży/)).length).toBeGreaterThan(0);
});
async function submitObservation() {
  fireEvent.change(await screen.findByLabelText('Zaobserwowana kwota (PLN)'), { target: { value: '1500,00' } });
  fireEvent.change(screen.getByLabelText('Źródło obserwacji'), { target: { value: 'Syntetyczny pomiar' } });
  fireEvent.change(screen.getByLabelText('Data pomiaru (po okresie)'), { target: { value: '2027-02-01' } });
  fireEvent.click(screen.getByLabelText(/Obserwacja dotyczy tej samej miary/));
  fireEvent.click(screen.getByRole('button', { name: 'Porównaj z obserwacją' }));
}
const compared = {
  ok: true, result: { status: 'compared', classification: 'synthetic', source: 'Syntetyczny pomiar', measuredAt: '2027-02-01',
    caseKind: 'base', metric: 'cashBalance', period: { start: '2027-01-01', end: '2027-01-31' }, unit: 'PLN', forecast: '2000.00', observed: '1500.00', delta: '-500.00', inRange: true },
};
it('compares a transient synthetic observation to the selected pinned run and invalidates the result on edit', async () => {
  actions.load.mockResolvedValue({ ok: true, comparison: { comparisonKey: 'growth', runs: [growthRun(1), growthRun(2)] } });
  actions.observe.mockResolvedValue(compared);
  render(<ScenarioComparison comparisonKey="growth" />);
  fireEvent.change(await screen.findByLabelText('Przypięty przebieg'), { target: { value: '2' } });
  await submitObservation();
  expect(actions.observe).toHaveBeenCalledWith({ comparisonKey: 'growth', runId: 2, observation: {
    caseKind: 'base', metric: 'cashBalance', period: { start: '2027-01-01', end: '2027-01-31' },
    basis: { baseline: { id: 'baza', version: '1', period: { start: '2026-11-01', end: '2026-11-30' } }, currency: 'PLN', taxBasis: 'gross' },
    unit: 'PLN', value: '1500.00', measuredAt: '2027-02-01', source: 'Syntetyczny pomiar', classification: 'synthetic',
  } });
  expect(await screen.findByText(/Obserwacja syntetyczna/)).toBeTruthy();
  expect(screen.getByText(/różnica \(obserwacja minus prognoza\): -500,00/)).toBeTruthy();
  expect(screen.getByText('Obserwacja mieści się w zapisanym zakresie założeń.')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Zaobserwowana kwota (PLN)'), { target: { value: '2000' } });
  expect(screen.queryByText(/Obserwacja syntetyczna/)).toBeNull();
});
it('clears the pinned growth data on an expired-session denial and discards a late observation on logout', async () => {
  actions.load.mockResolvedValue({ ok: true, comparison: { comparisonKey: 'growth', runs: [growthRun(1), growthRun(2)] } });
  let finish: (value: typeof compared) => void = () => {};
  actions.observe.mockResolvedValueOnce({ ok: false, category: 'denied', message: 'Sesja wygasła.' }).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
  render(<ScenarioComparison comparisonKey="growth" />);
  await submitObservation();
  await screen.findByText('Sesja wygasła.');
  expect(screen.queryByText('Wykonalne technologicznie: 2 z 2.')).toBeNull();
  expect(screen.queryByLabelText('Źródło obserwacji')).toBeNull();
  expect(screen.queryByRole('link', { name: /zaloguj/i })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Ponów odczyt porównania' }));
  await submitObservation();
  fireEvent.click(screen.getByRole('button', { name: 'Wyloguj i ukryj dane' }));
  await act(async () => finish(compared));
  expect(screen.queryByText(/Obserwacja syntetyczna/)).toBeNull();
  expect(screen.queryByLabelText('Źródło obserwacji')).toBeNull();
});
it('links missing input reasons in pinned reports to the corresponding editable variant', async () => {
  actions.load.mockResolvedValue({ ok: true, comparison: { comparisonKey: 'pinned', runs: [run(1), run(2)] } });
  render(<ScenarioComparison comparisonKey="pinned" />);
  await screen.findByText('Odczytano dokładnie zapisane przebiegi.');
  fireEvent.click(screen.getByText('Pełny zapisany raport: variant-1 · przebieg 1'));
  const links = within(screen.getAllByRole('article', { hidden: true })[0]).getAllByRole('link', { name: 'Uzupełnij podstawę' });
  expect(links.length).toBeGreaterThan(0);
  expect(links.every(link => link.getAttribute('href') === '/investment-scenarios/variant-1')).toBe(true);
  expect(document.querySelector('a[href="#scenario-inputs"]')).toBeNull();
});
it('recomputes two distinct saved revisions before selection and retries an unconfirmed save unchanged', async () => {
  actions.save.mockRejectedValueOnce(new Error('lost confirmation')).mockResolvedValueOnce({ ok: true, comparisonKey: 'saved-pair' });
  render(<ScenarioComparison revisionId={1} />);
  await screen.findByRole('option', { name: /Wariant 1/ });
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByText(/Wybrano: variant-1/);
  fireEvent.change(screen.getByLabelText('Zapisana wersja do porównania'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByText(/Wybrano: variant-2/);
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz niezmienne porównanie' }));
  await screen.findByRole('alert');
  expect(screen.queryByRole('link', { name: 'Otwórz zapisane porównanie' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz niezmienne porównanie' }));
  await screen.findByRole('link', { name: 'Otwórz zapisane porównanie' });
  expect(actions.save.mock.calls[0][0]).toEqual(actions.save.mock.calls[1][0]);
  expect(actions.save.mock.calls[0][0].runIds).toEqual([1, 2]);
});
it('clears a pinned comparison on logout and ignores its late read', async () => {
  let finish: (data: { ok: true; comparison: { comparisonKey: string; runs: PinnedRun[] } }) => void = () => {};
  actions.load.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
  render(<ScenarioComparison comparisonKey="pinned" />);
  fireEvent.click(screen.getByRole('button', { name: 'Wyloguj i ukryj dane' }));
  expect(fetch).toHaveBeenCalledWith('/api/users/logout', { method: 'POST', redirect: 'error' });
  await act(async () => finish({ ok: true, comparison: { comparisonKey: 'pinned', runs: [run(1), run(2)] } }));
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Wylogowano.'));
  expect(screen.queryByRole('button', { name: 'Ponów odczyt porównania' })).toBeNull();
  expect(screen.queryByRole('heading', { name: /Różnice wejść/ })).toBeNull();
});
it('does not select an unconfirmed run and keeps its request identity for retry', async () => {
  actions.prepare.mockRejectedValueOnce(new Error('lost confirmation')).mockResolvedValueOnce({ ok: true, run: run(1) });
  render(<ScenarioComparison revisionId={1} />);
  await screen.findByRole('option', { name: /Wariant 1/ });
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByRole('alert');
  expect(screen.queryByText(/Wybrano:/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByText(/Wybrano: variant-1/);
  expect(actions.prepare.mock.calls[0][0]).toEqual(actions.prepare.mock.calls[1][0]);
});
it('workspace logout clears both selected variants and ignores a late comparison save', async () => {
  let finish: (value: { ok: true; comparisonKey: string }) => void = () => {};
  actions.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
  render(<ScenarioWorkspace scenarioKey={null} />);
  await screen.findByRole('option', { name: /Wariant 1/ });
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByText(/Wybrano: variant-1/);
  fireEvent.change(screen.getByLabelText('Zapisana wersja do porównania'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Przelicz i dodaj do porównania' }));
  await screen.findByText(/Wybrano: variant-2/);
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz niezmienne porównanie' }));
  fireEvent.click(screen.getByRole('button', { name: 'Wyloguj i ukryj dane' }));
  expect(screen.queryByRole('region', { name: 'Porównania zapisanych wariantów' })).toBeNull();
  await act(async () => finish({ ok: true, comparisonKey: 'late-save' }));
  expect(screen.queryByRole('link', { name: 'Otwórz zapisane porównanie' })).toBeNull();
  expect(screen.queryByText(/Wybrano:/)).toBeNull();
});
