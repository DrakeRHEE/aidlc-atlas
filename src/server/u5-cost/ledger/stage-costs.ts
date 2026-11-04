// The stage-cost bundle (W22; BR36.1-BR36.6, BR37.2 inputs, NFR6.41, NFR6.42). Built once per
// snapshot and frozen; it holds nothing that depends on the period, the hierarchy or the
// organization assignment (BR40.4), so its only cache key is the snapshotId.
//
// Per intent: STAGE_COMPLETED entries with a Cost USD field are candidates; for each
// (clone, stage) the latest one (time, then position in its file) is the stage cost, whatever
// its Unit field says - the record writer keeps one cumulative bucket per stage name and
// rewrites it at every completion (.claude/tools/aidlc-usage.ts). A last value below an
// earlier one is still used and counted (nonMonotonicCostStages). Completions without Cost
// USD only count as finished stages (initialization stages excluded, BR37.2).
import { UNSPLIT_SHARE_NAME, type AuditEntry } from '../../../shared/contracts/index.ts';
import type { Snapshot } from '../../snapshot/index.ts';
import {
  BY_AGENT_FIELD,
  BY_MODEL_FIELD,
  COST_FIELD,
  readCost,
  readShares,
  readTokens,
  type Share,
  type Tokens,
} from './fields.ts';
import { CentsSum } from './money.ts';

/** Bootstrap stages that never count as finished work (BR37.2). */
export const INITIALIZATION_STAGES: ReadonlySet<string> = new Set([
  'workspace-scaffold',
  'workspace-detection',
  'state-init',
]);

export type PriceKnown = 'known' | 'partial' | 'unknown';

/** One clone's cost of one stage (entities.md StageCost). */
export interface StageCost {
  readonly cloneId: string;
  readonly stage: string;
  /** UTC ISO 8601 of the completion used (BR38.1). */
  readonly completedAt: string;
  /** null when Cost USD is 'null' (price unknown). */
  readonly costCents: number | null;
  readonly priceKnown: PriceKnown;
  readonly byModel: readonly Share[];
  readonly byAgent: readonly Share[];
  readonly tokens: Tokens | null;
  readonly recordId: string;
}

/** The period-independent cost facts of one intent. */
export interface IntentCostBase {
  readonly intentKey: string;
  /** Oldest completion first (ties by recordId). */
  readonly stageCosts: readonly StageCost[];
  /** A STAGE_COMPLETED outside the initialization stages exists (BR37.2). */
  readonly hasCompletedStage: boolean;
  readonly brokenCostFields: number;
  readonly nonMonotonicCostStages: number;
  /** All-period sum of the stage costs ('null' counts 0). */
  readonly totalCents: number;
  /** Some stage cost is partly or wholly unpriced. */
  readonly hasUnpriced: boolean;
  /**
   * Times of every audit entry, kept only for intents without a stage cost: they decide
   * whether a no-info intent falls in a chosen period (BR37.3).
   */
  readonly auditTimes: readonly string[];
}

export interface BundleSpace {
  readonly spaceKey: string;
  readonly projectKey: string;
  readonly name: string;
}

export interface CostBundle {
  readonly snapshotId: string;
  readonly byIntent: ReadonlyMap<string, IntentCostBase>;
  /** Every team of the snapshot (empty ones included, BR40.1). */
  readonly spaces: readonly BundleSpace[];
  readonly projects: ReadonlySet<string>;
  readonly stageCostCount: number;
  readonly brokenCostFields: number;
  readonly nonMonotonicCostStages: number;
  /** Intents whose build threw unexpectedly (counted as one broken field each). */
  readonly failedIntents: number;
}

export interface BuildOptions {
  /** Upper bound of an intent's sum (tests inject a small one; default safe integers). */
  readonly sumLimit?: number;
}

/** Entry number inside its audit file (the recordId ends with '#<n>'). */
const positionOf = (e: AuditEntry): number =>
  Number(e.recordId.slice(e.recordId.lastIndexOf('#') + 1));

const byTimeThenPosition = (a: AuditEntry, b: AuditEntry): number =>
  a.timestamp !== b.timestamp
    ? a.timestamp < b.timestamp
      ? -1
      : 1
    : positionOf(a) - positionOf(b);

interface Draft {
  readonly cost: StageCost | null;
  readonly broken: number;
  readonly nonMonotonic: boolean;
}

