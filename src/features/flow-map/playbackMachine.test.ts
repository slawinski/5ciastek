// @vitest-environment jsdom
import { createElement, StrictMode, useEffect } from 'react';
import { act, render } from '@testing-library/react';
import { useActorRef } from '@xstate/react';
import { createActor } from 'xstate';
import { describe, expect, it } from 'vitest';
import { playbackMachine, selectPlaybackControls, selectPlaybackProjection } from './playbackMachine';
import type { PlaybackActor } from './playbackMachine';
import type { MonotonicClock } from './clock';
import { createFlowMapFixture, createFlowMapFixtureInput, FLOW_MAP_SCENARIOS } from './fixtures';
import { projectFlowMap } from './projection';
import { validateFlowMapFixture } from './validation';
import type { FlowMapFixtureInput, ValidatedFlowMapFixture } from './schema';

class FakeClock implements MonotonicClock {
  time = 0;
  pending = new Set<() => void>();
  history: (() => void)[] = [];
  now = () => this.time;
  schedule = (callback: () => void) => {
    this.pending.add(callback); this.history.push(callback);
    return () => { this.pending.delete(callback); };
  };
  elapse(ms: number) { this.time += ms; }
  tick(ms: number) {
    this.elapse(ms);
    const callbacks = [...this.pending]; this.pending.clear();
    callbacks.forEach(callback => callback());
  }
}
function checked(raw: FlowMapFixtureInput) {
  const result = validateFlowMapFixture(raw);
  if (!result.success) throw Error(JSON.stringify(result.errors));
  return result.fixture;
}
function run(fixture: ValidatedFlowMapFixture = createFlowMapFixture('C', 0)) {
  const clock = new FakeClock();
  const actor = createActor(playbackMachine, { input: { fixture, clock } }).start();
  return { actor, clock, snapshot: () => actor.getSnapshot(), context: () => actor.getSnapshot().context };
}
const at = (minute: number) => new Date(Date.parse('2026-12-04T08:00:00Z') + minute * 60000).toISOString();
const id = (value: string) => `sim:map:${value}`;

