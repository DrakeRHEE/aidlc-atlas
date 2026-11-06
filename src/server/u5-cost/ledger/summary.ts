// Scope x period sums (W23; BR37.1-BR37.3, BR38.3, BR39.1-BR39.3, BR40.1-BR40.3). A pure
// function over the frozen bundle, the C11 intent summaries of the same snapshot (hierarchy,
// harness and status as U3 gives them, organization assignment included) and one request's
// period. Every amount is integer cents; the routes turn them into text at the end.
import {
  COST_PAGE_SIZE,
  NO_INFO_REASONS,
  toStatusGroup,
  type CostLevel,
  type CostPeriod,
  type CostRowKind,
  type ExcludedByReason,
  type IntentCostStatus,
  type IntentSummary,
  type NoInfoReason,
  type Page,
} from '../../../shared/contracts/index.ts';
import { CentsSum } from './money.ts';
import type { Period } from './period.ts';
import type { CostBundle, IntentCostBase, StageCost } from './stage-costs.ts';

export interface CostScope {
  readonly level: CostLevel;
  /** Absent: the whole level (level org = the whole app). */
  readonly key?: string | undefined;
}

export interface ShareCents {
  readonly name: string;
  readonly cents: number | null;
  readonly percent: number | null;
  readonly partlyUnpriced: boolean;
}

export interface CostRowCents {
  readonly key: string;
  readonly label: string;
  readonly kind: CostRowKind;
  readonly cents: number | null;
  readonly excludedIntentCount: number;
  readonly inProgress?: boolean;
  readonly hasUnpriced: boolean;
}

export interface RankRowCents {
  readonly rank: number;
  readonly intentKey: string;
  readonly label: string;
  readonly context: string;
  readonly cents: number;
  readonly inProgress: boolean;
  readonly hasUnpriced: boolean;
}

/** C6 CostSummary in cents (BR43.1: what costSummary() gives U7 and U8). */
export interface CostSummaryCents {
  readonly level: CostLevel;
  readonly key: string | null;
  readonly period: CostPeriod;
  readonly totalCents: number;
  readonly isEstimate: true;
  readonly includedIntentCount: number;
  readonly excludedIntentCount: number;
  readonly excludedByReason: ExcludedByReason;
  readonly inProgressIntentCount: number;
  readonly hasUnpriced: boolean;
  readonly hasCostEver: boolean;
  readonly byModel: readonly ShareCents[];
  readonly byAgent: readonly ShareCents[];
  readonly modelRoundingDiffCents: number;
  readonly agentRoundingDiffCents: number;
  readonly rows: readonly CostRowCents[];
  readonly ranking: readonly RankRowCents[];
}

export interface ScopeCounts {
  /** NFR6.46: broken cost fields and shrinking totals of the intents in scope (any period). */
  readonly brokenCostFields: number;
  readonly nonMonotonicCostStages: number;
}

export interface SummaryResult extends ScopeCounts {
  readonly summary: CostSummaryCents;
  readonly page: Page;
}

export type IntentState = 'has-cost' | 'no-cost-in-period' | 'no-info';

/** One intent of the request (BR37.1). */
export interface IntentView {
  readonly summary: IntentSummary;
  readonly state: IntentState;
  readonly reason: NoInfoReason | null;
  /** null for no-info; 0 for no-cost-in-period. */
  readonly cents: number | null;
  readonly costs: readonly StageCost[];
  readonly inProgress: boolean;
  readonly hasUnpriced: boolean;
  /** BR37.3: a no-info intent that falls in the period. */
  readonly excluded: boolean;
}

const NO_BASE: IntentCostBase = Object.freeze({
  intentKey: '',
  stageCosts: Object.freeze([]),
  hasCompletedStage: false,
  brokenCostFields: 0,
  nonMonotonicCostStages: 0,
  totalCents: 0,
  hasUnpriced: false,
  auditTimes: Object.freeze([]),
});

/** BR37.2: why an intent without any stage cost has no information. */
export function noInfoReason(harness: string, base: IntentCostBase): NoInfoReason {
  if (harness === 'unknown') return 'unknown-harness';
  if (harness !== 'claude') return 'other-harness';
  return base.hasCompletedStage ? 'no-cost-record' : 'no-completed-stage';
}

/** BR37.3: an audit entry in the period, else the start date, else only without a period. */
function fallsInPeriod(base: IntentCostBase, summary: IntentSummary, period: Period): boolean {
  if (!period.hasRange) return true;
  if (base.auditTimes.length > 0) return base.auditTimes.some((t) => period.contains(t));
  return summary.startedAt !== null && period.contains(summary.startedAt);
}

