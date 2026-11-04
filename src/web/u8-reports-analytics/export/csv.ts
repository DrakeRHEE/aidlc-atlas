// CSV export (BR63.3, BR63.4, NFR2.42): the organization table and a total row. Fixed columns
// with row_type first (so an organization called '합계' is never taken for the total), hours
// with one decimal, cost '12.34' (empty when unknown), UTF-8 BOM and CRLF so spreadsheets open
// Korean text and lines correctly. Every cell first gets the formula guard (a leading ' when
// it starts with = + - @ tab CR or LF), then the RFC 4180 quoting (comma, quote, CR or LF ->
// quoted, inner quotes doubled). Number cells pass the same function (they are never negative).
import type { PeriodSummary, SummaryMetrics } from '../../../shared/contracts/index.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { oneDecimal, orgText } from '../format.ts';

export const CSV_COLUMNS = [
  'row_type',
  'org',
  'completed_intents',
  'in_flight_intents',
  'elapsed_hours',
  'wait_hours',
  'cost_usd',
  'cost_excluded_intents',
  'decisions',
] as const;

/** U+FEFF byte order mark, written by code point so the source shows it. */
export const BOM = String.fromCodePoint(0xfeff);
const CRLF = '\r\n';
const FORMULA_START = /^[=+\-@\t\r\n]/;
const NEEDS_QUOTES = /[",\r\n]/;

/** BR63.4 then BR63.3: the formula guard, then quoting. */
export function csvCell(value: string): string {
  const guarded = FORMULA_START.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

function metricCells(m: SummaryMetrics): string[] {
  return [
    String(m.completedIntents),
    String(m.inFlightIntents),
    oneDecimal(m.elapsedHours),
    oneDecimal(m.waitHours),
    m.costUsd ?? '',
    String(m.costExcludedIntents),
    String(m.decisionCount),
  ];
}

const line = (cells: readonly string[]): string => cells.map(csvCell).join(',');

/** The whole file text (BOM + header + one row per organization + the total row). */
export function summaryCsv(t: Translate, summary: PeriodSummary): string {
  const rows = [
    line(CSV_COLUMNS),
    ...summary.byOrg.map((r) =>
      line(['org', orgText(t, r.orgKey, r.orgName), ...metricCells(r.metrics)]),
    ),
    line(['total', t('u8.export.total'), ...metricCells(summary.totals)]),
  ];
  return `${BOM}${rows.join(CRLF)}${CRLF}`;
}
