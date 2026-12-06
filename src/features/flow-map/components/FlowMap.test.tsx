// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Profiler } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { createFlowMapFixture } from '../fixtures';
import * as geometryModule from '../geometry';
import { projectFlowMap } from '../projection';
import { selectFlowMap } from '../selectors';
import { FlowMap } from './FlowMap';
import { TransferOverlay } from './TransferOverlay';

afterEach(() => { cleanup(); vi.useRealTimers(); });

it.each(['mouse', 'touch', 'pen'])('keeps the transform stable during %s pointer focus and selects Sklep once, while keyboard focus still reveals it', pointerType => {
  const fixture = createFlowMapFixture('C', 7);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: fixture.events.length, asOf: fixture.interval.end }));
  const factsBefore = JSON.stringify({ view, geometry });
  const select = vi.fn();
  render(<FlowMap view={view} geometry={geometry} onSelectNode={select} />);
  const button = screen.getByRole('button', { name: 'Szczegóły: Sklep' });
  const transform = screen.getByTestId('flow-map-transform');
  const before = transform.style.transform;
  const down = new Event('pointerdown', { bubbles: true, cancelable: true });
  Object.assign(down, { pointerId: 1, button: 0, pointerType });
  expect(fireEvent(button, down)).toBe(true);
  act(() => button.focus());
  expect(document.activeElement).toBe(button);
  expect(transform.style.transform).toBe(before);
  fireEvent.pointerUp(button);
  fireEvent.click(button);
  expect(select).toHaveBeenCalledExactlyOnceWith(view.nodes.find(node => node.label === 'Sklep')?.id, button);
  expect(transform.style.transform).toBe(before);
  act(() => button.blur());
  fireEvent.keyDown(document.body, { key: 'Tab' });
  act(() => button.focus());
  expect(transform.style.transform).not.toBe(before);
  expect(select).toHaveBeenCalledTimes(1);
  expect(JSON.stringify({ view, geometry })).toBe(factsBefore);
});

it.each(['pointerup', 'pointercancel', 'mouseup', 'keydown', 'blur', 'node blur'])('clears pointer-focus suppression on %s so later keyboard focus reveals Sklep', eventType => {
  const fixture = createFlowMapFixture('C', 7);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: 0, asOf: fixture.interval.start }));
  const select = vi.fn();
  render(<FlowMap view={view} geometry={geometry} onSelectNode={select} />);
  const button = screen.getByRole('button', { name: 'Szczegóły: Sklep' });
  const transform = screen.getByTestId('flow-map-transform');
  const before = transform.style.transform;
  const down = new Event('pointerdown', { bubbles: true, cancelable: true });
  Object.assign(down, { pointerId: 1, button: 0, pointerType: 'touch' });
  expect(fireEvent(button, down)).toBe(true);
  if (eventType === 'node blur') fireEvent.blur(button);
  else fireEvent(window, new Event(eventType));
  act(() => button.focus());
  expect(transform.style.transform).not.toBe(before);
  expect(document.activeElement).toBe(button);
  expect(select).not.toHaveBeenCalled();
  expect(screen.getByTestId('flow-map-viewport').style.touchAction).toBe('pan-y');
});

it('keeps delayed touch compatibility mouse focus stable after pointer release', () => {
  const fixture = createFlowMapFixture('C', 7);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: 0, asOf: fixture.interval.start }));
  const select = vi.fn();
  render(<FlowMap view={view} geometry={geometry} onSelectNode={select} />);
  const button = screen.getByRole('button', { name: 'Szczegóły: Sklep' });
  const transform = screen.getByTestId('flow-map-transform');
  const before = transform.style.transform;
  fireEvent.pointerUp(button);
  expect(fireEvent.mouseDown(button, { button: 0 })).toBe(true);
  act(() => button.focus());
  expect(transform.style.transform).toBe(before);
  fireEvent.mouseUp(button);
  fireEvent.click(button);
  expect(select).toHaveBeenCalledTimes(1);
  expect(transform.style.transform).toBe(before);
});