describe('native playback lifecycle and controls', () => {
  it('starts at fixed zero prefix; steps one tied event, never all events at asOf', () => {
    const { actor, context, snapshot } = run(createFlowMapFixture('A', 0));
    expect(snapshot().value).toBe('ready'); expect(context()).toMatchObject({ cursor: 0, asOf: at(0), speed: 1, generation: 0 });
    const f = context().fixture;
    for (let cursor = 1; cursor <= f.events.length; cursor++) {
      actor.send({ type: 'STEP' });
      expect(context().cursor).toBe(cursor); expect(Date.parse(context().asOf)).toBe(Date.parse(f.events[cursor - 1].occurredAt));
      expect(selectPlaybackProjection(snapshot())).toEqual(projectFlowMap(f, { cursor, asOf: context().asOf }));
    }
    expect(snapshot().value).toBe('paused'); expect(selectPlaybackControls(snapshot()).canStep).toBe(false);
    actor.send({ type: 'STEP' }); expect(context().cursor).toBe(f.events.length);
    actor.stop();
  });
  it('settles pause midway, freezes during paused speed changes and resumes without jumps', () => {
    const { actor, clock, context, snapshot } = run();
    actor.send({ type: 'PLAY' }); clock.elapse(300000); actor.send({ type: 'PAUSE' });
    expect(context()).toMatchObject({ cursor: 1, asOf: at(5) }); expect(clock.pending.size).toBe(0);
    const frozen = selectPlaybackProjection(snapshot());
    clock.tick(900000); actor.send({ type: 'SET_SPEED', speed: 60 });
    expect(selectPlaybackProjection(snapshot())).toEqual(frozen);
    actor.send({ type: 'PLAY' }); clock.tick(5000);
    expect(context()).toMatchObject({ cursor: 2, asOf: at(10) });
    actor.send({ type: 'STEP' }); expect(context().cursor).toBe(2);
    actor.send({ type: 'PAUSE' }); actor.send({ type: 'PLAY' }); clock.tick(1000);
    expect(context().cursor).toBe(2); expect(context().asOf).toBe(at(11)); actor.stop();
  });
  it('settles at OLD speed before changing the playing rate', () => {
    const { actor, clock, context } = run();
    actor.send({ type: 'PLAY' }); clock.elapse(300000); actor.send({ type: 'SET_SPEED', speed: 60 });
    expect(context().asOf).toBe(at(5)); clock.tick(5000);
    expect(context()).toMatchObject({ cursor: 2, asOf: at(10) }); actor.stop();
  });
  it.each(['PAUSE', 'SET_SPEED'] as const)('settles a delayed %s at the end and cancels the driver', type => {
    const { actor, clock, context, snapshot } = run();
    actor.send({ type: 'PLAY' }); clock.elapse(21600000);
    actor.send(type === 'PAUSE' ? { type } : { type, speed: 60 });
    expect(snapshot().value).toBe('ended'); expect(context()).toMatchObject({ cursor: 4, asOf: at(360) });
    expect(clock.pending.size).toBe(0); actor.stop();
  });
  it('plays the passive tail after last step; ends only at declared end; restarts from ended', () => {
    const { actor, clock, context, snapshot } = run();
    for (let i = 0; i < 4; i++) actor.send({ type: 'STEP' });
    expect(context().asOf).toBe(at(30)); expect(snapshot().value).toBe('paused');
    expect(selectPlaybackControls(snapshot())).toMatchObject({ canStep: false, canPlay: true });
    actor.send({ type: 'SET_SPEED', speed: 60 }); actor.send({ type: 'PLAY' }); clock.tick(329000);
    expect(snapshot().value).toBe('playing'); expect(context().asOf).toBe(at(359)); clock.tick(1000);
    expect(snapshot().value).toBe('ended'); expect(context().asOf).toBe(at(360)); expect(clock.pending.size).toBe(0);
    actor.send({ type: 'STEP' }); actor.send({ type: 'PLAY' }); expect(snapshot().value).toBe('ended');
    actor.send({ type: 'RESTART' });
    expect(snapshot().value).toBe('ready'); expect(context()).toMatchObject({ cursor: 0, asOf: at(0), speed: 1, generation: 1 }); actor.stop();
  });
  it('ends a last-event step at the actual terminal boundary', () => {
    const raw = createFlowMapFixtureInput('C', 0); raw.interval.end = at(30);
    raw.shifts[0].end = at(30);
    const { actor, snapshot } = run(checked(raw));
    for (let i = 0; i < 4; i++) actor.send({ type: 'STEP' });
    expect(snapshot().value).toBe('ended'); actor.stop();
  });
  it('accepts a validated empty history and advances only time', () => {
    const raw = createFlowMapFixtureInput('C', 0); raw.events = [];
    const { actor, clock, context, snapshot } = run(checked(raw));
    expect(selectPlaybackControls(snapshot()).canStep).toBe(false);
    actor.send({ type: 'STEP' }); expect(snapshot().value).toBe('ready');
    actor.send({ type: 'PLAY' }); clock.tick(21600000);
    expect(snapshot().value).toBe('ended'); expect(context().cursor).toBe(0); actor.stop();
  });
  it('invalidates old driver callbacks on replacement/restart/pause/resume and clears read provenance', () => {
    const { actor, clock, context, snapshot } = run();
    actor.send({ type: 'PLAY' }); const stale = clock.history[0];
    const oldRun = { generation: context().generation, runId: context().runId };
    const replacement = createFlowMapFixture('D', 0);
    actor.send({ type: 'LOAD', fixture: replacement, lastSourceReadAt: at(350) });
    expect(clock.pending.size).toBe(0); expect(snapshot().value).toBe('ready');
    expect(context()).toMatchObject({ fixture: replacement, cursor: 0, asOf: at(0), generation: 1, lastSourceReadAt: at(350) });
    expect(selectPlaybackProjection(snapshot()).provenance.lastSourceReadAt).toBe(at(350));
    actor.send({ type: 'PLAY' }); clock.elapse(100000); stale();
    expect(context().cursor).toBe(0); expect(clock.pending.size).toBe(1);
    actor.send({ type: 'CLOCK_TICK', ...oldRun, monotonicMs: 21600000 });
    expect(context().cursor).toBe(0);
    actor.send({ type: 'RESTART' }); expect(context().lastSourceReadAt).toBe(at(350));
    actor.send({ type: 'PLAY' }); clock.history[1](); expect(context().cursor).toBe(0);
    const beforePause = { generation: context().generation, runId: context().runId };
    actor.send({ type: 'PAUSE' }); actor.send({ type: 'PLAY' }); const frozen = context();
    clock.history[2](); expect(context()).toEqual(frozen); expect(clock.pending.size).toBe(1);
    actor.send({ type: 'CLOCK_TICK', ...beforePause, monotonicMs: 21600000 });
    expect(context()).toEqual(frozen);
    actor.send({ type: 'LOAD', fixture: createFlowMapFixture('C', 0) });
    expect(context().lastSourceReadAt).toBeNull(); actor.stop();
  });
  it('owns cancellation on actor stop', () => {
    const { actor, clock, context } = run(); actor.send({ type: 'PLAY' });
    const stale = clock.history[0]; const frozen = context(); actor.stop();
    expect(clock.pending.size).toBe(0); clock.elapse(1000000); stale(); expect(context()).toEqual(frozen);
  });
  it('survives actual React Strict Mode effect replay with one driver, and cancels on unmount', () => {
    const clock = new FakeClock(); const fixture = createFlowMapFixture('C', 0);
    let current: PlaybackActor | undefined;
    function Harness() {
      const actor = useActorRef(playbackMachine, { input: { fixture, clock } });
      useEffect(() => { current = actor; actor.send({ type: 'PLAY' }); }, [actor]);
      return null;
    }
    const view = render(createElement(StrictMode, null, createElement(Harness)));
    expect(clock.history).toHaveLength(2); expect(clock.pending.size).toBe(1);
    act(() => { clock.elapse(300000); clock.history[0](); });
    expect(current?.getSnapshot().context.cursor).toBe(0); expect(clock.pending.size).toBe(1);
    act(() => clock.tick(300000));
    expect(current?.getSnapshot().context).toMatchObject({ cursor: 2, asOf: at(10) });
    view.unmount(); expect(clock.pending.size).toBe(0);
    const frozen = current?.getSnapshot().context;
    clock.elapse(21600000); clock.history.forEach(callback => callback());
    expect(current?.getSnapshot().context).toEqual(frozen); expect(clock.pending.size).toBe(0);
  });
});

