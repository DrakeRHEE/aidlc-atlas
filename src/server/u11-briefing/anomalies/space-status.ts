// U43 team status (C49; rules.md BR431-BR434, BR435.3; performance-design.md PD-1;
// logical-components.md LC-1). Pure: no clock, no file system, no network (ESLint detect block).
// The service passes the spaces of the snapshot, the per-space status counts it took from the
// same directory list the anomaly judgement used, the U32 scope index (its space buckets keep the
// sorted list order), the in-progress intent keys and the stale projects. One line per space:
//   - counts.inProgress / completed: the status groups in-progress / complete (BR432.1);
//   - counts.blocked: in-progress intents with a decision-pending or stage-dwell anomaly of
//     medium or high severity on the intent or one of its stages, each intent once (BR431.1);
//   - top: the first anomaly of the space bucket - the U32 order, so a tie always gives the same
//     one (BR433.1); null when the bucket is empty;
//   - stale: a project the space belongs to is stale (BR435.3).
// Every space is in the answer, with or without intents or anomalies, ordered by the top's
// severity, then the blocked count (more first), then the label and the space key in code unit
// order (BR434.1). There is no count limit.
import type { Anomaly, SpaceStatus } from '../../../shared/contracts/index.ts';
import type { ScopeIndex } from './scope.ts';

/** One space of the snapshot. */
export interface SpaceRef {
  readonly spaceKey: string;
  /** The space display name of the snapshot. */
  readonly label: string;
  readonly projectKey: string;
}

/** The status group counts of one space (BR432.1). */
export interface SpaceCount {
  readonly inProgress: number;
  readonly completed: number;
}

export interface SpaceStatusInput {
  readonly spaces: readonly SpaceRef[];
  readonly spaceCounts: ReadonlyMap<string, SpaceCount>;
  readonly index: ScopeIndex;
  readonly inProgressKeys: ReadonlySet<string>;
  readonly staleProjects: ReadonlySet<string>;
}

/** BR431.1: the kinds and severities that block an in-progress intent. */
const BLOCKING_KINDS: ReadonlySet<string> = new Set(['decision-pending', 'stage-dwell']);
const BLOCKING_SEVERITIES: ReadonlySet<string> = new Set(['high', 'medium']);
/** BR434.1 (1): high, medium, low, then no anomaly. */
const SEVERITY_RANK: Readonly<Record<string, number>> = { high: 0, medium: 1, low: 2 };
const NO_TOP_RANK = 3;
const NONE: readonly Anomaly[] = Object.freeze([]);
const ZERO: SpaceCount = { inProgress: 0, completed: 0 };

/** The intent an intent or stage target belongs to; null for a space target. */
function intentOf(anomaly: Anomaly): string | null {
  const { target } = anomaly;
  if (target.kind === 'intent') return target.key;
  if (target.kind === 'stage') return target.intentKey ?? null;
  return null;
}

/** BR431.1: the blocked in-progress intents of one bucket, each counted once. */
export function blockedCount(
  bucket: readonly Anomaly[],
  inProgressKeys: ReadonlySet<string>,
): number {
  const blocked = new Set<string>();
  for (const a of bucket) {
    if (!BLOCKING_KINDS.has(a.kind) || !BLOCKING_SEVERITIES.has(a.severity)) continue;
    const intentKey = intentOf(a);
    if (intentKey !== null && inProgressKeys.has(intentKey)) blocked.add(intentKey);
  }
  return blocked.size;
}

const codeUnitCompare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const rankOf = (s: SpaceStatus): number =>
  s.top === null ? NO_TOP_RANK : (SEVERITY_RANK[s.top.severity] ?? NO_TOP_RANK);

/** BR434.1: the four keys of the card order. */
export function compareSpaceStatuses(a: SpaceStatus, b: SpaceStatus): number {
  return (
    rankOf(a) - rankOf(b) ||
    b.counts.blocked - a.counts.blocked ||
    codeUnitCompare(a.label, b.label) ||
    codeUnitCompare(a.spaceKey, b.spaceKey)
  );
}

/** C49 items: one line per space, in the BR434.1 order. */
export function spaceStatusesOf(input: SpaceStatusInput): SpaceStatus[] {
  const out = input.spaces.map((space): SpaceStatus => {
    const bucket = input.index.bySpace.get(space.spaceKey) ?? NONE;
    const counts = input.spaceCounts.get(space.spaceKey) ?? ZERO;
    return {
      spaceKey: space.spaceKey,
      label: space.label,
      counts: {
        inProgress: counts.inProgress,
        completed: counts.completed,
        blocked: blockedCount(bucket, input.inProgressKeys),
      },
      top: bucket[0] ?? null,
      stale: input.staleProjects.has(space.projectKey),
    };
  });
  return out.sort(compareSpaceStatuses);
}
