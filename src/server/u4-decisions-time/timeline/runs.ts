// BR27: stage runs.
//   BR27.1 - outside unit stages, every STAGE_STARTED opens a run (a repeated start closes the
//            previous run: the stage came back); STAGE_AWAITING_APPROVAL opens a wait,
//            GATE_REJECTED closes it (revising), GATE_APPROVED - or STAGE_COMPLETED of a stage
//            without a gate - completes the run.
//   BR27.2 - a stage with UNIT_STARTED entries gets one run per stage x unit. The run starts at
//            UNIT_STARTED or at the earliest entry placed on it, whichever is earlier; when an
//            entry comes before UNIT_STARTED (the unit event was written after the work), the
//            run starts where the unit's previous run ended. It never starts before that end.
//            It ends at UNIT_COMPLETED or the latest entry placed on it, whichever is later.
//            The unit-end approval (Gate Scope unit-end) belongs to the unit's last run: its wait
//            runs from the unit's last UNIT_COMPLETED to the approval, except for an Autonomous
//            approval, which has no wait. STAGE_* entries of unit stages make no runs, so no
//            time is counted twice.
//          - Old records without UNIT_STARTED: BR27.1, and a Construction run without an end
//            ends at the next stage's STAGE_STARTED (or stays in progress).
import type {
  CodeChangeCount,
  StageChecklistItem,
  StageOutcome,
  StageOutputFile,
  StageRun,
  StageRunOutput,
  WaitInterval,
} from '../../../shared/contracts/index.ts';
import { NO_STAGE } from '../../../shared/contracts/index.ts';
import type { AuditEntry } from '../../record-reader/index.ts';
import { ownUnit } from './placement.ts';
import type { Placement } from './types.ts';

/** Construction stages when the state file gives no phase (AI-DLC 2.x stage names). */
export const CONSTRUCTION_STAGES: ReadonlySet<string> = new Set([
  'functional-design',
  'nfr-requirements',
  'nfr-design',
  'infrastructure-design',
  'code-generation',
  'build-and-test',
  'ci-pipeline',
]);

const STAGE_EVENTS = new Set([
  'STAGE_STARTED',
  'STAGE_COMPLETED',
  'STAGE_AWAITING_APPROVAL',
  'STAGE_REVISING',
]);

interface MutableRun {
  stage: string;
  unit: string | null;
  start: number;
  end: number | null;
  waits: { start: number; end: number | null; closedBy: string | null }[];
  outcome: StageOutcome;
  awaitingAt: number | null;
  /** Construction run of an old record: ends at the next stage's start. */
  legacyConstruction: boolean;
}

export interface RunsInput {
  readonly intentKey: string;
  /** Every entry of the intent in BR9.6 order. */
  readonly entries: readonly AuditEntry[];
  readonly placement: ReadonlyMap<string, Placement>;
  readonly unitStages: ReadonlySet<string>;
  readonly checklist: readonly StageChecklistItem[];
  readonly stageOutputs: readonly StageOutputFile[];
  readonly codeChanges: readonly CodeChangeCount[];
}

export interface RunsResult {
  readonly runs: StageRun[];
  /** The run an entry belongs to (BR26.3 placement + time). */
  runOf(entry: AuditEntry): string | null;
  phaseOf(stage: string): string | null;
}

const isAutonomous = (e: AuditEntry): boolean =>
  (e.fields.Autonomous ?? '').trim().toLowerCase() === 'true';
const isUnitEnd = (e: AuditEntry): boolean =>
  (e.event === 'GATE_APPROVED' || e.event === 'GATE_REJECTED') &&
  (e.fields['Gate Scope'] ?? '').trim() === 'unit-end';

function closeWait(run: MutableRun, t: number, closedBy: string | null): void {
  const open = run.waits.find((w) => w.end === null);
  if (open) {
    open.end = Math.max(open.start, t);
    open.closedBy = closedBy;
  }
}

