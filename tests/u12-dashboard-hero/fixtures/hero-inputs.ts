// U12 fixed inputs for the pure hero calculations (made-up values, C5 shapes).
import type {
  DecisionEvent,
  HeroMetric,
  HeroMetricKind,
  HeroMetricsData,
  StageRun,
} from '../../../src/shared/contracts/index.ts';
import {
  computeWeeks,
  groupByRun,
  toHeroMetrics,
  type CostCells,
} from '../../../src/server/u8-reports-analytics/value-metrics/metrics.ts';
import { heroWeeks } from '../../../src/server/u8-reports-analytics/value-metrics/weeks.ts';
import { event, NOW, TZ } from './hero-doors.ts';

export const NO_COST: CostCells = { hasCostEver: false, cents: [0, 0, 0, 0, 0, 0, 0, 0] };

/** The C19 data of the given runs and events at `now` (pure path, no doors). */
export function heroOf(
  runs: readonly StageRun[],
  events: readonly DecisionEvent[],
  options: { now?: number; timeZone?: string; cost?: CostCells } = {},
): HeroMetricsData {
  const now = options.now ?? NOW;
  const { weeks } = heroWeeks(now, options.timeZone ?? TZ);
  const counts = computeWeeks({ runs, runEvents: groupByRun(events), events }, weeks, now);
  return toHeroMetrics(counts, options.cost ?? NO_COST, weeks);
}

export const metricOf = (data: HeroMetricsData, kind: HeroMetricKind): HeroMetric =>
  data.metrics.find((m) => m.kind === kind)!;

/** A person's gate approval (letter A) linked to a person. */
export const gate = (eventId: string, occurredAt: string, extra: Partial<DecisionEvent> = {}) =>
  event({ eventId, occurredAt, kind: 'approved', subkind: 'gate', letter: 'A', ...extra });

/** An automatic approval (subkind autonomous). */
export const autonomous = (eventId: string, occurredAt: string) =>
  event({
    eventId,
    occurredAt,
    kind: 'approved',
    subkind: 'autonomous',
    letter: 'A',
    actorKind: 'agent',
    personKey: 'agent',
    personId: null,
    personBasis: null,
    displayName: 'agent',
  });

/** Fields of a decision whose person could not be resolved (no personId). */
export const UNRESOLVED: Partial<DecisionEvent> = {
  personKey: 'unresolved:c0ffee000012',
  personId: null,
  personBasis: 'unresolved',
  displayName: '미확인',
};

/** Fields of a decision linked through the commit author's e-mail (Q1 A). */
export const BY_GIT: Partial<DecisionEvent> = { personBasis: 'git' };