it('does not render the diagram or compute geometry during particle frames or expiry', () => {
  vi.useFakeTimers();
  const fixture = createFlowMapFixture('C', 1);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const geometryProbe = vi.spyOn(geometryModule, 'computeFlowMapGeometry');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: fixture.events.length, asOf: fixture.interval.end }));
  const commits = vi.fn();
  const { container } = render(<Profiler id="diagram" onRender={commits}><FlowMap view={view} geometry={geometry} onSelectNode={vi.fn()}>
    <TransferOverlay geometry={geometry} transfers={view.transfers} cueEventIds={[view.transfers[0].eventId]} motionEnabled paused={false} />
  </FlowMap></Profiler>);
  const initialCommits = commits.mock.calls.length;
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(1);
  for (let frame = 0; frame < 60; frame++) act(() => vi.advanceTimersByTime(16));
  expect(container.querySelectorAll('[data-transfer-cue]')).toHaveLength(0);
  expect(commits).toHaveBeenCalledTimes(initialCommits);
  expect(geometryProbe).not.toHaveBeenCalled();
  geometryProbe.mockRestore();
});
it('renders one SVG with native node controls, stable geometry and bounded exploration', () => {
  const fixture = createFlowMapFixture('B', 1);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const probe = vi.spyOn(geometryModule, 'computeFlowMapGeometry');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: fixture.events.length, asOf: fixture.interval.end }));
  const select = vi.fn();
  const factsBefore = JSON.stringify({ view, geometry });
  const { container, rerender } = render(<FlowMap view={view} geometry={geometry} onSelectNode={select} />);
  expect(container.querySelectorAll('svg')).toHaveLength(1);
  const button = screen.getByRole('button', { name: `Szczegóły: ${view.nodes[0].label}` });
  expect(button.tagName).toBe('BUTTON');
  fireEvent.click(button);
  expect(select).toHaveBeenCalledWith(view.nodes[0].id, button);
  const canvas = screen.getByTestId('flow-map-transform');
  expect(screen.getByRole('status', { name: 'Powiększenie mapy' }).textContent).toBe('100%');
  const original = canvas.style.transform;
  fireEvent.click(screen.getByRole('button', { name: 'Powiększ mapę' }));
  expect(canvas.style.transform).not.toBe(original);
  for (let i = 0; i < 40; i++) fireEvent.click(screen.getByRole('button', { name: 'Powiększ mapę' }));
  expect(screen.getByRole('button', { name: 'Powiększ mapę' }).matches(':disabled')).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Przesuń mapę w prawo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Dopasuj mapę' }));
  rerender(<FlowMap view={selectFlowMap(projectFlowMap(fixture, { cursor: 0, asOf: fixture.interval.start }))} geometry={geometry} onSelectNode={select} />);
  expect(probe).not.toHaveBeenCalled();
  expect(container.querySelectorAll('[data-node-id]')).toHaveLength(geometry.nodes.length);
  expect(JSON.stringify({ view, geometry })).toBe(factsBefore);
  probe.mockRestore();
});
it('pans only the viewport by pointer and leaves touch vertical scrolling available', () => {
  const fixture = createFlowMapFixture('A', 1);
  const geometry = geometryModule.computeFlowMapGeometry(fixture.topology, 1, 'rows-v1');
  const view = selectFlowMap(projectFlowMap(fixture, { cursor: 0, asOf: fixture.interval.start }));
  render(<FlowMap view={view} geometry={geometry} onSelectNode={vi.fn()} />);
  const viewport = screen.getByTestId('flow-map-viewport');
  const transform = screen.getByTestId('flow-map-transform');
  const before = transform.style.transform;
  // jsdom has no PointerEvent implementation; preserve the real pointer fields.
  const pointer = (type: string, x: number) => {
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { pointerId: 1, button: 0, clientX: x, clientY: 100, pointerType: 'mouse' });
    fireEvent(viewport, event);
  };
  pointer('pointerdown', 100); pointer('pointermove', 160); pointer('pointerup', 160);
  expect(transform.style.transform).not.toBe(before);
  expect(viewport.style.touchAction).toBe('pan-y');
});
