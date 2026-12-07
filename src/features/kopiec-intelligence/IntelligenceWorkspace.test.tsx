// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import IntelligenceWorkspace from './IntelligenceWorkspace';
import type { RunReview } from './analysis';

const { load, analyze, save, reopen } = vi.hoisted(() => ({ load: vi.fn(), analyze: vi.fn(), save: vi.fn(), reopen: vi.fn() }));
vi.mock('./intelligence.actions', () => ({
  loadIntelligenceAction: load, analyzeIntelligenceAction: analyze,
  saveIntelligenceDraftAction: save, reopenIntelligenceDraftAction: reopen,
}));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const question = 'Wydajność pieca';
const createdAt = '2026-12-07T10:00:00Z';
const content = {
  kind: 'excerpt', title: 'Piec testowy', text: '<em>Treść syntetyczna</em>', locator: 'str. 6',
  coverage: 'Mała piekarnia', limits: 'Inny model pieca', claim: question, rightsAttested: true,
} as const;
const evidence = { id: 8, content, status: 'approved', history: [], createdAt };
const pin = { scenarioKey: 'example', revisionId: 2, runId: 3 };
const binding = 'owner-a-session';
const qualified = { status: 'qualified', value: '120000.00', unit: 'PLN', basis: 'Nakłady', reasons: [], period: '2026-11' } as const;
const run: RunReview = {
  status: 'available', pin, basis: 'Nakład / nadwyżka', period: '2026-11',
  outlay: { ...qualified, reasons: [] }, recurringCash: { ...qualified, value: '2000.00', reasons: [] },
  repeatability: null, payback: { status: 'calculated', months: '60.00', reasons: [] },
};
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('sends only citation IDs and owner text in a pinned save, then refreshes withdrawn content on reopen', async () => {
  load.mockResolvedValue({ ok: true, data: { evidence: [evidence], drafts: [], run } });
  analyze.mockResolvedValue({ ok: true, data: { question, citations: [{ id: 8, status: 'available', content }], run } });
  save.mockResolvedValue({ ok: true, data: { id: 12, createdAt } });
  const draftFields = { question, runPin: pin, citationIds: [8], hypothesis: 'Próba na własnym piecu', measurementPlan: 'Policz wsady w tygodniu' };
  reopen.mockResolvedValue({ ok: true, data: {
    draft: { id: 12, content: draftFields, citations: [{ id: 8, status: 'unavailable' }], run },
    evidence: [{ ...evidence, content: null, status: 'withdrawn' }],
  } });

  render(<IntelligenceWorkspace binding={binding} pin={pin} invalidPin={false} />);
  expect(await screen.findByText('Prosty zwrot: 60.00 miesięcy')).toBeTruthy();
  change('Temat lub pytanie decyzyjne', question);
  click('Szukaj dopasowań w zatwierdzonych źródłach');
  const review = within(screen.getByRole('region', { name: 'Sprawdź założenie' }));
  expect(await review.findByText(content.text)).toBeTruthy();
  expect(review.getByText(content.locator)).toBeTruthy();
  expect(review.getByText(content.limits)).toBeTruthy();
  change('Hipoteza', draftFields.hypothesis);
  change('Plan pomiaru', draftFields.measurementPlan);
  click('Zapisz szkic');
  await screen.findByText(/Zapisano szkic nr 12/);
  expect(save.mock.calls[0][1].draft).toEqual(draftFields);
  expect(analyze).toHaveBeenCalledWith(binding, { question, runPin: pin });
  click('Otwórz szkic nr 12');
  const draft = within(await screen.findByRole('article', { name: 'Szkic nr 12' }));
  expect(reopen).toHaveBeenCalledWith(binding, 12);
  expect(draft.getByText('Cytowanie niedostępne.')).toBeTruthy();
  expect(draft.getByText(draftFields.measurementPlan)).toBeTruthy();
  expect(screen.queryByText(content.text)).toBeNull();
});

it('displays stored missing rent, abstains without approved evidence and requires a fresh search on conflict', async () => {
  const gap = { ...run, payback: { status: 'unverified', months: null, reasons: ['rent: brak źródłowej wartości PLN dla 2026-11.'] } };
  load.mockResolvedValue({ ok: true, data: { evidence: [], drafts: [], run: gap } });
  analyze.mockResolvedValue({ ok: true, data: { question, citations: [], run: gap } });
  save.mockResolvedValue({ ok: false, category: 'conflict' });

  render(<IntelligenceWorkspace binding={binding} pin={pin} invalidPin={false} />);
  expect(await screen.findByText('Prosty zwrot: niezweryfikowany')).toBeTruthy();
  expect(screen.getByText(/rent: brak/)).toBeTruthy();
  expect(screen.queryByText(/miesięcy/)).toBeNull();
  change('Temat lub pytanie decyzyjne', question);
  click('Szukaj dopasowań w zatwierdzonych źródłach');
  expect(await screen.findByText(/Brak pasujących zatwierdzonych źródeł/)).toBeTruthy();
  change('Hipoteza', 'Próba');
  change('Plan pomiaru', 'Porównaj z tygodniem odniesienia');
  click('Zapisz szkic');
  expect((await screen.findByRole('alert')).textContent).toMatch(/ponów wyszukiwanie/);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Zapisz szkic' }).disabled).toBe(true);
  expect(screen.getByLabelText<HTMLTextAreaElement>('Plan pomiaru').value).toBe('Porównaj z tygodniem odniesienia');
});

it('drops private forms and a pending response when the tab is hidden and the session changes', async () => {
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  let finish!: (value: unknown) => void;
  analyze.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  load.mockResolvedValueOnce({ ok: true, data: { evidence: [evidence], drafts: [], run } });
  try {
    render(<IntelligenceWorkspace binding={binding} pin={pin} invalidPin={false} />);
    await screen.findByText(content.text);
    change('Tytuł źródła', 'Prywatny niezapisany tytuł');
    change('Hipoteza', 'Prywatna hipoteza');
    change('Temat lub pytanie decyzyjne', question);
    click('Szukaj dopasowań w zatwierdzonych źródłach');

    visibility.mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.queryByText(content.text)).toBeNull();
    expect(screen.queryByLabelText('Tytuł źródła')).toBeNull();
    expect(screen.queryByLabelText('Hipoteza')).toBeNull();
    await act(async () => finish({ ok: true, data: { question, citations: [{ id: 8, status: 'available', content }], run } }));
    expect(screen.queryByText(content.text)).toBeNull();

    let finishRevalidation!: (value: unknown) => void;
    load.mockReturnValueOnce(new Promise(resolve => { finishRevalidation = resolve; }))
      .mockResolvedValueOnce({ ok: false, category: 'denied' });
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    fireEvent.focus(window);
    expect((await screen.findByRole('alert')).textContent).toContain('Brak dostępu');
    expect(load.mock.calls).toEqual([[binding, pin], [binding, pin], [binding, pin]]);
    await act(async () => finishRevalidation({ ok: true, data: { evidence: [evidence], drafts: [], run } }));
    expect(screen.queryByLabelText('Tytuł źródła')).toBeNull();
    expect(screen.queryByText(content.text)).toBeNull();
  } finally { visibility.mockRestore(); }
});