export function viewIntent(
  summary: IntentSummary,
  base: IntentCostBase | undefined,
  period: Period,
): IntentView {
  const facts = base ?? NO_BASE;
  const inProgress = toStatusGroup(summary.status) === 'in-progress';
  if (facts.stageCosts.length === 0) {
    return {
      summary,
      state: 'no-info',
      reason: noInfoReason(summary.harness, facts),
      cents: null,
      costs: [],
      inProgress,
      hasUnpriced: false,
      excluded: fallsInPeriod(facts, summary, period),
    };
  }
  const costs = period.hasRange
    ? facts.stageCosts.filter((c) => period.contains(c.completedAt))
    : facts.stageCosts;
  const sum = new CentsSum();
  for (const c of costs) sum.add(c.costCents ?? 0);
  return {
    summary,
    state: costs.length > 0 ? 'has-cost' : 'no-cost-in-period',
    reason: null,
    cents: sum.total,
    costs,
    inProgress,
    hasUnpriced: costs.some((c) => c.priceKnown !== 'known'),
    excluded: false,
  };
}

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** BR39.3: percent of the priced total, one decimal; unpriced rows last. */
function shareRows(
  totals: Map<string, { sum: CentsSum; priced: boolean; unpriced: boolean }>,
): ShareCents[] {
  let denominator = 0;
  for (const t of totals.values()) if (t.priced) denominator += t.sum.total;
  const rows: ShareCents[] = [];
  for (const [name, t] of totals) {
    const cents = t.priced ? t.sum.total : null;
    const percent =
      cents === null ? null : denominator > 0 ? Math.round((cents * 1000) / denominator) / 10 : 0;
    rows.push({ name, cents, percent, partlyUnpriced: t.unpriced });
  }
  return rows.sort((a, b) =>
    a.cents === null || b.cents === null
      ? a.cents === b.cents
        ? compareText(a.name, b.name)
        : a.cents === null
          ? 1
          : -1
      : b.cents - a.cents || compareText(a.name, b.name),
  );
}

function addShares(
  into: Map<string, { sum: CentsSum; priced: boolean; unpriced: boolean }>,
  shares: StageCost['byModel'],
): void {
  for (const s of shares) {
    let t = into.get(s.name);
    if (!t) {
      t = { sum: new CentsSum(), priced: false, unpriced: false };
      into.set(s.name, t);
    }
    if (s.cents === null) t.unpriced = true;
    else {
      t.priced = true;
      t.sum.add(s.cents);
    }
  }
}

const pricedSum = (rows: readonly ShareCents[]): number =>
  rows.reduce((n, r) => n + (r.cents ?? 0), 0);

const CHILD: Readonly<Record<CostLevel, CostRowKind>> = {
  org: 'project',
  project: 'space',
  space: 'intent',
  intent: 'stage',
};

interface Group {
  key: string;
  label: string;
  views: IntentView[];
}

function groupOf(kind: CostRowKind, s: IntentSummary): { key: string; label: string } {
  switch (kind) {
    case 'org':
      return { key: s.orgKey, label: s.orgName };
    case 'project':
      return { key: s.projectKey, label: s.projectName };
    case 'space':
      return { key: s.spaceKey, label: s.spaceName };
    default:
      return { key: s.intentKey, label: s.label };
  }
}

/** BR40.1: rows of one level below the scope (or of the level itself without a key). */
function hierarchyRows(
  kind: CostRowKind,
  views: readonly IntentView[],
  bundle: CostBundle,
  scope: CostScope,
): CostRowCents[] {
  const groups = new Map<string, Group>();
  for (const v of views) {
    const g = groupOf(kind, v.summary);
    const found = groups.get(g.key);
    if (found) found.views.push(v);
    else groups.set(g.key, { ...g, views: [v] });
  }
  if (kind === 'space') {
    // Empty teams are rows too (cents 0).
    for (const s of bundle.spaces) {
      if (scope.key !== undefined && s.projectKey !== scope.key) continue;
      if (!groups.has(s.spaceKey))
        groups.set(s.spaceKey, { key: s.spaceKey, label: s.name, views: [] });
    }
  }
  const rows: CostRowCents[] = [];
  for (const g of groups.values()) {
    const allNoInfo = g.views.length > 0 && g.views.every((v) => v.state === 'no-info');
    const sum = new CentsSum();
    for (const v of g.views) sum.add(v.cents ?? 0);
    rows.push({
      key: g.key,
      label: g.label,
      kind,
      cents: allNoInfo ? null : sum.total,
      excludedIntentCount: g.views.filter((v) => v.excluded).length,
      ...(kind === 'intent' ? { inProgress: g.views[0]?.inProgress ?? false } : {}),
      hasUnpriced: g.views.some((v) => v.state === 'has-cost' && v.hasUnpriced),
    });
  }
  return rows.sort((a, b) =>
    a.cents === null || b.cents === null
      ? a.cents === b.cents
        ? compareText(a.label, b.label) || compareText(a.key, b.key)
        : a.cents === null
          ? 1
          : -1
      : b.cents - a.cents || compareText(a.label, b.label) || compareText(a.key, b.key),
  );
}

