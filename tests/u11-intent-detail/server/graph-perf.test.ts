// U11 graph range performance (NFR1.11, BR86.7 (a), performance-design.md sections 1 and 6):
// the large test intent (2,000 points, 8 lanes, 15 stages, fixed seed) is laid out once with
// layoutFull (preparation, not timed), then applyRange - points by binary search, clusterLane
// per lane, links from the precomputed targets, segments and boundaries - is timed for one
// range: two warm-up calls, then the median of seven. Local 30 ms, CI 60 ms.
import { describe, expect, it } from 'vitest';
import { participationSegments } from '../../../src/shared/time-rules/index.ts';
import { MAX_MARKS_PER_LANE } from '../../../src/web/u4-decisions-time/graph/cluster.ts';
import { applyRange, layoutFull } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import { BIG_PEOPLE, BIG_POINTS, bigIntent } from '../fixtures/big-intent.ts';

const LIMIT_MS = process.env.CI ? 60 : 30;
const median = (values: number[]): number => [...values].sort((a, b) => a - b)[values.length >> 1]!;

describe('graph range performance (NFR1.11)', () => {
  it(`lays out one range of 2,000 points on 8 lanes in a median of ${LIMIT_MS} ms`, () => {
    const big = bigIntent();
    const now = Date.parse('2026-11-01T00:00:00Z');
    const full = layoutFull({
      events: big.events,
      allEvents: big.events,
      segments: participationSegments(big.runs, big.events, now),
      runs: big.runs,
      width: 1000,
      now,
    });
    expect(full.points).toHaveLength(BIG_POINTS);
    expect(full.lanes).toHaveLength(BIG_PEOPLE);
    const [a, b] = full.range;
    const range = [a + (b - a) / 8, b - (b - a) / 8] as const;
    for (let i = 0; i < 2; i += 1) applyRange(full, range);
    const times: number[] = [];
    let layout = applyRange(full, range);
    for (let i = 0; i < 7; i += 1) {
      const started = performance.now();
      layout = applyRange(full, range);
      times.push(performance.now() - started);
    }
    expect(layout.marks.length).toBeLessThanOrEqual(MAX_MARKS_PER_LANE * BIG_PEOPLE);
    expect(layout.points.length).toBeGreaterThan(BIG_POINTS / 2);
    console.log(`NFR1.11 applyRange median: ${median(times).toFixed(2)} ms`);
    expect(median(times)).toBeLessThan(LIMIT_MS);
  });
});
