// W17: the stage runs, decision events and outputs of one intent. Synchronous and pure apart
// from the optional log line (timeline-slow / timeline-built: counts and time only, NFR6.38,
// NFR2.27). The caller passes the C11 resolver taken from one U3 state, so the result can be
// cached under that state's key (NFR6.35).
import type {
  IntentOutputs,
  OutputDocument,
  OutputGroup,
  StageChecklistItem,
  StageRun,
} from '../../../shared/contracts/index.ts';
import type { IntentRecord } from '../../record-reader/index.ts';
import { buildEvents } from './events.ts';
import { byFile, placeEntries, unitStagesOf } from './placement.ts';
import { attributePluginStages } from './plugin-attribution.ts';
import { buildRuns } from './runs.ts';
import type { ResolveClone, Timeline, TimelineIntent, TimelineLogger } from './types.ts';

export const SLOW_TIMELINE_MS = 500;

export interface BuildOptions {
  readonly logger?: TimelineLogger;
}

/** BR31.1: documents per stage (and unit), the three numbers and the openable paths. */
export function buildOutputs(
  record: IntentRecord,
  runs: readonly StageRun[],
  checklist: readonly StageChecklistItem[],
): IntentOutputs {
  const stageOutputs = record.stageOutputs ?? [];
  const reviewCopies = record.reviewCopies ?? [];
  const order = new Map(checklist.map((c, i) => [c.stage, i]));
  const groups = new Map<
    string,
    { stage: string; unit: string | null; documents: OutputDocument[]; reviews: OutputDocument[] }
  >();
  const groupOf = (stage: string, unit: string | null) => {
    const key = `${stage}\n${unit ?? ''}`;
    let group = groups.get(key);
    if (!group) {
      group = { stage, unit, documents: [], reviews: [] };
      groups.set(key, group);
    }
    return group;
  };
  for (const f of stageOutputs)
    groupOf(f.stage, f.unit).documents.push({ path: f.path, name: f.name });
  for (const r of reviewCopies) {
    groupOf(r.stage, r.unit).reviews.push({
      path: r.path,
      name: r.path.split('/').pop() ?? r.path,
    });
  }
  const phaseOf = new Map(checklist.map((c) => [c.stage, c.phase]));
  const awaiting = (stage: string, unit: string | null): boolean =>
    runs.some(
      (r) =>
        r.stage === stage &&
        (unit === null || r.unit === unit) &&
        r.outcome === 'awaiting-approval',
    );
  const list: OutputGroup[] = [...groups.values()]
    .sort(
      (a, b) =>
        (order.get(a.stage) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(b.stage) ?? Number.MAX_SAFE_INTEGER) ||
        (a.unit ?? '').localeCompare(b.unit ?? '') ||
        a.stage.localeCompare(b.stage),
    )
    .map((g) => ({
      ...g,
      phase: phaseOf.get(g.stage) ?? (g.unit !== null ? 'construction' : null),
      awaitingApproval: awaiting(g.stage, g.unit),
    }));
  const units = new Set(stageOutputs.flatMap((f) => (f.unit !== null ? [f.unit] : [])));
  const changes = record.codeChanges ?? [];
  return {
    groups: list,
    units: units.size > 0 ? units.size : null,
    codeChanges: changes.length > 0 ? changes.reduce((n, c) => n + c.writes, 0) : null,
    documents: stageOutputs.length,
    paths: [...stageOutputs.map((f) => f.path), ...reviewCopies.map((r) => r.path)],
  };
}

export function buildTimeline(
  intent: TimelineIntent,
  resolve: ResolveClone,
  options: BuildOptions = {},
): Timeline {
  const started = performance.now();
  const { record } = intent;
  const entries = record.auditEntries ?? [];
  const checklist = record.stageChecklist ?? [];
  const files = byFile(entries);
  const unitStages = unitStagesOf(entries);
  const placement = placeEntries(files, unitStages);
  const runsResult = buildRuns({
    intentKey: intent.intentKey,
    entries,
    placement,
    unitStages,
    checklist,
    stageOutputs: record.stageOutputs ?? [],
    codeChanges: record.codeChanges ?? [],
  });
  const built = buildEvents({
    intentKey: intent.intentKey,
    projectKey: intent.projectKey,
    entries,
    files,
    placement,
    resolve,
    runOf: runsResult.runOf,
    stageOutputs: record.stageOutputs ?? [],
  });
  const outputs = buildOutputs(record, runsResult.runs, checklist);
  // U17 (BR129.1, BR129.2): one attribution pass per intent, inside the build, so the result
  // lands in the existing timeline cache (no new cache slot and no new request, NFR1.172).
  const attribution = attributePluginStages(intent.pluginNodes ?? [], runsResult.runs, checklist);
  const runs =
    attribution.runs.size === 0
      ? runsResult.runs
      : runsResult.runs.map((run) => {
          const found = attribution.runs.get(run.stageRunId);
          return found ? { ...run, pluginAttribution: found } : run;
        });
  const timeline: Timeline = {
    intentKey: intent.intentKey,
    projectKey: intent.projectKey,
    runs,
    events: built.events,
    outputs,
    checklist,
    hasAudit: entries.length > 0,
    meta: { unplacedEvents: built.unplacedEvents, brokenDispositions: built.brokenDispositions },
    pluginStages: attribution.pluginStages,
    rootPath: intent.rootPath ?? null,
    openable: new Set(outputs.paths),
  };
  const ms = Math.round(performance.now() - started);
  const line = {
    entries: entries.length,
    events: built.events.length,
    failedEntries: built.failedEntries,
    ms,
  };
  if (ms > SLOW_TIMELINE_MS)
    options.logger?.warn({ event: 'timeline-slow', ...line }, 'timeline-slow');
  else options.logger?.debug({ event: 'timeline-built', ...line }, 'timeline-built');
  return timeline;
}