/** BR36.6: stage rows of one intent, clones summed, first completion first. */
function stageRows(view: IntentView | undefined): CostRowCents[] {
  if (!view || view.state !== 'has-cost') return [];
  const byStage = new Map<string, { first: string; sum: CentsSum; unpriced: boolean }>();
  for (const c of view.costs) {
    let s = byStage.get(c.stage);
    if (!s) {
      s = { first: c.completedAt, sum: new CentsSum(), unpriced: false };
      byStage.set(c.stage, s);
    }
    if (c.completedAt < s.first) s.first = c.completedAt;
    s.sum.add(c.costCents ?? 0);
    if (c.priceKnown !== 'known') s.unpriced = true;
  }
  return [...byStage.entries()]
    .sort(([a, x], [b, y]) => compareText(x.first, y.first) || compareText(a, b))
    .map(([stage, s]) => ({
      key: stage,
      label: stage,
      kind: 'stage' as const,
      cents: s.sum.total,
      excludedIntentCount: 0,
      hasUnpriced: s.unpriced,
    }));
}

/** The hierarchy keys inScope reads (U13: an intent of a cost view may carry only some). */
export type ScopedIntent = Pick<IntentSummary, 'intentKey'> &
  Partial<Pick<IntentSummary, 'orgKey' | 'projectKey' | 'spaceKey'>>;

/** BR40.1: the intent belongs to the scope (no key: the whole level). Exported for U13. */
export const inScope = (scope: CostScope, s: ScopedIntent): boolean => {
  if (scope.key === undefined) return true;
  switch (scope.level) {
    case 'org':
      return s.orgKey === scope.key;
    case 'project':
      return s.projectKey === scope.key;
    case 'space':
      return s.spaceKey === scope.key;
    case 'intent':
      return s.intentKey === scope.key;
  }
};

/**
 * BR40.1: an unknown key is a 404; a known project or team without intents is not. Exported
 * for U13 (/cost/daily uses the same check).
 */
export function scopeExists(
  scope: CostScope,
  bundle: Pick<CostBundle, 'projects' | 'spaces'>,
  inside: number,
): boolean {
  if (scope.key === undefined || inside > 0) return true;
  if (scope.level === 'project') return bundle.projects.has(scope.key);
  if (scope.level === 'space') return bundle.spaces.some((s) => s.spaceKey === scope.key);
  return false;
}

function emptyReasons(): Record<NoInfoReason, number> {
  return Object.fromEntries(NO_INFO_REASONS.map((r) => [r, 0])) as Record<NoInfoReason, number>;
}

/** BR40.2: has-cost intents by cents (descending), ties by intentKey; 20 per page. */
function ranking(
  views: readonly IntentView[],
  page: number,
): { rows: RankRowCents[]; total: number } {
  const ranked = views
    .filter((v) => v.state === 'has-cost')
    .sort((a, b) => b.cents! - a.cents! || compareText(a.summary.intentKey, b.summary.intentKey));
  const start = (page - 1) * COST_PAGE_SIZE;
  return {
    total: ranked.length,
    rows: ranked.slice(start, start + COST_PAGE_SIZE).map((v, i) => ({
      rank: start + i + 1,
      intentKey: v.summary.intentKey,
      label: v.summary.label,
      context: `${v.summary.projectName} · ${v.summary.spaceName}`,
      cents: v.cents!,
      inProgress: v.inProgress,
      hasUnpriced: v.hasUnpriced,
    })),
  };
}