/** BR27.1 for one entry of a stage without unit runs. */
function stageStep(
  runs: Map<string, MutableRun[]>,
  entry: AuditEntry,
  stage: string,
  isConstruction: (stage: string) => boolean,
): void {
  const t = Date.parse(entry.timestamp);
  const list = runs.get(stage) ?? [];
  runs.set(stage, list);
  const open = (): MutableRun => {
    const run: MutableRun = {
      stage,
      unit: null,
      start: t,
      end: null,
      waits: [],
      outcome: 'in-progress',
      awaitingAt: null,
      legacyConstruction: isConstruction(stage),
    };
    list.push(run);
    return run;
  };
  const current = (): MutableRun => list[list.length - 1] ?? open();
  switch (entry.event) {
    case 'STAGE_STARTED': {
      // The work moved on: an open run of another stage ends here. An old Construction run
      // without an end counts as finished there (BR27.2 fallback); any other keeps its state
      // (not approved, so it stays out of the intent sum).
      for (const [other, otherRuns] of runs) {
        const last = otherRuns[otherRuns.length - 1];
        if (other === stage || !last || last.end !== null) continue;
        last.end = Math.max(last.start, t);
        closeWait(last, t, null);
        if (last.legacyConstruction) last.outcome = 'approved';
      }
      const previous = list[list.length - 1];
      if (previous && previous.end === null) {
        previous.end = Math.max(previous.start, t);
        closeWait(previous, t, null);
      }
      open();
      return;
    }
    case 'STAGE_AWAITING_APPROVAL': {
      const run = current();
      if (run.end !== null) return;
      closeWait(run, t, null);
      run.waits.push({ start: t, end: null, closedBy: null });
      run.outcome = 'awaiting-approval';
      run.awaitingAt = t;
      return;
    }
    case 'GATE_REJECTED': {
      const run = current();
      if (run.end !== null) return;
      closeWait(run, t, entry.recordId);
      run.outcome = 'revising';
      return;
    }
    case 'STAGE_REVISING': {
      const run = current();
      if (run.end === null) run.outcome = 'revising';
      return;
    }
    case 'GATE_APPROVED':
    case 'STAGE_COMPLETED': {
      const run = current();
      if (run.end !== null) return;
      closeWait(run, t, entry.event === 'GATE_APPROVED' ? entry.recordId : null);
      run.end = Math.max(run.start, t);
      run.outcome = 'approved';
      return;
    }
    default:
      current();
  }
}

interface Occurrence {
  readonly stage: string;
  readonly unit: string;
  unitStart: number | null;
  unitEnd: number | null;
  attached: number[];
  approval: { t: number; recordId: string; rejected: boolean; autonomous: boolean } | null;
}

/** BR27.2: unit runs of the unit stages. */
function unitRuns(input: RunsInput, approvalRun: Map<string, Occurrence>): Occurrence[] {
  const occurrences: Occurrence[] = [];
  const latest = (stage: string, unit: string, t: number): Occurrence | undefined => {
    const own = occurrences.filter((o) => o.stage === stage && o.unit === unit);
    const started = own.filter((o) => o.unitStart !== null && o.unitStart <= t);
    return started[started.length - 1] ?? own[0];
  };
  const create = (stage: string, unit: string, unitStart: number | null): Occurrence => {
    const o: Occurrence = { stage, unit, unitStart, unitEnd: null, attached: [], approval: null };
    occurrences.push(o);
    return o;
  };
  const unitEnds: AuditEntry[] = [];
  // Pass 1: the unit events themselves, so early entries find the run they belong to.
  for (const entry of input.entries) {
    if (entry.event !== 'UNIT_STARTED' && entry.event !== 'UNIT_COMPLETED') continue;
    const t = Date.parse(entry.timestamp);
    const stage = entry.fields.Stage?.trim() ?? '';
    const unit = ownUnit(entry) ?? '';
    if (entry.event === 'UNIT_STARTED') create(stage, unit, t);
    else {
      const open = occurrences.filter(
        (o) => o.stage === stage && o.unit === unit && o.unitEnd === null,
      );
      const target = open[open.length - 1] ?? create(stage, unit, null);
      target.unitEnd = t;
    }
  }
  // Pass 2: every other entry placed on a unit stage.
  for (const entry of input.entries) {
    if (entry.event === 'UNIT_STARTED' || entry.event === 'UNIT_COMPLETED') continue;
    const place = input.placement.get(entry.recordId);
    const t = Date.parse(entry.timestamp);
    if (isUnitEnd(entry)) {
      unitEnds.push(entry);
      continue;
    }
    if (!place || place.unit === null || !input.unitStages.has(place.stage)) continue;
    if (STAGE_EVENTS.has(entry.event)) continue;
    (latest(place.stage, place.unit, t) ?? create(place.stage, place.unit, null)).attached.push(t);
  }
  for (const entry of unitEnds) {
    const unit = ownUnit(entry) ?? input.placement.get(entry.recordId)?.unit ?? null;
    if (unit === null) continue;
    const t = Date.parse(entry.timestamp);
    const own = occurrences.filter((o) => o.unit === unit && (o.unitStart ?? 0) <= t);
    const last = own.sort((a, b) => (a.unitStart ?? 0) - (b.unitStart ?? 0))[own.length - 1];
    if (!last) continue;
    last.approval = {
      t,
      recordId: entry.recordId,
      rejected: entry.event === 'GATE_REJECTED',
      autonomous: isAutonomous(entry),
    };
    approvalRun.set(entry.recordId, last);
  }
  return occurrences;
}

