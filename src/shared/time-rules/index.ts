// C12 TimeRules (contract-summary.md C12, BR28, BR35.1, ADR-002): the one place elapsed and
// wait time are computed. The web UI (graph, timeline), the U4 server (totals) and later U8
// import this entry file only (ESLint, NFR11.5). Pure functions: the same input gives the
// same output, no clock (`now` is an argument), no files (NFR6.33).
// U8 (BR68.4) added runWaits to this entry, and waitEntries, periodRunTotal and
// periodIntentTotal (the period summary and the bottleneck analysis); nothing else changed.
// U10 (C24, BR81.5) added humanWaitIntervals, weekStartsOf, splitByWeeks, wallClockCell and
// the Interval, WeekWindow and WallClockCell types; the earlier exports are unchanged.
// U11 (BR87.1) exports isHumanDecision (the rule segments.ts already used, unchanged).
export {
  splitByWeeks,
  wallClockCell,
  weekStartsOf,
  type WallClockCell,
  type WeekWindow,
} from './calendar.ts';
export {
  elapsedLabel,
  formatHours,
  KO_HOUR_WORDS,
  MS_PER_HOUR,
  spanMs,
  sumHours,
  toHours,
  toMs,
  type ElapsedTemplate,
  type HourWords,
} from './format.ts';
export {
  humanWaitIntervals,
  isHumanDecision,
  mergeIntervals,
  participationSegments,
  runSpan,
  runWaits,
  waitEntries,
  waitMsOf,
  type EventInput,
  type Interval,
  type RunInput,
  type Segment,
  type WaitEntry,
} from './segments.ts';
export {
  intentTotal,
  periodIntentTotal,
  periodRunTotal,
  runTotal,
  stageTotals,
  type IntentTotal,
  type PeriodRunTotal,
  type RunTotal,
  type StageTotal,
  type UnitTotal,
} from './totals.ts';
export { laneSummary, laneSummaryOf, type LaneSummary } from './lanes.ts';
