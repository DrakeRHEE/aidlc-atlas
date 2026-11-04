// BR28.3, BR28.4: elapsed and wait time of stage runs, stages and the intent.
// Hours are returned unrounded; only the display rounds (BR28.5).
import { spanMs, toHours } from './format.ts';
import { runSpan, waitMsOf, type RunInput } from './segments.ts';

export interface RunTotal {
  readonly stageRunId: string;
  readonly elapsedHours: number;
  readonly waitHours: number;
  /** Not finished: elapsed runs to `now` (BR28.3) and the run is left out of intentTotal. */
  readonly open: boolean;
}

/** BR28.3: elapsed = (completedAt or now) - startedAt, waits included; skipped runs are 0. */
export function runTotal(run: RunInput, now: number): RunTotal {
  if (run.outcome === 'skipped') {
    return { stageRunId: run.stageRunId, elapsedHours: 0, waitHours: 0, open: false };
  }
  const [start, end] = runSpan(run, now);
  return {
    stageRunId: run.stageRunId,
    elapsedHours: toHours(spanMs(start, end)),
    waitHours: toHours(waitMsOf(run, now)),
    open: run.completedAt === null,
  };
}

export interface UnitTotal {
  readonly unit: string;
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly open: boolean;
}

export interface StageTotal {
  readonly stage: string;
  readonly elapsedHours: number;
  readonly waitHours: number;
  /** At least one run of the stage is not finished. */
  readonly open: boolean;
  readonly runs: number;
  /** Construction unit runs summed per unit (BR27.2: the stage row is their sum). */
  readonly units: readonly UnitTotal[];
}

/** C12 stageTotals(runs, now): one row per stage in first-run order. */
export function stageTotals(runs: readonly RunInput[], now: number): StageTotal[] {
  const rows = new Map<
    string,
    { elapsed: number; wait: number; open: boolean; runs: number; units: Map<string, UnitTotal> }
  >();
  for (const run of runs) {
    const total = runTotal(run, now);
    let row = rows.get(run.stage);
    if (!row) {
      row = { elapsed: 0, wait: 0, open: false, runs: 0, units: new Map() };
      rows.set(run.stage, row);
    }
    row.elapsed += total.elapsedHours;
    row.wait += total.waitHours;
    row.open ||= total.open;
    row.runs += 1;
    if (run.unit !== null) {
      const unit = row.units.get(run.unit) ?? {
        unit: run.unit,
        elapsedHours: 0,
        waitHours: 0,
        open: false,
      };
      row.units.set(run.unit, {
        unit: run.unit,
        elapsedHours: unit.elapsedHours + total.elapsedHours,
        waitHours: unit.waitHours + total.waitHours,
        open: unit.open || total.open,
      });
    }
  }
  return [...rows.entries()].map(([stage, row]) => ({
    stage,
    elapsedHours: row.elapsed,
    waitHours: row.wait,
    open: row.open,
    runs: row.runs,
    units: [...row.units.values()],
  }));
}

export interface IntentTotal {
  readonly elapsedHours: number;
  readonly waitHours: number;
}

/** C12 intentTotal(runs, now): approved runs only (BR28.4, FR5.3). */
export function intentTotal(runs: readonly RunInput[], now: number): IntentTotal {
  let elapsed = 0;
  let wait = 0;
  for (const run of runs) {
    if (run.outcome !== 'approved') continue;
    const total = runTotal(run, now);
    elapsed += total.elapsedHours;
    wait += total.waitHours;
  }
  return { elapsedHours: elapsed, waitHours: wait };
}