/** Turns unit occurrences into runs, unit by unit in start order. */
function unitOccurrenceRuns(
  occurrences: readonly Occurrence[],
  runOfOccurrence: Map<Occurrence, MutableRun>,
): MutableRun[] {
  const byUnit = new Map<string, Occurrence[]>();
  for (const o of occurrences) byUnit.set(o.unit, [...(byUnit.get(o.unit) ?? []), o]);
  const out: MutableRun[] = [];
  for (const list of byUnit.values()) {
    const sortKey = (o: Occurrence) => o.unitStart ?? Math.min(...o.attached, Infinity);
    list.sort((a, b) => sortKey(a) - sortKey(b));
    let previousEnd: number | null = null;
    let lastCompleted: number | null = null;
    for (const o of list) {
      const earliest = o.attached.length > 0 ? Math.min(...o.attached) : null;
      let start: number;
      if (o.unitStart === null) start = earliest ?? previousEnd ?? 0;
      else if (earliest !== null && earliest < o.unitStart) start = previousEnd ?? earliest;
      else start = o.unitStart;
      if (previousEnd !== null) start = Math.max(start, previousEnd);
      const latestAttached = o.attached.length > 0 ? Math.max(...o.attached) : null;
      const ends = [o.unitEnd, latestAttached, o.approval?.t ?? null].filter(
        (x): x is number => x !== null,
      );
      const finished = o.unitEnd !== null || o.approval !== null;
      const end = finished ? Math.max(start, ...ends) : null;
      if (o.unitEnd !== null) lastCompleted = o.unitEnd;
      const waits: MutableRun['waits'] = [];
      if (o.approval && !o.approval.autonomous) {
        waits.push({
          start: Math.max(start, lastCompleted ?? o.approval.t),
          end: o.approval.t,
          closedBy: o.approval.recordId,
        });
      }
      const run: MutableRun = {
        stage: o.stage,
        unit: o.unit,
        start,
        end,
        waits,
        outcome: o.approval?.rejected ? 'revising' : finished ? 'approved' : 'in-progress',
        awaitingAt: waits[0]?.start ?? null,
        legacyConstruction: false,
      };
      runOfOccurrence.set(o, run);
      out.push(run);
      previousEnd = end ?? latestAttached ?? start;
    }
  }
  return out;
}

const iso = (ms: number): string => new Date(ms).toISOString();

function outputsOf(files: readonly StageOutputFile[], stage: string, unit: string | null) {
  return files
    .filter((f) => f.stage === stage && f.unit === unit)
    .map((f): StageRunOutput => ({
      path: f.path,
      name: f.name,
      kind: f.name === 'source-manifest.json' ? 'code' : 'document',
    }));
}

