// U11 Gantt row performance (NFR1.14, performance-design.md section 3): 500 stage runs - 20
// units x 5 Construction stages x 5 runs on average (3 to 7, fixed seed) - turned into rows
// and bars. Two warm-up calls, then the median of seven timed calls: local 20 ms, CI 40 ms
// (the doubling rule on CI). Only the pure call is timed. Made-up data; no names.
import { describe, expect, it } from 'vitest';
import type { StageRun } from '../../../src/shared/contracts/index.ts';
import { buildGanttRows } from '../../../src/web/u4-decisions-time/timeline/gantt-rows.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

const LIMIT_MS = process.env.CI ? 40 : 20;
const UNITS = 20;
const STAGES = ['functional-design', 'nfr-requirements', 'nfr-design', 'code-generation', 'build'];
const HOUR = 3_600_000;
const START = Date.parse('2026-10-01T00:00:00Z');
const iso = (t: number) => new Date(t).toISOString();

function synthRuns(seed: number): StageRun[] {
  const random = makeRandom(seed);
  const runs: StageRun[] = [];
  let t = START;
  let extra = 0;
  // Pairs of reruns (3 + 7, 4 + 6, 5 + 5) keep the total at exactly 500.
  for (let u = 0; u < UNITS; u += 1) {
    for (let s = 0; s < STAGES.length; s += 1) {
      const first = (u * STAGES.length + s) % 2 === 0;
      if (first) extra = Math.floor(random() * 3);
      const count = first ? 3 + extra : 7 - extra;
      for (let k = 0; k < count; k += 1) {
        const length = HOUR + Math.floor(random() * 6 * HOUR);
        const last = k === count - 1;
        runs.push(
          run({
            stageRunId: `u${u}-s${s}-k${k}`,
            stage: STAGES[s]!,
            unit: `u${u}`,
            phase: 'construction',
            startedAt: iso(t),
            completedAt: last && u === UNITS - 1 ? null : iso(t + length),
            outcome: last ? 'approved' : 'revising',
            waitIntervals: [
              { start: iso(t + length / 2), end: iso(t + length), closedBy: `A-${u}-${s}-${k}` },
            ],
          }),
        );
        t += length;
      }
    }
  }
  return runs;
}

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[values.length >> 1]!;

describe('Gantt row performance (NFR1.14)', () => {
  it(`builds rows and bars for 500 runs in a median of ${LIMIT_MS} ms`, () => {
    const runs = synthRuns(20261106);
    const checklist = STAGES.map((stage) => row(stage, '-', 'construction'));
    const now = START + 4_000 * HOUR;
    expect(runs).toHaveLength(500);
    for (let i = 0; i < 2; i += 1) buildGanttRows(runs, checklist, now);
    const times: number[] = [];
    let model = buildGanttRows(runs, checklist, now);
    for (let i = 0; i < 7; i += 1) {
      const started = performance.now();
      model = buildGanttRows(runs, checklist, now);
      times.push(performance.now() - started);
    }
    // 5 head rows + 5 x 20 unit rows, every run drawn once.
    expect(model.rows).toHaveLength(STAGES.length * (UNITS + 1));
    expect(model.rows.filter((r) => r.kind === 'unit').reduce((n, r) => n + r.bars.length, 0)).toBe(
      500,
    );
    console.log(`NFR1.14 buildGanttRows median: ${median(times).toFixed(2)} ms`);
    expect(median(times)).toBeLessThan(LIMIT_MS);
  });

  // U17 (NFR1.175): the cost of the new work is the ROW count, not the node count - the scale
  // case is 200 bar-less planned plugin rows on top of the same 500 runs, with the phase
  // grouping pass included. The limit is unchanged (performance-design.md section 2).
  it(`builds the same rows with 200 planned plugin rows and the groups in a median of ${LIMIT_MS} ms`, () => {
    const runs = synthRuns(20261106);
    const planned = Array.from({ length: 200 }, (_, i) =>
      row(`plugin-stage-${i}`, ' ', i % 3 === 0 ? 'operation' : 'made-up-phase'),
    );
    const checklist = [...STAGES.map((stage) => row(stage, '-', 'construction')), ...planned];
    const pluginStages = planned.map((item) => ({
      slug: item.stage,
      plugin: 'prd-doc',
      phase: item.phase ?? 'made-up-phase',
      enabledNow: true,
    }));
    const now = START + 4_000 * HOUR;
    for (let i = 0; i < 2; i += 1) buildGanttRows(runs, checklist, now, pluginStages);
    const times: number[] = [];
    let model = buildGanttRows(runs, checklist, now, pluginStages);
    for (let i = 0; i < 7; i += 1) {
      const started = performance.now();
      model = buildGanttRows(runs, checklist, now, pluginStages);
      times.push(performance.now() - started);
    }
    expect(model.rows).toHaveLength(STAGES.length * (UNITS + 1) + planned.length);
    expect(model.rows.filter((r) => r.bars.length === 0)).toHaveLength(planned.length);
    // Six groups at most, whatever the number of rows (NFR1.176).
    expect(model.groups.length).toBeLessThanOrEqual(6);
    console.log(`NFR1.175 buildGanttRows + groups median: ${median(times).toFixed(2)} ms`);
    expect(median(times)).toBeLessThan(LIMIT_MS);
  });
});
