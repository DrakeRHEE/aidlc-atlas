// C12 TimeRules (contract-summary.md C12, BR28, BR35.1, ADR-002): the one place elapsed and
// wait time are computed. The web UI (graph, timeline), the U4 server (totals) and later U8
// import this entry file only (ESLint, NFR11.5). Pure functions: the same input gives the
// same output, no clock (`now` is an argument), no files (NFR6.33).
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
  mergeIntervals,
  participationSegments,
  runSpan,
  waitMsOf,
  type EventInput,
  type RunInput,
  type Segment,
} from './segments.ts';
export {
  intentTotal,
  runTotal,
  stageTotals,
  type IntentTotal,
  type RunTotal,
  type StageTotal,
  type UnitTotal,
} from './totals.ts';
export { laneSummary, laneSummaryOf, type LaneSummary } from './lanes.ts';
