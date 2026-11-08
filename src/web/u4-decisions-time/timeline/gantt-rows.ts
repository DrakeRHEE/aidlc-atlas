// U11 BR85.1: rows and bars of the horizontal Gantt as a pure function (performance-design.md
// section 3: one grouping pass, then the bars of each row sorted by start - O(R log R)).
//   order  - the rows of buildTimelineRows (the state file's stage list, stages with runs but
//            not in the state file last) and their status; stages without a drawable run have
//            no bar and are left out (the [table] view still lists them)
//   rows   - one row per (stage, unit); a stage that ran again has several bars on its row;
//            a stage with unit runs (Construction) has a head row whose one bar covers all its
//            unit runs, then one row per unit in first-start order
//   bars   - [startedAt, completedAt or now]; an open run ends at `now` and is marked open;
//            the waits inside are the run's runWaits intervals (C12)
//   axis   - starts at the first start; ends at `now` while a run is open, else at the last end
//   phase  - the checklist phase as a VisualKit phase meaning; a missing or unknown phase is
//            'neutral' (drawn with the text "기타")
// U17 (BR130.1, BR130.6): the model also carries the phase `groups` (gantt-groups.ts) and a row
// may carry a plugin `attribution`. A checklist-only stage WITH an attribution comes back as a
// bar-less planned row; every other stage without a drawable run is still left out.
import type {
  PluginAttribution,
  StageChecklistItem,
  StageRun,
} from '../../../shared/contracts/index.ts';
import { runTotal, runWaits, toMs, type Interval } from '../../../shared/time-rules/index.ts';
import type { SemanticMeaning } from '../../app-shell/visual/index.ts';
import { buildGanttGroups, type GanttPhaseGroup } from './gantt-groups.ts';
import { buildTimelineRows, type RowStatus } from './rows.ts';

const PHASES = ['initialization', 'ideation', 'inception', 'construction', 'operation'] as const;
type Phase = (typeof PHASES)[number];

export type GanttRowKind = 'stage' | 'head' | 'unit';

export interface GanttBar {
  /** Stable id for focus and tooltips (the run id, or 'head:<stage>' for a head bar). */
  readonly id: string;
  readonly start: number;
  readonly end: number;
  /** Not finished: the bar runs to `now`. */
  readonly open: boolean;
  /** Approval waits inside the bar (UTC ms), from runWaits. */
  readonly waits: readonly Interval[];
  readonly elapsedHours: number;
  readonly waitHours: number;
}

export interface GanttRow {
  readonly id: string;
  readonly kind: GanttRowKind;
  readonly stage: string;
  readonly unit: string | null;
  /** The phase as written (lower case), null when unknown to the records. */
  readonly phase: string | null;
  /** phase.<phase> for the five known phases, otherwise neutral. */
  readonly meaning: SemanticMeaning;
  readonly status: RowStatus;
  readonly bars: readonly GanttBar[];
  /** Head rows: the ids of their unit rows (folded by default). */
  readonly unitRowIds: readonly string[];
  /** Unit rows: the id of their head row. */
  readonly parentId: string | null;
  /** U17 (C35): set when the row's stage is a plugin stage; absent = ordinary stage. */
  readonly attribution?: PluginAttribution;
}

export interface GanttModel {
  readonly rows: readonly GanttRow[];
  /** Time axis in UTC ms; equal to 0 / 0 when there is no bar. */
  readonly start: number;
  readonly end: number;
  /** U17 (BR130.1): the phase groups over the same rows, five known phases then 'other'. */
  readonly groups: readonly GanttPhaseGroup[];
}

export function phaseMeaning(phase: string | null): SemanticMeaning {
  const lower = phase?.toLowerCase() ?? '';
  return (PHASES as readonly string[]).includes(lower) ? `phase.${lower as Phase}` : 'neutral';
}

function barOf(run: StageRun, now: number): GanttBar {
  const start = toMs(run.startedAt);
  const end = Math.max(start, run.completedAt === null ? now : toMs(run.completedAt));
  const total = runTotal(run, now);
  return {
    id: run.stageRunId,
    start,
    end,
    open: run.completedAt === null,
    waits: runWaits(run, now).map((w): Interval => [w[0], w[1]]),
    elapsedHours: total.elapsedHours,
    waitHours: total.waitHours,
  };
}

const byStart = (a: GanttBar, b: GanttBar): number => a.start - b.start || (a.id < b.id ? -1 : 1);

