import { assign, fromCallback, setup } from 'xstate';
import type { ActorRefFrom, SnapshotFrom } from 'xstate';
import { advancePlayback, browserPlaybackClock, elapsedVirtualTime } from './clock';
import type { MonotonicClock, PlaybackAnchor, PlaybackSpeed } from './clock';
import { projectFlowMap } from './projection';
import type { ValidatedFlowMapFixture } from './schema';

export interface PlaybackInput {
  fixture: ValidatedFlowMapFixture;
  clock?: MonotonicClock;
  lastSourceReadAt?: string | null;
}
export interface PlaybackContext {
  fixture: ValidatedFlowMapFixture;
  cursor: number;
  asOf: string;
  virtualMs: number;
  speed: PlaybackSpeed;
  generation: number;
  lastSourceReadAt: string | null;
  clock: MonotonicClock;
  anchor: PlaybackAnchor | null;
  runId: number;
}
export type PlaybackEvent =
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'STEP' }
  | { type: 'RESTART' }
  | { type: 'SET_SPEED'; speed: PlaybackSpeed }
  | { type: 'LOAD'; fixture: ValidatedFlowMapFixture; lastSourceReadAt?: string | null }
  | { type: 'CLOCK_TICK'; generation: number; runId: number; monotonicMs: number };

interface DriverInput { clock: MonotonicClock; generation: number; runId: number }
const clockDriver = fromCallback<PlaybackEvent, DriverInput>(({ input, sendBack }) => {
  let active = true;
  let cancel: () => void;
  const tick = () => {
    if (!active) return;
    sendBack({ type: 'CLOCK_TICK', generation: input.generation, runId: input.runId, monotonicMs: input.clock.now() });
    if (active) cancel = input.clock.schedule(tick, 50);
  };
  cancel = input.clock.schedule(tick, 50);
  return () => { active = false; cancel(); };
});

function settled(context: PlaybackContext, monotonicMs: number) {
  return advancePlayback(context.fixture, context.cursor, context.anchor
    ? elapsedVirtualTime(context.anchor, monotonicMs, context.speed)
    : context.virtualMs);
}
const terminal = (context: PlaybackContext) => context.cursor === context.fixture.events.length
  && Date.parse(context.asOf) >= Date.parse(context.fixture.interval.end);

/** Owns the sole timer via invocation. Components send controls, never animation ticks. */
export const playbackMachine = setup({
  types: { context: {} as PlaybackContext, input: {} as PlaybackInput, events: {} as PlaybackEvent },
  actors: { clockDriver },
  guards: {
    terminal: ({ context }) => terminal(context),
    hasNext: ({ context }) => context.cursor < context.fixture.events.length,
    currentTick: ({ context, event }) => event.type === 'CLOCK_TICK'
      && event.generation === context.generation && event.runId === context.runId,
  },
  actions: {
    anchor: assign(({ context }) => ({ anchor: { monotonicMs: context.clock.now(), virtualMs: context.virtualMs }, runId: context.runId + 1 })),
    tick: assign(({ context, event }) => event.type === 'CLOCK_TICK' ? settled(context, event.monotonicMs) : {}),
    pause: assign(({ context }) => ({ ...settled(context, context.clock.now()), anchor: null })),
    clearAnchor: assign({ anchor: null }),
    speed: assign(({ event }) => event.type === 'SET_SPEED' ? { speed: event.speed } : {}),
    playingSpeed: assign(({ context, event }) => {
      if (event.type !== 'SET_SPEED') return {};
      const monotonicMs = context.clock.now();
      const position = settled(context, monotonicMs);
      return { ...position, speed: event.speed, anchor: { monotonicMs, virtualMs: position.virtualMs } };
    }),
    step: assign(({ context }) => {
      const asOf = context.fixture.events[context.cursor].occurredAt;
      return { cursor: context.cursor + 1, asOf, virtualMs: Date.parse(asOf) - Date.parse(context.fixture.interval.start) };
    }),
    reset: assign(({ context, event }) => {
      const fixture = event.type === 'LOAD' ? event.fixture : context.fixture;
      return { fixture, cursor: 0, asOf: fixture.interval.start, virtualMs: 0, speed: 1 as const,
        anchor: null, generation: context.generation + 1, runId: context.runId + 1,
        lastSourceReadAt: event.type === 'LOAD' ? event.lastSourceReadAt ?? null : context.lastSourceReadAt };
    }),
  },
}).createMachine({
  id: 'flowMapPlayback',
  context: ({ input }) => ({ fixture: input.fixture, clock: input.clock ?? browserPlaybackClock,
    cursor: 0, asOf: input.fixture.interval.start, virtualMs: 0, speed: 1, generation: 0,
    lastSourceReadAt: input.lastSourceReadAt ?? null, anchor: null, runId: 0 }),
  initial: 'ready',
  on: {
    LOAD: { target: '.ready', actions: 'reset', reenter: true },
    RESTART: { target: '.ready', actions: 'reset', reenter: true },
    SET_SPEED: { actions: 'speed' },
  },
  states: {
    ready: { on: { PLAY: 'playing', STEP: { guard: 'hasNext', target: 'paused', actions: 'step' } } },
    playing: {
      entry: 'anchor',
      invoke: { src: 'clockDriver', input: ({ context }) => ({ clock: context.clock, generation: context.generation, runId: context.runId }) },
      always: { guard: 'terminal', target: 'ended' },
      on: {
        CLOCK_TICK: { guard: 'currentTick', actions: 'tick' },
        SET_SPEED: { actions: 'playingSpeed' },
        PAUSE: { target: 'paused', actions: 'pause' },
      },
    },
    paused: {
      always: { guard: 'terminal', target: 'ended' },
      on: { PLAY: 'playing', STEP: { guard: 'hasNext', actions: 'step' } },
    },
    // Not an XState final state: a finished run can still be restarted or replaced.
    ended: { entry: 'clearAnchor' },
  },
});

export type PlaybackActor = ActorRefFrom<typeof playbackMachine>;
export type PlaybackSnapshot = SnapshotFrom<typeof playbackMachine>;

export function selectPlaybackProjection(snapshot: PlaybackSnapshot) {
  const { fixture, cursor, asOf, lastSourceReadAt } = snapshot.context;
  return projectFlowMap(fixture, { cursor, asOf, lastSourceReadAt });
}

export function selectPlaybackControls(snapshot: PlaybackSnapshot) {
  const idle = snapshot.matches('ready') || snapshot.matches('paused');
  return { canPlay: idle, canPause: snapshot.matches('playing'),
    canStep: idle && snapshot.context.cursor < snapshot.context.fixture.events.length };
}