export function buildRuns(input: RunsInput): RunsResult {
  const phases = new Map(input.checklist.map((c) => [c.stage, c.phase]));
  const phaseOf = (stage: string): string | null =>
    phases.get(stage) ?? (CONSTRUCTION_STAGES.has(stage) ? 'construction' : null);
  const isConstruction = (stage: string) => phaseOf(stage) === 'construction';

  const stageRuns = new Map<string, MutableRun[]>();
  for (const entry of input.entries) {
    const stage = input.placement.get(entry.recordId)?.stage ?? NO_STAGE;
    if (stage === NO_STAGE || input.unitStages.has(stage)) continue;
    if (entry.event === 'UNIT_STARTED' || entry.event === 'UNIT_COMPLETED') continue;
    stageStep(stageRuns, entry, stage, isConstruction);
  }
  const approvalRun = new Map<string, Occurrence>();
  const occurrences = unitRuns(input, approvalRun);
  const runOfOccurrence = new Map<Occurrence, MutableRun>();
  const unitMutable = unitOccurrenceRuns(occurrences, runOfOccurrence);
  const mutable = [...[...stageRuns.values()].flat(), ...unitMutable].sort(
    (a, b) => a.start - b.start || (a.stage < b.stage ? -1 : a.stage > b.stage ? 1 : 0),
  );

  const changes = new Map(input.codeChanges.map((c) => [c.unit, c.writes]));
  const ids = new Set<string>();
  const runs: StageRun[] = [];
  const idOf = new Map<MutableRun, string>();
  for (const m of mutable) {
    let id = `${input.intentKey}#${m.stage}${m.unit !== null ? `@${m.unit}` : ''}#${iso(m.start)}`;
    for (let n = 2; ids.has(id); n += 1) id = `${id}~${n}`;
    ids.add(id);
    idOf.set(m, id);
    const waits: WaitInterval[] = m.waits.map((w) => ({
      start: iso(w.start),
      end: w.end === null ? null : iso(w.end),
      closedBy: w.closedBy,
    }));
    runs.push({
      stageRunId: id,
      intentKey: input.intentKey,
      stage: m.stage,
      unit: m.unit,
      phase: phaseOf(m.stage),
      startedAt: iso(m.start),
      awaitingApprovalAt: m.awaitingAt === null ? null : iso(m.awaitingAt),
      waitIntervals: waits,
      completedAt: m.end === null ? null : iso(m.end),
      outcome: m.outcome,
      outputs: outputsOf(input.stageOutputs, m.stage, m.unit),
      codeChanges:
        m.stage === 'code-generation' && m.unit !== null ? (changes.get(m.unit) ?? null) : null,
    });
  }

  const byStage = new Map<string, Array<{ run: StageRun; start: number; end: number }>>();
  runs.forEach((run, i) => {
    const m = mutable[i]!;
    const list = byStage.get(run.stage) ?? [];
    list.push({ run, start: m.start, end: m.end ?? Number.POSITIVE_INFINITY });
    byStage.set(run.stage, list);
  });
  // A unit-end approval belongs to the unit's last run, whatever stage it names.
  const unitEndRun = new Map<string, string>();
  for (const [recordId, occurrence] of approvalRun) {
    const m = runOfOccurrence.get(occurrence);
    const id = m ? idOf.get(m) : undefined;
    if (id) unitEndRun.set(recordId, id);
  }

  const runOf = (entry: AuditEntry): string | null => {
    const special = unitEndRun.get(entry.recordId);
    if (special) return special;
    const place = input.placement.get(entry.recordId);
    if (!place) return null;
    const list = byStage.get(place.stage);
    if (!list || list.length === 0) return null;
    const t = Date.parse(entry.timestamp);
    const pick = (items: typeof list) =>
      items.filter((r) => r.start <= t).pop() ?? items[0] ?? null;
    const sameUnit = list.filter((r) => r.run.unit === place.unit);
    if (sameUnit.length > 0) return pick(sameUnit)?.run.stageRunId ?? null;
    const containing = list.filter((r) => r.start <= t && t <= r.end);
    return (containing[containing.length - 1] ?? pick(list))?.run.stageRunId ?? null;
  };
  return { runs, runOf, phaseOf };
}
