import type { ValidatedFlowMapFixture } from './schema';

export type PlaybackSpeed = 1 | 60;
export interface PlaybackAnchor { monotonicMs: number; virtualMs: number }
export interface PlaybackPosition { cursor: number; virtualMs: number; asOf: string }

/** Scheduling is a lifecycle concern; elapsed time, not callback count, drives playback. */
export interface MonotonicClock {
  now(): number;
  schedule(callback: () => void, delayMs: number): () => void;
}

/** Lazy browser APIs keep machine creation and the fixed initial projection SSR-safe. */
export const browserPlaybackClock: MonotonicClock = {
  now: () => performance.now(),
  schedule(callback, delayMs) {
    const timer = setTimeout(callback, delayMs);
    return () => clearTimeout(timer);
  },
};

export function elapsedVirtualTime(anchor: PlaybackAnchor, monotonicMs: number, speed: PlaybackSpeed): number {
  return anchor.virtualMs + Math.max(0, monotonicMs - anchor.monotonicMs) * speed;
}

/** Consume a validated ordered prefix, including every tied event due at this instant. */
export function advancePlayback(fixture: ValidatedFlowMapFixture, cursor: number, virtualMs: number): PlaybackPosition {
  const start = Date.parse(fixture.interval.start);
  const boundedMs = Math.max(0, Math.min(virtualMs, Date.parse(fixture.interval.end) - start));
  const time = start + Math.floor(boundedMs);
  while (cursor < fixture.events.length && Date.parse(fixture.events[cursor].occurredAt) <= time) cursor++;
  return { cursor, virtualMs: boundedMs, asOf: new Date(time).toISOString() };
}