/** BR36.3-BR36.5 on the latest candidate of one (clone, stage). */
function stageCostOf(candidates: AuditEntry[]): Draft {
  candidates.sort(byTimeThenPosition);
  const last = candidates[candidates.length - 1]!;
  const cost = readCost(last.fields);
  if (cost.value.state !== 'value' && cost.value.state !== 'null') {
    return { cost: null, broken: cost.broken, nonMonotonic: false };
  }
  const cents = cost.value.state === 'value' ? cost.value.cents : null;
  let earlierMax = -1;
  for (const e of candidates.slice(0, -1)) {
    const v = readCost(e.fields).value;
    if (v.state === 'value' && v.cents > earlierMax) earlierMax = v.cents;
  }
  const models = readShares(last.fields, BY_MODEL_FIELD, true);
  const agents = readShares(last.fields, BY_AGENT_FIELD, false);
  const unsplit = (shares: Share[]): Share[] =>
    shares.length === 0 && cents !== null ? [{ name: UNSPLIT_SHARE_NAME, cents }] : shares;
  const byModel = unsplit(models.value);
  const priceKnown: PriceKnown =
    cents === null ? 'unknown' : byModel.some((s) => s.cents === null) ? 'partial' : 'known';
  return {
    cost: Object.freeze({
      cloneId: last.cloneId,
      stage: last.stage!,
      completedAt: last.timestamp,
      costCents: cents,
      priceKnown,
      byModel: Object.freeze(byModel),
      byAgent: Object.freeze(unsplit(agents.value)),
      tokens: readTokens(last.fields).value,
      recordId: last.recordId,
    }),
    broken: models.broken + agents.broken,
    nonMonotonic: cents !== null && cents < earlierMax,
  };
}

const EMPTY: readonly never[] = Object.freeze([]);

/** The cost facts of one intent from its audit entries (BR36.1-BR36.6). */
export function buildIntentCost(
  intentKey: string,
  entries: readonly AuditEntry[],
  options: BuildOptions = {},
): IntentCostBase {
  const groups = new Map<string, AuditEntry[]>();
  let hasCompletedStage = false;
  for (const e of entries) {
    if (e.event !== 'STAGE_COMPLETED' || e.stage === null) continue;
    if (!INITIALIZATION_STAGES.has(e.stage)) hasCompletedStage = true;
    if (!Object.hasOwn(e.fields, COST_FIELD)) continue;
    const key = `${e.cloneId}\u0000${e.stage}`;
    const list = groups.get(key);
    if (list) list.push(e);
    else groups.set(key, [e]);
  }
  let broken = 0;
  let nonMonotonic = 0;
  const drafts: StageCost[] = [];
  for (const candidates of groups.values()) {
    const draft = stageCostOf(candidates);
    broken += draft.broken;
    if (draft.nonMonotonic) nonMonotonic += 1;
    if (draft.cost) drafts.push(draft.cost);
  }
  drafts.sort((a, b) =>
    a.completedAt !== b.completedAt
      ? a.completedAt < b.completedAt
        ? -1
        : 1
      : a.recordId < b.recordId
        ? -1
        : 1,
  );
  // NFR6.47: a stage that would push the sum out of the safe range is dropped as broken.
  const sum = new CentsSum(options.sumLimit);
  const stageCosts = drafts.filter((c) => sum.add(c.costCents ?? 0));
  broken += sum.dropped;
  return Object.freeze({
    intentKey,
    stageCosts: Object.freeze(stageCosts),
    hasCompletedStage,
    brokenCostFields: broken,
    nonMonotonicCostStages: nonMonotonic,
    totalCents: sum.total,
    hasUnpriced: stageCosts.some((c) => c.priceKnown !== 'known'),
    auditTimes: stageCosts.length === 0 ? Object.freeze(entries.map((e) => e.timestamp)) : EMPTY,
  });
}

/**
 * An intent whose build failed: no cost, one broken field (NFR6.41). Its entries are not
 * trusted, so it falls in a chosen period only through its start date (BR37.3).
 */
function failedIntent(intentKey: string): IntentCostBase {
  return Object.freeze({
    intentKey,
    stageCosts: EMPTY,
    hasCompletedStage: false,
    brokenCostFields: 1,
    nonMonotonicCostStages: 0,
    totalCents: 0,
    hasUnpriced: false,
    auditTimes: EMPTY,
  });
}

/** W22: the frozen bundle of one snapshot. Pure: reads only the snapshot object. */
export function buildCostBundle(snapshot: Snapshot, options: BuildOptions = {}): CostBundle {
  const byIntent = new Map<string, IntentCostBase>();
  const spaces: BundleSpace[] = [];
  const projects = new Set<string>();
  let stageCostCount = 0;
  let brokenCostFields = 0;
  let nonMonotonicCostStages = 0;
  let failedIntents = 0;
  for (const ws of snapshot.workspaces) {
    projects.add(ws.projectKey);
    for (const space of ws.spaces) {
      const spaceKey = `${ws.projectKey}/${space.name}`;
      spaces.push(Object.freeze({ spaceKey, projectKey: ws.projectKey, name: space.name }));
      for (const record of space.intents) {
        const intentKey = `${spaceKey}/${record.dirName}`;
        let built: IntentCostBase;
        try {
          built = buildIntentCost(intentKey, record.auditEntries ?? [], options);
        } catch {
          // Unexpected shapes stay inside this intent (U4 failedEntries approach).
          built = failedIntent(intentKey);
          failedIntents += 1;
        }
        byIntent.set(intentKey, built);
        stageCostCount += built.stageCosts.length;
        brokenCostFields += built.brokenCostFields;
        nonMonotonicCostStages += built.nonMonotonicCostStages;
      }
    }
  }
  return Object.freeze({
    snapshotId: snapshot.snapshotId,
    byIntent,
    spaces: Object.freeze(spaces),
    projects,
    stageCostCount,
    brokenCostFields,
    nonMonotonicCostStages,
    failedIntents,
  });
}