/** NFR6.46 counts of a set of intents (period-independent). */
export function scopeCounts(bundle: CostBundle, intentKeys: Iterable<string>): ScopeCounts {
  let brokenCostFields = 0;
  let nonMonotonicCostStages = 0;
  for (const key of intentKeys) {
    const base = bundle.byIntent.get(key);
    brokenCostFields += base?.brokenCostFields ?? 0;
    nonMonotonicCostStages += base?.nonMonotonicCostStages ?? 0;
  }
  return { brokenCostFields, nonMonotonicCostStages };
}

/**
 * W23: the summary of a scope and a period, or null when the scope key is unknown.
 * `page` is the ranking page (1-based; past the last page gives an empty ranking).
 */
export function summarize(
  bundle: CostBundle,
  intents: readonly IntentSummary[],
  scope: CostScope,
  period: Period,
  page = 1,
): SummaryResult | null {
  const views = intents
    .filter((s) => inScope(scope, s))
    .map((s) => viewIntent(s, bundle.byIntent.get(s.intentKey), period));
  if (!scopeExists(scope, bundle, views.length)) return null;
  const total = new CentsSum();
  const models = new Map<string, { sum: CentsSum; priced: boolean; unpriced: boolean }>();
  const agents = new Map<string, { sum: CentsSum; priced: boolean; unpriced: boolean }>();
  const reasons = emptyReasons();
  let included = 0;
  let excluded = 0;
  let inProgress = 0;
  for (const v of views) {
    if (v.excluded) {
      excluded += 1;
      reasons[v.reason!] += 1;
    }
    if (v.state !== 'has-cost') continue;
    included += 1;
    if (v.inProgress) inProgress += 1;
    total.add(v.cents!);
    for (const c of v.costs) {
      addShares(models, c.byModel);
      addShares(agents, c.byAgent);
    }
  }
  const byModel = shareRows(models);
  const byAgent = shareRows(agents);
  const rowKind: CostRowKind | null =
    scope.key === undefined ? (scope.level === 'intent' ? null : scope.level) : CHILD[scope.level];
  const rows =
    rowKind === null
      ? []
      : rowKind === 'stage'
        ? stageRows(views[0])
        : hierarchyRows(rowKind, views, bundle, scope);
  const ranked = ranking(views, page);
  return {
    summary: {
      level: scope.level,
      key: scope.key ?? null,
      period: { from: period.from, to: period.to },
      totalCents: total.total,
      isEstimate: true,
      includedIntentCount: included,
      excludedIntentCount: excluded,
      excludedByReason: reasons,
      inProgressIntentCount: inProgress,
      hasUnpriced: views.some((v) => v.state === 'has-cost' && v.hasUnpriced),
      hasCostEver: views.some((v) => v.state !== 'no-info'),
      byModel,
      byAgent,
      modelRoundingDiffCents: total.total - pricedSum(byModel),
      agentRoundingDiffCents: total.total - pricedSum(byAgent),
      rows,
      ranking: ranked.rows,
    },
    page: { page, pageSize: COST_PAGE_SIZE, total: ranked.total },
    ...scopeCounts(
      bundle,
      views.map((v) => v.summary.intentKey),
    ),
  };
}

/** One /cost/intents item in cents (all periods, BR40.3). */
export interface IntentCostCents {
  readonly intentKey: string;
  readonly status: IntentCostStatus;
  readonly noInfoReason: NoInfoReason | null;
  readonly cents: number | null;
  readonly inProgress: boolean;
  readonly hasUnpriced: boolean;
}

/** BR40.3: the listed intents in the given order; unknown keys are left out. */
export function intentCosts(
  bundle: CostBundle,
  intents: readonly IntentSummary[],
  keys: readonly string[],
): { items: IntentCostCents[] } & ScopeCounts {
  const byKey = new Map(intents.map((s) => [s.intentKey, s]));
  const items: IntentCostCents[] = [];
  const seen: string[] = [];
  for (const key of keys) {
    const s = byKey.get(key);
    if (!s) continue;
    seen.push(key);
    const base = bundle.byIntent.get(key) ?? NO_BASE;
    const hasCost = base.stageCosts.length > 0;
    items.push({
      intentKey: key,
      status: hasCost ? 'has-cost' : 'no-info',
      noInfoReason: hasCost ? null : noInfoReason(s.harness, base),
      cents: hasCost ? base.totalCents : null,
      inProgress: toStatusGroup(s.status) === 'in-progress',
      hasUnpriced: base.hasUnpriced,
    });
  }
  return { items, ...scopeCounts(bundle, seen) };
}
