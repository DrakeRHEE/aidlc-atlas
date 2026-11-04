// NFR6.33 property test: 500 random intents (fixed seed). Segment lengths are never negative,
// a person's work + wait never exceeds the elapsed time of the runs they took part in, and
// the same input always gives the same output.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import {
  participationSegments,
  runTotal,
  stageTotals,
  toMs,
  type Segment,
} from '../../../src/shared/time-rules/index.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import { event, run } from '../fixtures/time-inputs.ts';

const ROUNDS = 500;
const BASE = Date.parse('2026-05-01T00:00:00.000Z');
const PEOPLE = ['p-a', 'p-b', 'p-c', 'unresolved:clone-x'];
const LETTERS: Array<['answer' | 'approved' | 'changes-requested', 'a' | 'A' | 'R']> = [
  ['answer', 'a'],
  ['approved', 'A'],
  ['changes-requested', 'R'],
];

interface Case {
  readonly runs: StageRun[];
  readonly events: DecisionEvent[];
  readonly now: number;
}

function randomCase(random: () => number, round: number): Case {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const minutes = (max: number) => Math.floor(random() * max) * 60_000;
  const iso = (ms: number) => new Date(ms).toISOString();
  const runs: StageRun[] = [];
  const events: DecisionEvent[] = [];
  const now = BASE + 48 * 3_600_000;
  const runCount = 1 + Math.floor(random() * 4);
  for (let r = 0; r < runCount; r += 1) {
    const id = `run-${round}-${r}`;
    const start = BASE + minutes(2_000);
    // Sometimes the end is before the start (clock difference between clones).
    const end = random() < 0.15 ? null : start + minutes(600) - (random() < 0.1 ? 3_600_000 : 0);
    const waits = Array.from({ length: Math.floor(random() * 3) }, () => {
      const ws = start + minutes(700) - minutes(60);
      return {
        start: iso(ws),
        end: random() < 0.2 ? null : iso(ws + minutes(200) - minutes(30)),
        closedBy: `${id}-e${Math.floor(random() * 6)}`,
      };
    });
    runs.push(
      run({
        stageRunId: id,
        stage: pick(['intent-capture', 'user-stories', 'code-generation']),
        unit: random() < 0.3 ? 'u1' : null,
        startedAt: iso(start),
        completedAt: end === null ? null : iso(end),
        outcome: end === null ? pick(['in-progress', 'awaiting-approval'] as const) : 'approved',
        waitIntervals: waits,
      }),
    );
    for (let e = 0; e < 6; e += 1) {
      const occurredAt = iso(start + minutes(800) - minutes(100));
      if (random() < 0.3) {
        events.push(
          event({
            eventId: `${id}-q${e}`,
            occurredAt,
            stageRunId: id,
            kind: 'question',
            letter: null,
            subkind: null,
            actorKind: 'agent',
            personKey: 'agent',
          }),
        );
      }
      const [kind, letter] = pick(LETTERS);
      events.push(
        event({
          eventId: `${id}-e${e}`,
          occurredAt,
          stageRunId: id,
          kind,
          letter,
          subkind: random() < 0.1 ? 'autonomous' : 'gate',
          personKey: pick(PEOPLE),
        }),
      );
    }
  }
  return { runs, events, now };
}

const cases = (() => {
  const random = makeRandom(20261104);
  return Array.from({ length: ROUNDS }, (_, round) => randomCase(random, round));
})();

const length = (s: Segment) => toMs(s.end) - toMs(s.start);

describe('time rules properties (NFR6.33, 500 seeded rounds)', () => {
  it('never produces a negative segment, run elapsed or wait', () => {
    for (const c of cases) {
      for (const segment of participationSegments(c.runs, c.events, c.now)) {
        expect(length(segment)).toBeGreaterThanOrEqual(0);
      }
      for (const r of c.runs) {
        const total = runTotal(r, c.now);
        expect(total.elapsedHours).toBeGreaterThanOrEqual(0);
        expect(total.waitHours).toBeGreaterThanOrEqual(0);
        expect(total.waitHours).toBeLessThanOrEqual(total.elapsedHours + 1e-9);
      }
    }
  });

  it("keeps a person's work + wait within the elapsed time of the runs they took part in", () => {
    for (const c of cases) {
      const segments = participationSegments(c.runs, c.events, c.now);
      const byPerson = new Map<string, { sum: number; runs: Set<string> }>();
      for (const s of segments) {
        const entry = byPerson.get(s.personKey) ?? { sum: 0, runs: new Set<string>() };
        entry.sum += length(s);
        entry.runs.add(s.stageRunId);
        byPerson.set(s.personKey, entry);
      }
      for (const entry of byPerson.values()) {
        const limit = c.runs
          .filter((r) => entry.runs.has(r.stageRunId))
          .reduce((n, r) => n + runTotal(r, c.now).elapsedHours * 3_600_000, 0);
        expect(entry.sum).toBeLessThanOrEqual(limit + 1);
      }
    }
  });

  it('gives the same output for the same input', () => {
    for (const c of cases.slice(0, 100)) {
      const first = JSON.stringify([
        participationSegments(c.runs, c.events, c.now),
        stageTotals(c.runs, c.now),
      ]);
      const copy = structuredClone(c);
      const second = JSON.stringify([
        participationSegments(copy.runs, copy.events, copy.now),
        stageTotals(copy.runs, copy.now),
      ]);
      expect(second).toBe(first);
    }
  });
});