describe.each(FLOW_MAP_SCENARIOS)('scenario %s timing invariance', scenario => {
  it.each([1, 60] as const)('completes at constant %sx despite irregular delayed ticks', speed => {
    const fixture = createFlowMapFixture(scenario, 0);
    const { actor, clock, context, snapshot } = run(fixture);
    actor.send({ type: 'SET_SPEED', speed }); actor.send({ type: 'PLAY' });
    let virtualMs = 0;
    for (const minutes of [1, 9, 20, 45, 50, 100, 135]) {
      virtualMs += minutes * 60000; clock.tick(minutes * 60000 / speed);
      const expectedCursor = fixture.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(fixture.interval.start) + virtualMs).length;
      expect(context().cursor).toBe(expectedCursor);
      expect(selectPlaybackProjection(snapshot())).toEqual(projectFlowMap(fixture, { cursor: expectedCursor, asOf: at(virtualMs / 60000) }));
    }
    expect(snapshot().value).toBe('ended'); expect(clock.pending.size).toBe(0); actor.stop();
  });
  it.each([1, 60] as const)('at %sx, delayed ticks and mid-run changes equal direct replay AND canonical outcomes', speed => {
    const fixture = createFlowMapFixture(scenario, 0);
    const { actor, clock, context, snapshot } = run(fixture);
    actor.send({ type: 'SET_SPEED', speed }); actor.send({ type: 'PLAY' });
    clock.tick(120000 / speed); // delayed callback consumes every event due, including ties
    expect(context().cursor).toBe(fixture.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(at(2))).length);
    clock.elapse(60000 / speed); actor.send({ type: 'SET_SPEED', speed: speed === 1 ? 60 : 1 });
    expect(context().asOf).toBe(at(3));
    clock.tick(21600000); // no hours of real-time waiting
    expect(snapshot().value).toBe('ended');
    const projection = selectPlaybackProjection(snapshot());
    expect(projection).toEqual(projectFlowMap(fixture, { cursor: fixture.events.length, asOf: fixture.interval.end }));
    expect(projection.transfers.map(t => t.eventId)).toEqual(fixture.events.filter(e => e.type === 'quantity_moved' || e.type === 'loss_recorded').map(e => e.eventId));
    if (scenario === 'A') {
      expect(projection.sharedWork[0]).toMatchObject({ personMinutes: '30', allocations: [{ personMinutes: '15' }, { personMinutes: '15' }] });
      expect(projection.balances.filter(b => b.nodeId === id('shop')).map(b => b.quantity?.value)).toEqual(['20', '20']);
    } else if (scenario === 'B') {
      expect(projection.reservations.map(r => [r.quantity?.value, r.reservedAt, r.releasedAt])).toEqual([['12', at(30), at(60)], ['12', at(60), at(90)]]);
      expect(projection.activities.map(a => a.personMinutes)).toEqual(['30', '30']);
    } else if (scenario === 'C') {
      expect(projection.balances.filter(b => b.quantity?.value !== '0').map(b => [b.nodeId, b.quantity?.value])).toEqual([[id('waste'), '500'], [id('shop'), '19500']]);
      expect(projection.transfers.filter(t => t.type === 'loss_recorded')).toHaveLength(1);
    } else {
      expect(projection.activities.map(a => [a.elapsedMinutes, a.personMinutes])).toEqual([['240', '0'], ['5', '5'], ['30', '50']]);
      expect(projection.transfers).toEqual([]);
    }
    actor.stop();
  });
});
