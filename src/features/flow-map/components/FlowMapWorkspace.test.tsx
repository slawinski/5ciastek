// @vitest-environment jsdom
import { Blob as NodeBlob } from 'node:buffer';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import FlowMapPage from '@/app/(app)/flow-map/page';
import { createFlowMapFixture, createFlowMapFixtureInput } from '../fixtures';
import type { FlowMapScenario } from '../fixtures';
import * as geometryModule from '../geometry';
import { projectFlowMap } from '../projection';
import { parseFlowMapJson } from '../validation';
import { FlowMapWorkspace } from './FlowMapWorkspace';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (scenario: string, seed = '1') => {
  fireEvent.change(screen.getByLabelText('Scenariusz'), { target: { value: scenario } });
  fireEvent.change(screen.getByLabelText('Seed (0–4294967295)'), { target: { value: seed } });
  click('Zastosuj scenariusz i seed');
};
const progress = () => screen.getByLabelText('Postęp zdarzeń').textContent;
const fileInput = () => screen.getByLabelText('Plik demonstracji JSON');
function file(text: string, name = 'demo.json') {
  const blob = new NodeBlob([text], { type: 'application/json' });
  const result = new File([text], name, { type: 'application/json' });
  Object.defineProperty(result, 'arrayBuffer', { configurable: true, value: () => blob.arrayBuffer() });
  return result;
}
async function upload(candidate: File) {
  await act(async () => { fireEvent.change(fileInput(), { target: { files: [candidate] } }); });
}
let blobs: Blob[];
let createUrl: ReturnType<typeof vi.fn>;
let revokeUrl: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.useFakeTimers();
  blobs = [];
  vi.stubGlobal('Blob', NodeBlob);
  createUrl = vi.fn((blob: Blob) => { blobs.push(blob); return `blob:demo-${blobs.length}`; });
  revokeUrl = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createUrl });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeUrl });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('No network is permitted'); }));
});
afterEach(() => { cleanup(); expect(fetch).not.toHaveBeenCalled(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('server-renders the actual public page identically across wall-clock dates without starting playback', () => {
  vi.setSystemTime(new Date('2000-01-01T00:00:00Z'));
  const first = renderToString(<FlowMapPage />);
  vi.setSystemTime(new Date('2050-01-01T00:00:00Z'));
  expect(renderToString(<FlowMapPage />)).toBe(first);
  expect(first).toContain('2026-12-04T08:00:00.000Z');
  expect(first).toContain('Gotowe');
  expect(first).toContain('Potwierdzenie lokalnego odczytu:');
  expect(first).toContain('niepotwierdzone');
  expect(vi.getTimerCount()).toBe(0);
});

it('starts fixed A/1 ready at cursor zero; uses actual scenario/seed/play/pause/step/restart handlers', () => {
  render(<FlowMapPage />);
  expect(progress()).toBe(`0 / ${createFlowMapFixture('A', 1).events.length}`);
  expect(screen.getByLabelText('Stan odtwarzania').textContent).toBe('Gotowe');
  expect(screen.getAllByText('SYMULACJA').length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Potwierdzenie lokalnego odczytu: niepotwierdzone/).length).toBeGreaterThan(0);
  for (const scenario of ['B', 'C', 'D', 'A'] satisfies FlowMapScenario[]) {
    choose(scenario, '0');
    expect(progress()).toBe(`0 / ${createFlowMapFixture(scenario, 0).events.length}`);
    click('Krok');
    expect(progress()).toMatch(/^1 \/ /);
    click('Restart');
    expect(progress()).toMatch(/^0 \/ /);
  }
  fireEvent.change(screen.getByLabelText('Seed (0–4294967295)'), { target: { value: '4294967296' } });
  click('Zastosuj scenariusz i seed');
  expect(screen.getByRole('alert').textContent).toContain('Seed');
  expect(screen.getByLabelText('Seed (0–4294967295)').getAttribute('aria-invalid')).toBe('true');
  choose('B', '4294967295');
  const b = createFlowMapFixture('B', 4294967295);
  const tied = b.events.findIndex((event, index) => index > 0 && event.occurredAt === b.events[index - 1].occurredAt);
  for (let cursor = 0; cursor < tied; cursor++) click('Krok');
  expect(progress()).toBe(`${tied} / ${b.events.length}`);
  click('Krok');
  expect(progress()).toBe(`${tied + 1} / ${b.events.length}`); // not all facts at the tied timestamp
  expect(screen.getAllByText(`Ostatnie zdarzenie: ${b.events[tied].occurredAt}`).length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText('Prędkość'), { target: { value: '60' } });
  click('Odtwarzaj');
  act(() => vi.advanceTimersByTime(60000));
  click('Pauza');
  const paused = progress();
  act(() => vi.advanceTimersByTime(60000));
  expect(progress()).toBe(paused);
  click('Restart');
  expect(progress()).toMatch(/^0 \/ /);
  expect((screen.getByLabelText('Prędkość') as HTMLSelectElement).value).toBe('1');
  expect(fetch).not.toHaveBeenCalled();
});

it('template/filter/details/list share facts without resetting playback or recomputing geometry on ticks', () => {
  const compute = vi.spyOn(geometryModule, 'computeFlowMapGeometry');
  render(<FlowMapWorkspace />);
  choose('B'); click('Krok');
  const count = compute.mock.calls.length;
  const initial = progress();
  fireEvent.change(screen.getByLabelText('Filtr partii'), { target: { value: 'sim:map:B:batch:0' } });
  expect(compute.mock.calls.length).toBe(count);
  expect(screen.getAllByText(/Zakres: Partia 1 — B/).length).toBeGreaterThan(0);
  const list = screen.getByRole('region', { name: 'Lista procesu — alternatywa mapy' });
  const trigger = within(list).getByRole('button', { name: 'Szczegóły: Piec' });
  fireEvent.click(trigger);
  expect(screen.getByRole('button', { name: 'Zamknij szczegóły' })).toBe(document.activeElement);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(within(list).getByRole('button', { name: 'Droga partii: Partia 1 — B' }));
  expect(within(list).getByText('Potwierdzona droga partii: Partia 1 — B')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Szablon układu'), { target: { value: 'columns-v1' } });
  expect(progress()).toBe(initial);
  expect(compute.mock.calls.length).toBe(count + 1);
  click('Odtwarzaj'); act(() => vi.advanceTimersByTime(100)); click('Pauza');
  expect(compute.mock.calls.length).toBe(count + 1);
  choose('C');
  expect((screen.getByLabelText('Filtr partii') as HTMLSelectElement).value).toBe('');
  expect(screen.queryByRole('button', { name: 'Zamknij szczegóły' })).toBeNull();
});

it('downloads actual complete B Blob, imports its actual text, and replays materialized events unchanged', async () => {
  render(<FlowMapWorkspace />);
  choose('B');
  const fixture = createFlowMapFixture('B', 1);
  for (const event of fixture.events) { void event; click('Krok'); }
  fireEvent.change(screen.getByLabelText('Szablon układu'), { target: { value: 'columns-v1' } });
  click('Eksportuj JSON');
  expect(blobs).toHaveLength(1);
  const text = await blobs[0].text();
  expect(JSON.parse(text).layoutTemplate).toBe('columns-v1');
  const candidate = JSON.parse(text); candidate.seed = 999;
  choose('C');
  await upload(file(JSON.stringify(candidate)));
  expect(progress()).toBe(`0 / ${fixture.events.length}`);
  expect(screen.getAllByText(/Potwierdzenie lokalnego odczytu:/).every(e => !e.textContent?.includes('niepotwierdzone'))).toBe(true);
  for (const event of fixture.events) { void event; click('Krok'); }
  click('Eksportuj JSON');
  const replayed = parseFlowMapJson(new TextEncoder().encode(await blobs[1].text()));
  if (!replayed.success) throw Error(JSON.stringify(replayed.errors));
  expect(replayed.fixture.events).toEqual(fixture.events);
  const end = (f: typeof fixture) => {
    const projection = projectFlowMap(f, { cursor: f.events.length, asOf: f.interval.end });
    return { ...projection, provenance: { ...projection.provenance, seed: 1 } };
  };
  expect(end(replayed.fixture)).toEqual(end(fixture));
  expect(screen.getByRole('region', { name: 'Podsumowanie — Zakres: wszystkie partie' }).textContent).toContain('Ilości: 24 szt.');
  act(() => vi.runOnlyPendingTimers());
  expect(revokeUrl.mock.calls.flat()).toEqual(['blob:demo-1', 'blob:demo-2']);
  expect(fetch).not.toHaveBeenCalled();
});

it.each(['{', '{"schemaVersion":99}', 'oversize', 'read failure', 'utf8', 'reference', 'unit', 'history', 'prototype', 'depth'])('retains the paused prior run and focuses path-qualified error for %s', async invalid => {
  render(<FlowMapWorkspace />);
  choose('B'); click('Krok'); click('Odtwarzaj');
  click('Otwórz lokalny JSON');
  const prior = progress();
  let candidate = file(invalid);
  if (invalid === 'reference') {
    const input = createFlowMapFixtureInput('B', 1);
    input.events[0].batchId = 'sim:map:missing';
    candidate = file(JSON.stringify(input));
  }
  if (invalid === 'unit') candidate = file(JSON.stringify(createFlowMapFixtureInput('B', 1)).replace('"unit":"piece"', '"unit":"kg/h"'));
  if (invalid === 'history') {
    const input = createFlowMapFixtureInput('B', 1);
    input.events.shift();
    candidate = file(JSON.stringify(input));
  }
  if (invalid === 'prototype') candidate = file('{"constructor":{}}');
  if (invalid === 'depth') candidate = file('['.repeat(17) + ']'.repeat(17));
  const read = vi.fn(async () => { throw Error('read'); });
  if (invalid === 'oversize') {
    Object.defineProperty(candidate, 'size', { value: 1048577 });
    Object.defineProperty(candidate, 'arrayBuffer', { value: read });
  }
  if (invalid === 'read failure') Object.defineProperty(candidate, 'arrayBuffer', { value: read });
  if (invalid === 'utf8') {
    candidate = new File(['x'], 'bad.json');
    Object.defineProperty(candidate, 'arrayBuffer', { value: async () => new Uint8Array([255]).buffer });
  }
  await upload(candidate);
  const alert = screen.getByRole('alert');
  expect(alert.textContent).toContain('$');
  expect(document.activeElement).toBe(alert);
  expect(progress()).toBe(prior);
  expect(screen.getByLabelText('Stan odtwarzania').textContent).toBe('Pauza');
  act(() => vi.advanceTimersByTime(1000));
  expect(progress()).toBe(prior);
  if (invalid === 'oversize') expect(read).not.toHaveBeenCalled();
});

it('picker activation pauses even on cancel, and newer file or scenario invalidates delayed reads', async () => {
  render(<FlowMapWorkspace />);
  click('Odtwarzaj'); click('Otwórz lokalny JSON');
  fireEvent(fileInput(), new Event('cancel', { bubbles: true }));
  expect(screen.getByLabelText('Stan odtwarzania').textContent).toBe('Pauza');
  const delayed = file('{}');
  let resolve!: (buffer: ArrayBuffer) => void;
  Object.defineProperty(delayed, 'arrayBuffer', { value: () => new Promise<ArrayBuffer>(r => { resolve = r; }) });
  await upload(delayed);
  expect(screen.getByRole('button', { name: 'Odtwarzaj' }).matches(':disabled')).toBe(true);
  await upload(file(JSON.stringify(createFlowMapFixtureInput('B', 1))));
  await act(async () => resolve(new TextEncoder().encode(JSON.stringify(createFlowMapFixtureInput('C', 1))).buffer));
  expect(progress()).toBe(`0 / ${createFlowMapFixture('B', 1).events.length}`);
  await upload(delayed);
  choose('D', '0');
  await act(async () => resolve(new TextEncoder().encode(JSON.stringify(createFlowMapFixtureInput('A', 1))).buffer));
  expect(progress()).toBe(`0 / ${createFlowMapFixture('D', 0).events.length}`);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('distinguishes valid empty history from failure and escapes imported labels', async () => {
  render(<FlowMapWorkspace />);
  const input = createFlowMapFixtureInput('B', 1);
  input.events = [];
  input.topology.nodes[0].label = '<img src=x onerror=alert(1)>';
  await upload(file(JSON.stringify(input)));
  expect(screen.getByText('Historia nie zawiera zdarzeń.')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.querySelector('img')).toBeNull();
  expect(screen.getAllByText('<img src=x onerror=alert(1)>').length).toBeGreaterThan(0);
});

it('reports Blob/URL/download failures and revokes URLs on failure, replacement and unmount', () => {
  const { unmount } = render(<FlowMapWorkspace />);
  vi.stubGlobal('Blob', vi.fn(() => { throw Error('blob'); }));
  click('Eksportuj JSON');
  expect(screen.getByRole('alert').textContent).toContain('Nie udało się pobrać');
  vi.stubGlobal('Blob', NodeBlob);
  createUrl.mockImplementationOnce(() => { throw Error('url'); });
  click('Eksportuj JSON');
  expect(screen.getByRole('alert').textContent).toContain('Nie udało się pobrać');
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementationOnce(() => { throw Error('download'); });
  click('Eksportuj JSON');
  expect(revokeUrl).toHaveBeenCalledWith('blob:demo-1');
  click('Eksportuj JSON'); click('Eksportuj JSON');
  expect(revokeUrl).toHaveBeenCalledWith('blob:demo-2');
  unmount();
  expect(revokeUrl).toHaveBeenCalledWith('blob:demo-3');
});

it('keeps new transfer cues through ordinary ticks until overlay expiry; pause/template/restart/motion do not invent facts', () => {
  const { container } = render(<FlowMapWorkspace />);
  choose('C');
  const fixture = createFlowMapFixture('C', 1);
  const transferTime = Date.parse(fixture.events[1].occurredAt) - Date.parse(fixture.interval.start);
  fireEvent.change(screen.getByLabelText('Prędkość'), { target: { value: '60' } });
  click('Odtwarzaj');
  act(() => vi.advanceTimersByTime(transferTime / 60));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(1);
  act(() => vi.advanceTimersByTime(200));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(1);
  act(() => vi.advanceTimersByTime(650));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(0);
  expect(container.querySelectorAll('[data-transfer-history]').length).toBeGreaterThan(0);
  click('Restart');
  fireEvent.change(screen.getByLabelText('Prędkość'), { target: { value: '60' } });
  click('Odtwarzaj'); act(() => vi.advanceTimersByTime(transferTime / 60));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(1);
  const before = progress();
  fireEvent.change(screen.getByLabelText('Szablon układu'), { target: { value: 'columns-v1' } });
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(0);
  expect(progress()).toBe(before);
  click('Pauza');
  fireEvent.click(screen.getByLabelText('Ruch transferów'));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(0);
  expect(container.querySelectorAll('[data-transfer-history]').length).toBeGreaterThan(0);
  choose('D');
  fireEvent.change(screen.getByLabelText('Prędkość'), { target: { value: '60' } });
  click('Odtwarzaj'); act(() => vi.advanceTimersByTime(240000));
  expect(container.querySelectorAll('[data-transfer-cue], [data-transfer-history]')).toHaveLength(0);
});

it('applies product and shift filters to the same list/map scope and clears hidden selection', async () => {
  render(<FlowMapWorkspace />);
  const input = createFlowMapFixtureInput('B', 1);
  input.products.push({ id: 'sim:map:product:2', label: 'Drugi produkt' });
  input.recipes.push({ id: 'sim:map:recipe:2', productId: 'sim:map:product:2', label: 'Druga receptura' });
  input.shifts.push({ ...input.shifts[0], id: 'sim:map:shift:2', label: 'Druga zmiana' });
  input.batches[1] = { ...input.batches[1], productId: 'sim:map:product:2', recipeId: 'sim:map:recipe:2', shiftId: 'sim:map:shift:2' };
  await upload(file(JSON.stringify(input)));
  const list = screen.getByRole('region', { name: 'Lista procesu — alternatywa mapy' });
  fireEvent.click(within(list).getByRole('button', { name: 'Szczegóły: Piec' }));
  fireEvent.change(screen.getByLabelText('Filtr produktu'), { target: { value: 'sim:map:product:2' } });
  expect(screen.queryByRole('button', { name: 'Zamknij szczegóły' })).toBeNull();
  expect(within(list).queryByRole('button', { name: 'Droga partii: Partia 1 — B' })).toBeNull();
  expect(within(list).getByRole('button', { name: 'Droga partii: Partia 2 — B' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Filtr zmiany'), { target: { value: 'sim:map:shift' } });
  expect(screen.getAllByText('Brak partii w wybranym zakresie. Zmień filtry.')).toHaveLength(2);
  expect(screen.getByRole('region', { name: 'Podsumowanie — Zakres: Drugi produkt / Zmiana przykładowa' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});