function headBar(stage: string, bars: readonly GanttBar[]): GanttBar {
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  let elapsed = 0;
  let wait = 0;
  for (const b of bars) {
    start = Math.min(start, b.start);
    end = Math.max(end, b.end);
    elapsed += b.elapsedHours;
    wait += b.waitHours;
  }
  return {
    id: `head:${stage}`,
    start,
    end,
    open: bars.some((b) => b.open),
    waits: [],
    elapsedHours: elapsed,
    waitHours: wait,
  };
}

interface StageRuns {
  readonly own: GanttBar[];
  readonly units: Map<string, GanttBar[]>;
}

/** Groups the drawable runs by stage and unit in one pass (skipped runs have no bar). */
function groupRuns(runs: readonly StageRun[], now: number): Map<string, StageRuns> {
  const byStage = new Map<string, StageRuns>();
  for (const run of runs) {
    if (run.outcome === 'skipped') continue;
    let entry = byStage.get(run.stage);
    if (!entry) {
      entry = { own: [], units: new Map() };
      byStage.set(run.stage, entry);
    }
    const bar = barOf(run, now);
    if (run.unit === null) entry.own.push(bar);
    else {
      const list = entry.units.get(run.unit) ?? [];
      list.push(bar);
      entry.units.set(run.unit, list);
    }
  }
  return byStage;
}

export function buildGanttRows(
  runs: readonly StageRun[],
  checklist: readonly StageChecklistItem[],
  now: number,
  /** U17 (C35 meta.pluginStages): the attributable plugin stages; absent = none. */
  pluginStages: readonly PluginAttribution[] = [],
): GanttModel {
  const grouped = groupRuns(runs, now);
  const attributionOf = new Map(pluginStages.map((a) => [a.slug, a]));
  const rows: GanttRow[] = [];
  for (const timelineRow of buildTimelineRows(checklist, runs, now)) {
    const entry = grouped.get(timelineRow.stage);
    const { stage, phase, status } = timelineRow;
    const meaning = phaseMeaning(phase);
    const attribution = attributionOf.get(stage);
    const plugin = attribution ? { attribution } : {};
    const base = { stage, phase, meaning, ...plugin };
    if (!entry) {
      // U17 (BR130.6): a checklist-only stage is drawn only when it is a plugin stage - the
      // FR6.3 case-2 row of the mockup. With no bar it adds nothing to `placed` (the keyboard
      // bar order and barMover are unchanged) and `axisOf` sees no bar, so the axis holds.
      if (!attribution) continue;
      rows.push({
        ...base,
        id: `stage:${stage}`,
        kind: 'stage',
        unit: null,
        status,
        bars: [],
        unitRowIds: [],
        parentId: null,
      });
      continue;
    }
    if (entry.units.size === 0) {
      rows.push({
        ...base,
        id: `stage:${stage}`,
        kind: 'stage',
        unit: null,
        status,
        bars: entry.own.sort(byStart),
        unitRowIds: [],
        parentId: null,
      });
      continue;
    }
    const headId = `head:${stage}`;
    const units = [...entry.units.entries()].map(([unit, bars]) => ({
      unit,
      bars: bars.sort(byStart),
    }));
    units.sort((a, b) => a.bars[0]!.start - b.bars[0]!.start || (a.unit < b.unit ? -1 : 1));
    const all = [...entry.own, ...units.flatMap((u) => u.bars)];
    const unitStatus = new Map(timelineRow.units.map((u) => [u.unit, u.status]));
    rows.push({
      ...base,
      id: headId,
      kind: 'head',
      unit: null,
      status,
      bars: [headBar(stage, all)],
      unitRowIds: units.map((u) => `unit:${stage}@${u.unit}`),
      parentId: null,
    });
    for (const u of units) {
      rows.push({
        ...base,
        id: `unit:${stage}@${u.unit}`,
        kind: 'unit',
        unit: u.unit,
        status: unitStatus.get(u.unit) ?? status,
        bars: u.bars,
        unitRowIds: [],
        parentId: headId,
      });
    }
  }
  return { rows, ...axisOf(rows, now), groups: buildGanttGroups(rows) };
}

/** BR85.1: first start to `now` while a run is open, else to the last end (one definition). */
function axisOf(rows: readonly GanttRow[], now: number): { start: number; end: number } {
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  let open = false;
  for (const row of rows) {
    if (row.kind === 'head') continue;
    for (const bar of row.bars) {
      start = Math.min(start, bar.start);
      end = Math.max(end, bar.end);
      open ||= bar.open;
    }
  }
  if (!Number.isFinite(start)) return { start: 0, end: 0 };
  if (open) end = Math.max(end, now);
  return { start, end: end > start ? end : start + 1 };
}
