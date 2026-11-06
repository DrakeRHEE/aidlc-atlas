// Inputs of the U8 calculations (logical-components.md "요약 계산", "분석 계산"): plain values
// that src/server/u8-reports-analytics/index.ts gathers from one consistent snapshot (U3
// organizations, U4 stage runs and decision points, U5 cents, U6 judgement). The calc/ folder
// never reads the clock (`now` is passed) and never awaits.
// U13 (performance-design.md section 2, reliability-design.md section 4): intentsOf and
// auditTimesOf moved here from index.ts with their bodies unchanged, so ReportsAnalytics and
// ValueMetrics build the same CalcIntent list; the audit-time cache is an AuditTimeSlot that
// createU8() makes once and gives to both (keyed by the Snapshot object, not module state).
import {
  UNASSIGNED_ORG_KEY,
  type DecisionEvent,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import type { Snapshot } from '../../snapshot/index.ts';

/** One intent of the snapshot with what the calculations read. */
export interface CalcIntent {
  readonly intentKey: string;
  readonly projectKey: string;
  /** U3 orgKey of the intent's project ('unassigned' when none). */
  readonly orgKey: string;
  /** intents.json status value as written (grouped with toStatusGroup). */
  readonly status: string;
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
  /** UTC ms of every audit entry, ascending. */
  readonly auditTimes: Float64Array;
}

/** One organization row (U3 key and display name). */
export interface CalcOrg {
  readonly orgKey: string;
  readonly orgName: string;
}

/** Code-unit order (NFR6.64). */
export const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** BR62.6: display name in code-unit order, the unassigned group last, then the key. */
export function compareOrgs(a: CalcOrg, b: CalcOrg): number {
  const ua = a.orgKey === UNASSIGNED_ORG_KEY;
  const ub = b.orgKey === UNASSIGNED_ORG_KEY;
  if (ua !== ub) return ua ? 1 : -1;
  return byCodeUnit(a.orgName, b.orgName) || byCodeUnit(a.orgKey, b.orgKey);
}

/** UTC ms of an ISO instant (NaN when it cannot be read). */
export const msOf = (iso: string): number => Date.parse(iso);

/** [startMs, endMs) holds t. */
export const inPeriod = (t: number, startMs: number, endMs: number): boolean =>
  t >= startMs && t < endMs;

/** Some time of an ascending list lies in [startMs, endMs) (binary search). */
export function anyInPeriod(sorted: Float64Array, startMs: number, endMs: number): boolean {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid]! < startMs) low = mid + 1;
    else high = mid;
  }
  return low < sorted.length && sorted[low]! < endMs;
}

/** U5 percent rule: one decimal (Math.round on tenths); null when the denominator is 0. */
export const percentOf = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part * 1000) / whole) / 10 : null;

/** '12.34' from integer cents (U5 money text). */
export function usdOf(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** The runs and points of one intent (U4 Timeline; index.ts TimelineRead has this shape). */
export interface TimelineParts {
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
}

/**
 * The part of a U4 view slot intentsOf reads (index.ts DecisionsDoor's view follows it, so
 * calc/ needs no type from index.ts).
 */
export interface TimelineSource {
  readonly snapshotId: string;
  timeline(intentKey: string): TimelineParts | null;
}

/** Ascending audit times per intentKey of one snapshot (kept while the snapshot is current). */
export function auditTimesOf(snapshot: Snapshot): Map<string, Float64Array> {
  const out = new Map<string, Float64Array>();
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      for (const record of space.intents) {
        const times = (record.auditEntries ?? [])
          .map((e) => Date.parse(e.timestamp))
          .filter((t) => Number.isFinite(t));
        out.set(
          `${ws.projectKey}/${space.name}/${record.dirName}`,
          Float64Array.from(times).sort(),
        );
      }
    }
  }
  return out;
}

/**
 * The audit times of a snapshot, computed once per Snapshot object (a WeakMap: a replaced
 * snapshot's entry goes with it, and two snapshots with the same snapshotId but other content
 * never share an entry). createU8() makes one and injects it into ReportsAnalytics and
 * ValueMetrics.
 */
export class AuditTimeSlot {
  readonly #byId = new WeakMap<Snapshot, Map<string, Float64Array>>();
  /** How many snapshots were computed (tests). */
  builds = 0;

  get(snapshot: Snapshot): Map<string, Float64Array> {
    let times = this.#byId.get(snapshot);
    if (!times) {
      times = auditTimesOf(snapshot);
      this.#byId.set(snapshot, times);
      this.builds += 1;
    }
    return times;
  }
}

/** The part of a U3 C11 project listing organizationsOf reads. */
export interface ListedProject {
  readonly projectKey: string;
  readonly orgKey: string;
  readonly orgName: string;
}

/** U3 organizations (one row per orgKey, its display name) and projectKey -> orgKey. */
export function organizationsOf(projects: readonly ListedProject[]): {
  orgs: CalcOrg[];
  orgOfProject: Map<string, string>;
} {
  const orgs = new Map<string, CalcOrg>();
  const orgOfProject = new Map<string, string>();
  for (const p of projects) {
    orgOfProject.set(p.projectKey, p.orgKey);
    if (!orgs.has(p.orgKey)) orgs.set(p.orgKey, { orgKey: p.orgKey, orgName: p.orgName });
  }
  return { orgs: [...orgs.values()], orgOfProject };
}

const EMPTY_TIMELINE: TimelineParts = { runs: [], events: [] };
const EMPTY_TIMES = new Float64Array(0);

/** The intents of the snapshot with their U4 timelines and U3 organization. */
export function intentsOf(
  snapshot: Snapshot,
  slot: TimelineSource | null,
  orgOfProject: ReadonlyMap<string, string>,
  times: ReadonlyMap<string, Float64Array>,
): CalcIntent[] {
  return snapshot.intents.map((i) => {
    const timeline = slot?.timeline(i.intentKey) ?? EMPTY_TIMELINE;
    return {
      intentKey: i.intentKey,
      projectKey: i.projectKey,
      orgKey: orgOfProject.get(i.projectKey) ?? UNASSIGNED_ORG_KEY,
      status: i.status,
      runs: timeline.runs,
      events: timeline.events,
      auditTimes: times.get(i.intentKey) ?? EMPTY_TIMES,
    };
  });
}
