// U23 output scale (FR1.2; BR212.1-BR212.3). Pure and total: every number is a recombination
// of values the earlier units already computed, so no record is read and no new judgement is
// made here. A scope without a trace aggregate keeps its completion counts and loses only the
// FR and NFR pieces (BR212.2); the test figures travel as a pair or not at all (BR212.3).
import type { Ratio, ScaleFacts, ScaleTestMetrics } from '../../shared/contracts/index.ts';

/** The trace aggregate of a scope (U9's existing FR and NFR gauges), or null when absent. */
export interface ScaleTrace {
  readonly topFr: Ratio;
  readonly subFr: Ratio;
  readonly nfrMet: number;
}

export interface ScaleInput {
  readonly completedIntents: number;
  readonly completedUnits: number;
  readonly trace: ScaleTrace | null;
  /** C45: only present when both the test count and the coverage were read (U29). */
  readonly testMetrics: ScaleTestMetrics | null;
}

export function scaleOf(input: ScaleInput): ScaleFacts {
  const facts: ScaleFacts = {
    completedIntents: input.completedIntents,
    completedUnits: input.completedUnits,
  };
  const withTrace: ScaleFacts =
    input.trace === null
      ? facts
      : {
          ...facts,
          topFr: input.trace.topFr,
          subFr: input.trace.subFr,
          nfrMet: input.trace.nfrMet,
        };
  if (input.testMetrics === null) return withTrace;
  return { ...withTrace, testMetrics: input.testMetrics };
}

/** BR212.1: the FR and NFR gauges of several intents added up (one pass, no nesting). */
export function sumTrace(rows: readonly ScaleTrace[]): ScaleTrace | null {
  if (rows.length === 0) return null;
  let topMet = 0;
  let topTotal = 0;
  let subMet = 0;
  let subTotal = 0;
  let nfrMet = 0;
  for (const row of rows) {
    topMet += row.topFr.met;
    topTotal += row.topFr.total;
    subMet += row.subFr.met;
    subTotal += row.subFr.total;
    nfrMet += row.nfrMet;
  }
  return {
    topFr: { met: topMet, total: topTotal },
    subFr: { met: subMet, total: subTotal },
    nfrMet,
  };
}
