// Period summary (BR62.1-BR62.7, Q4 A). One pass over the intents: completion and in-flight
// state, the C12 period total of the runs (approved + unfinished, clipped to the period), the
// human decisions in the period, and the activity check; the U5 cents (one org-level summary
// for the same dates) are attached per organization. Organization rows add up to the totals
// because every intent belongs to exactly one listed organization.
import {
  toStatusGroup,
  UNASSIGNED_ORG_KEY,
  type OrgSummaryRow,
  type SummaryMetrics,
} from '../../../shared/contracts/index.ts';
import { periodIntentTotal } from '../../../shared/time-rules/index.ts';
import { isHumanDecision } from '../../u4-decisions-time/index.ts';
import {
  anyInPeriod,
  compareOrgs,
  inPeriod,
  msOf,
  usdOf,
  type CalcIntent,
  type CalcOrg,
} from './inputs.ts';

/** The part of U5's org-level CostSummaryCents the summary uses (BR62.4). */
export interface CostCents {
  readonly totalCents: number;
  readonly excludedIntentCount: number;
  readonly hasCostEver: boolean;
  readonly rows: readonly {
    readonly key: string;
    readonly cents: number | null;
    readonly excludedIntentCount: number;
  }[];
}

export interface SummaryInput {
  readonly intents: readonly CalcIntent[];
  readonly orgs: readonly CalcOrg[];
  readonly cost: CostCents;
  readonly startMs: number;
  readonly endMs: number;
  readonly now: number;
}

export interface SummaryResult {
  readonly hasActivity: boolean;
  readonly totals: SummaryMetrics;
  readonly byOrg: readonly OrgSummaryRow[];
  readonly completedWithoutTime: number;
}

interface Tally {
  completed: number;
  inFlight: number;
  elapsed: number;
  wait: number;
  decisions: number;
}

const emptyTally = (): Tally => ({ completed: 0, inFlight: 0, elapsed: 0, wait: 0, decisions: 0 });

/** BR62.1: the latest completedAt of the intent's runs; null when no run finished. */
export function endOf(intent: CalcIntent): number | null {
  let end: number | null = null;
  for (const run of intent.runs) {
    if (run.completedAt === null) continue;
    const t = msOf(run.completedAt);
    if (Number.isFinite(t) && (end === null || t > end)) end = t;
  }
  return end;
}

/** What one intent adds in the period (BR62.1-BR62.3, BR62.5). */
function tallyOf(intent: CalcIntent, input: SummaryInput): Tally & { withoutTime: boolean } {
  const { startMs, endMs, now } = input;
  const group = toStatusGroup(intent.status);
  const end = group === 'complete' ? endOf(intent) : null;
  const first = intent.auditTimes.length > 0 ? intent.auditTimes[0]! : null;
  const startedBefore = first !== null && first < endMs;
  const inFlight =
    startedBefore &&
    (group === 'in-progress' || (group === 'complete' && end !== null && end >= endMs));
  const total = periodIntentTotal(intent.runs, now, startMs, endMs);
  let decisions = 0;
  for (const e of intent.events) {
    if (isHumanDecision(e) && inPeriod(msOf(e.occurredAt), startMs, endMs)) decisions += 1;
  }
  return {
    completed: end !== null && inPeriod(end, startMs, endMs) ? 1 : 0,
    inFlight: inFlight ? 1 : 0,
    elapsed: total.elapsedHours,
    wait: total.waitHours,
    decisions,
    // BR62.1: complete without any finished run; counted once it existed by the period end.
    withoutTime: group === 'complete' && end === null && (first === null || startedBefore),
  };
}

function add(into: Tally, from: Tally): void {
  into.completed += from.completed;
  into.inFlight += from.inFlight;
  into.elapsed += from.elapsed;
  into.wait += from.wait;
  into.decisions += from.decisions;
}

function metricsOf(
  tally: Tally,
  costUsd: string | null,
  costExcludedIntents: number,
): SummaryMetrics {
  return {
    completedIntents: tally.completed,
    inFlightIntents: tally.inFlight,
    elapsedHours: tally.elapsed,
    waitHours: tally.wait,
    costUsd,
    costExcludedIntents,
    decisionCount: tally.decisions,
  };
}

/** The organizations of the rows: the listed ones plus any key an intent uses (unassigned). */
function orgList(input: SummaryInput): CalcOrg[] {
  const byKey = new Map(input.orgs.map((o) => [o.orgKey, o]));
  for (const intent of input.intents) {
    if (!byKey.has(intent.orgKey)) {
      byKey.set(intent.orgKey, {
        orgKey: intent.orgKey,
        orgName: intent.orgKey === UNASSIGNED_ORG_KEY ? '미분류' : intent.orgKey,
      });
    }
  }
  return [...byKey.values()].sort(compareOrgs);
}

/** BR62.1-BR62.7 over one consistent input. */
export function summarizePeriod(input: SummaryInput): SummaryResult {
  const totals = emptyTally();
  const perOrg = new Map<string, Tally>();
  let withoutTime = 0;
  let hasActivity = false;
  for (const intent of input.intents) {
    const tally = tallyOf(intent, input);
    add(totals, tally);
    let org = perOrg.get(intent.orgKey);
    if (!org) {
      org = emptyTally();
      perOrg.set(intent.orgKey, org);
    }
    add(org, tally);
    if (tally.withoutTime) withoutTime += 1;
    hasActivity ||= anyInPeriod(intent.auditTimes, input.startMs, input.endMs);
  }
  const { cost } = input;
  const costRows = new Map(cost.rows.map((r) => [r.key, r]));
  const byOrg = orgList(input).map((org): OrgSummaryRow => {
    const row = costRows.get(org.orgKey);
    // BR62.4: a row whose intents all have no cost information is null; no row = nothing.
    const usd = row
      ? row.cents === null
        ? null
        : usdOf(row.cents)
      : cost.hasCostEver
        ? '0.00'
        : null;
    return {
      orgKey: org.orgKey,
      orgName: org.orgName,
      metrics: metricsOf(
        perOrg.get(org.orgKey) ?? emptyTally(),
        usd,
        row?.excludedIntentCount ?? 0,
      ),
    };
  });
  return {
    hasActivity,
    totals: metricsOf(
      totals,
      cost.hasCostEver ? usdOf(cost.totalCents) : null,
      cost.excludedIntentCount,
    ),
    byOrg,
    completedWithoutTime: withoutTime,
  };
}
