import { describe, expect, it } from 'vitest';
import { advancePlayback, elapsedVirtualTime } from './clock';
import { createFlowMapFixture } from './fixtures';

describe('pure playback clock', () => {
  it('uses elapsed monotonic time and the anchored rate, not callback count', () => {
    expect(elapsedVirtualTime({ monotonicMs: 100, virtualMs: 500 }, 1100, 60)).toBe(60500);
    expect(elapsedVirtualTime({ monotonicMs: 100, virtualMs: 500 }, 50, 1)).toBe(500);
  });
  it('consumes ALL due events including ties, caps at the declared end and preserves an explicit prefix', () => {
    const f = createFlowMapFixture('A', 0);
    const due = f.events.filter(e => Date.parse(e.occurredAt) <= Date.parse(f.interval.start) + 600000).length;
    expect(advancePlayback(f, 0, 600000).cursor).toBe(due);
    expect(advancePlayback(f, 0, 1e12)).toEqual({ cursor: f.events.length, virtualMs: 21600000, asOf: f.interval.end });
    expect(advancePlayback(f, 0, 0).cursor).toBe(1);
  });
});
