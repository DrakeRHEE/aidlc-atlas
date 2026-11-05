// U10 time-rule performance (NFR1.1, logical-components.md 2.3): inputs already in memory for
// 2,000 intents (15 stage runs and 40 events each, 80,000 events), then humanWaitIntervals +
// splitByWeeks (8 weeks) per intent. Only the pure calls are timed (no reading or parsing).
// Local target 200 ms, the CI limit 400 ms (the U3 rule of doubling on CI). Made-up data from
// a fixed seed; no names.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import {
  humanWaitIntervals,
  splitByWeeks,
  weekStartsOf,
} from '../../../src/shared/time-rules/index.ts';
import { event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const INTENTS = 2_000;
const RUNS = 15;
const EVENTS = 40;
const LIMIT_MS = process.env.CI ? 400 : 200;
const HOUR = 3_600_000;
const END = Date.parse('2026-11-05T00:00:00Z');
const FIRST = END - 8 * 7 * 24 * HOUR;
const iso = (t: number) => new Date(t).toISOString();

interface IntentInput {
  readonly runs: StageRun[];
  readonly events: DecisionEvent[];
}

function synth(seed: number): IntentInput[] {
  const random = makeRandom(seed);
  const intents: IntentInput[] = [];
  for (let i = 0; i < INTENTS; i += 1) {
    const runs: StageRun[] = [];
    const events: DecisionEvent[] = [];
    let t = FIRST + Math.floor(random() * 7 * 24 * HOUR);
    for (let r = 0; r < RUNS; r += 1) {
      const stageRunId = `i${i}-r${r}`;
      const length = HOUR + Math.floor(random() * 20 * HOUR);
      const waitStart = t + Math.floor(length * 0.6);
      runs.push(
        run({
          stageRunId,
          intentKey: `i${i}`,
          startedAt: iso(t),
          completedAt: iso(t + length),
          outcome: r % 7 === 6 ? 'skipped' : 'approved',
          waitIntervals: [
            { start: iso(waitStart), end: iso(t + length), closedBy: `A-${stageRunId}` },
          ],
        }),
      );
      const count = r < EVENTS % RUNS ? Math.ceil(EVENTS / RUNS) : Math.floor(EVENTS / RUNS);
      for (let e = 0; e < count; e += 1) {
        const at = iso(t + Math.floor(random() * length));
        const isQuestion = e % 2 === 0;
        events.push(
          event({
            eventId: `${stageRunId}-e${e}`,
            stageRunId,
            occurredAt: at,
            kind: isQuestion ? 'question' : 'answer',
            letter: isQuestion ? null : 'a',
            actorKind: isQuestion ? 'agent' : 'human',
          }),
        );
      }
      t += length + Math.floor(random() * 4 * HOUR);
    }
    intents.push({ runs, events });
  }
  return intents;
}

describe('time-rule performance (NFR1.1)', () => {
  it(`computes human waits and 8 weekly sums for 2,000 intents within ${LIMIT_MS} ms`, () => {
    const intents = synth(20261105);
    expect(intents).toHaveLength(INTENTS);
    expect(intents.reduce((n, x) => n + x.events.length, 0)).toBe(INTENTS * EVENTS);
    expect(intents.every((x) => x.runs.length === RUNS)).toBe(true);
    let total = 0;
    const started = performance.now();
    const weeks = weekStartsOf(END, 'Asia/Seoul', 8);
    for (const intent of intents) {
      const intervals = humanWaitIntervals(intent.runs, intent.events, END);
      for (const value of splitByWeeks(intervals, weeks, END)) total += value;
    }
    const elapsed = performance.now() - started;
    expect(total).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(LIMIT_MS);
  });
});
