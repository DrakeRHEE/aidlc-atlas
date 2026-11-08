// U11 Gantt rows (BR85.1, NFR6.11; AC3.1.1, AC3.1.3): row order from the state file, a stage
// run again on one row, Construction head + unit rows, open runs to `now`, waits from runWaits,
// the axis end rule, an unknown phase as neutral, and no runs. Pure function, no DOM.
import { describe, expect, it } from 'vitest';
import type { StageRun } from '../../../src/shared/contracts/index.ts';
import { buildGanttRows } from '../../../src/web/u4-decisions-time/timeline/gantt-rows.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { at, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

const ms = (hhmm: string) => Date.parse(at(hhmm));
const NOW = ms('20:00');

const done = (id: string, stage: string, from: string, to: string, extra: Partial<StageRun> = {}) =>
  run({
    stageRunId: id,
    stage,
    startedAt: at(from),
    completedAt: at(to),
    outcome: 'approved',
    ...extra,
  });

describe('buildGanttRows (BR85.1)', () => {
  it('keeps the state-file order, puts unlisted stages last and leaves out stages without runs', () => {
    const model = buildGanttRows(
      [
        done('r2', 'requirements-analysis', '09:00', '10:00', { phase: 'inception' }),
        done('r1', 'intent-capture', '07:00', '08:00'),
        done('r9', 'extra-stage', '11:00', '12:00', { phase: null }),
      ],
      [
        row('intent-capture', 'x', 'ideation'),
        row('market-research', ' ', 'ideation', 'SKIP'),
        row('requirements-analysis', 'x', 'inception'),
      ],
      NOW,
    );
    expect(model.rows.map((r) => r.stage)).toEqual([
      'intent-capture',
      'requirements-analysis',
      'extra-stage',
    ]);
    expect(model.rows.map((r) => r.status)).toEqual(['complete', 'complete', 'complete']);
    expect(model.rows[0]!.meaning).toBe('phase.ideation');
  });

  it('draws a stage run again (revising) as several bars on one row, by start', () => {
    const model = buildGanttRows(
      [
        done('b', 'user-stories', '10:00', '11:00'),
        done('a', 'user-stories', '08:00', '09:00', { outcome: 'revising' }),
      ],
      [row('user-stories', 'x', 'inception')],
      NOW,
    );
    expect(model.rows).toHaveLength(1);
    expect(model.rows[0]!.bars.map((b) => b.id)).toEqual(['a', 'b']);
    expect(model.rows[0]!.bars.map((b) => b.elapsedHours)).toEqual([1, 1]);
  });

  it('gives a Construction stage a head row covering its unit runs, then one row per unit', () => {
    const model = buildGanttRows(
      [
        done('u2-1', 'code-generation', '12:00', '13:00', { unit: 'u2', phase: 'construction' }),
        done('u1-1', 'code-generation', '10:00', '11:00', { unit: 'u1', phase: 'construction' }),
        done('u1-2', 'code-generation', '14:00', '15:30', { unit: 'u1', phase: 'construction' }),
      ],
      [row('code-generation', 'x', 'construction')],
      NOW,
    );
    expect(model.rows.map((r) => [r.kind, r.unit])).toEqual([
      ['head', null],
      ['unit', 'u1'],
      ['unit', 'u2'],
    ]);
    const head = model.rows[0]!;
    expect([head.bars[0]!.start, head.bars[0]!.end]).toEqual([ms('10:00'), ms('15:30')]);
    expect(head.unitRowIds).toEqual(model.rows.slice(1).map((r) => r.id));
    expect(model.rows[1]!.bars).toHaveLength(2);
    expect(model.rows[1]!.parentId).toBe(head.id);
  });

  it('draws an open run up to now and marks it open (AC3.1.3)', () => {
    const model = buildGanttRows(
      [
        done('r1', 'intent-capture', '07:00', '08:00'),
        run({ stageRunId: 'r2', stage: 'user-stories', startedAt: at('09:00') }),
      ],
      [row('intent-capture', 'x', 'ideation'), row('user-stories', '-', 'inception')],
      NOW,
    );
    const open = model.rows[1]!.bars[0]!;
    expect([open.end, open.open]).toEqual([NOW, true]);
    expect(model.rows[1]!.status).toBe('in-progress');
    expect(model.rows[0]!.bars[0]!.open).toBe(false);
  });

  it('puts the approval waits of runWaits inside the bar (an open wait to now)', () => {
    const model = buildGanttRows(
      [
        run({
          stageRunId: 'r1',
          stage: 'requirements-analysis',
          startedAt: at('09:00'),
          completedAt: at('12:00'),
          outcome: 'approved',
          waitIntervals: [{ start: at('10:00'), end: at('11:00'), closedBy: 'A1' }],
        }),
        run({
          stageRunId: 'r2',
          stage: 'user-stories',
          startedAt: at('13:00'),
          outcome: 'awaiting-approval',
          waitIntervals: [{ start: at('15:00'), end: null, closedBy: null }],
        }),
      ],
      [],
      NOW,
    );
    expect(model.rows[0]!.bars[0]!.waits).toEqual([[ms('10:00'), ms('11:00')]]);
    expect(model.rows[0]!.bars[0]!.waitHours).toBe(1);
    expect(model.rows[1]!.bars[0]!.waits).toEqual([[ms('15:00'), NOW]]);
  });

  it('ends the axis at now while a run is open and at the last end otherwise', () => {
    const finished = buildGanttRows(
      [done('r1', 'a', '07:00', '08:00'), done('r2', 'b', '08:30', '09:15')],
      [],
      NOW,
    );
    expect([finished.start, finished.end]).toEqual([ms('07:00'), ms('09:15')]);
    const open = buildGanttRows(
      [
        done('r1', 'a', '07:00', '08:00'),
        run({ stageRunId: 'r2', stage: 'b', startedAt: at('08:30') }),
      ],
      [],
      NOW,
    );
    expect([open.start, open.end]).toEqual([ms('07:00'), NOW]);
  });

  it('draws a missing or unknown phase as neutral (NFR6.11)', () => {
    const model = buildGanttRows(
      [
        done('r1', 'odd-stage', '07:00', '08:00', { phase: 'Testing' }),
        done('r2', 'loose-stage', '08:00', '09:00', { phase: null }),
        done('r3', 'named-stage', '09:00', '10:00', { phase: 'Operation' }),
      ],
      [],
      NOW,
    );
    expect(model.rows.map((r) => r.meaning)).toEqual(['neutral', 'neutral', 'phase.operation']);
  });

  it('gives no rows and a zero axis for no runs, and leaves skipped runs out', () => {
    // U17 (BR130.1): the model also carries `groups`, empty when there is no row (value only).
    expect(buildGanttRows([], [row('intent-capture', ' ', 'ideation')], NOW)).toEqual({
      rows: [],
      start: 0,
      end: 0,
      groups: [],
    });
    const skipped = buildGanttRows(
      [run({ stageRunId: 's', stage: 'market-research', outcome: 'skipped' })],
      [],
      NOW,
    );
    expect(skipped.rows).toEqual([]);
  });
});
