// C8 report and analytics shapes (contract-summary.md C8, the U8 additions; U8 entities.md):
// the period summary of GET /reports/summary and the four analytics answers of
// GET /analytics/{kind}. Hours are unrounded numbers (the screen rounds to one decimal), USD
// amounts are two-decimal strings or null. No person names travel (NFR2.44). Shared by the
// server and the web UI; no runtime dependencies.
import type { DataMode, Meta } from './common.ts';

/** BR61.1: the period presets of the screen (the API takes from and to only). */
export const REPORT_PRESETS = [
  'this-week',
  'last-week',
  'this-month',
  'last-month',
  'custom',
] as const;
export type ReportPreset = (typeof REPORT_PRESETS)[number];

/**
 * BR68.1: the analytics kinds of this version (tool-links is not registered, BR69.1).
 * U21 (C39, BR131.3): plugin-spread appended at the end - value addition only (NFR7); it is
 * not in PERIOD_ANALYTICS, so from/to are refused like rule-spread and org-comparison.
 */
export const ANALYTICS_KINDS = [
  'bottleneck',
  'quality',
  'org-comparison',
  'rule-spread',
  'plugin-spread',
] as const;
export type AnalyticsKind = (typeof ANALYTICS_KINDS)[number];

/** The analytics that take an optional period (the other two take none, BR61.3). */
export const PERIOD_ANALYTICS: readonly AnalyticsKind[] = ['bottleneck', 'quality'];

/** NFR2.41: the date range the API accepts. */
export const REPORT_MIN_DATE = '2000-01-01';
export const REPORT_MAX_DATE = '2100-12-31';
/** NFR2.41: the longest timeZone value (an IANA name). */
export const MAX_TIME_ZONE_LENGTH = 64;
/** NFR2.41: the characters of an IANA time zone name. */
export const TIME_ZONE_PATTERN = '^[A-Za-z0-9_+\\-/]+$';

export interface ReportPeriodRange {
  /** YYYY-MM-DD, from 00:00 in timeZone. */
  readonly from: string;
  /** YYYY-MM-DD, up to the next day's 00:00 (exclusive). */
  readonly to: string;
  readonly timeZone: string;
}

export interface SummaryMetrics {
  readonly completedIntents: number;
  readonly inFlightIntents: number;
  /** Unrounded hours of the clipped runs (BR62.3). */
  readonly elapsedHours: number;
  readonly waitHours: number;
  /** '12.34'; null = no cost information in the period (BR62.4). */
  readonly costUsd: string | null;
  readonly costExcludedIntents: number;
  readonly decisionCount: number;
}

export interface OrgSummaryRow {
  /** U3 orgKey; 'unassigned' for the unassigned group. */
  readonly orgKey: string;
  /** U3 display name ('미분류' for the unassigned group; the screen localizes it). */
  readonly orgName: string;
  readonly metrics: SummaryMetrics;
}

export interface PeriodSummary {
  readonly period: ReportPeriodRange;
  readonly dataMode: DataMode;
  /** UTC ISO 8601. */
  readonly generatedAt: string;
  readonly hasActivity: boolean;
  readonly totals: SummaryMetrics;
  /** By display name (code units), unassigned last. */
  readonly byOrg: readonly OrgSummaryRow[];
  /** Complete intents without a known end (left out of completedIntents, BR62.1). */
  readonly completedWithoutTime: number;
}

/**
 * U45 (BR454.1, LC-2): one line of a section the report's Markdown export appends - a name, the
 * text and the evidence ids, all unescaped (web-u8 escapes every one, SD-1).
 */
export interface ReportExportLine {
  readonly label: string;
  readonly text: string;
  readonly evidenceIds: readonly string[];
}

/**
 * U45 (BR451.3, BR454.1): a section a report place hands to web-u8 through SlotProps.onSection
 * (the org briefing); held in memory only, never stored or sent (SD-5).
 */
export interface ReportExportSection {
  readonly title: string;
  readonly lines: readonly ReportExportLine[];
  readonly evidenceWord: string;
}

/** meta.defaultPeriod of /reports/summary (BR61.1). */
export interface DefaultPeriod {
  readonly preset: ReportPreset;
  readonly from: string;
  readonly to: string;
  /** today = last week in the server's time zone, sample = demo/demo-guide.json. */
  readonly basis: 'today' | 'sample';
}

/** meta fields of the U8 answers in addition to C1 Meta. */
export interface ReportMetaExtra {
  /** The server's IANA time zone (one source: U5 CostLedger.timeZone). */
  readonly timeZone: string;
  /** /reports/summary only. */
  readonly defaultPeriod?: DefaultPeriod;
}

export type ReportMeta = Meta & ReportMetaExtra;

export interface BottleneckRow {
  readonly group: 'stage' | 'org';
  /** Stage slug, or U3 orgKey ('unassigned'). */
  readonly key: string;
  readonly label: string;
  readonly closedWaits: number;
  /** null when closedWaits is 0. */
  readonly avgWaitHours: number | null;
  readonly openWaits: number;
  readonly otherClosedWaits: number;
  readonly changeRequests: number;
}

export interface BottleneckAnalytics {
  readonly byStage: readonly BottleneckRow[];
  readonly byOrg: readonly BottleneckRow[];
}

export type QualityGranularity = 'week' | 'month';

export interface QualityBucket {
  /** First day counted in the bucket (YYYY-MM-DD). */
  readonly bucketStart: string;
  /** Last day counted in the bucket. */
  readonly bucketEnd: string;
  readonly granularity: QualityGranularity;
  readonly reviews: number;
  readonly notReady: number;
  readonly findingsCritical: number;
  readonly findingsMajor: number;
  readonly findingsMinor: number;
  readonly findingsOther: number;
  /** Always 'none' in this version (BR65.2). */
  readonly coverage: 'none';
}

export interface QualityAnalytics {
  readonly granularity: QualityGranularity;
  readonly buckets: readonly QualityBucket[];
  readonly coverage: 'none';
}

export interface OrgComparisonRow {
  readonly orgKey: string;
  readonly orgName: string;
  readonly intentCount: number;
  readonly completedCount: number;
  /** 0-100, one decimal; null when intentCount is 0. */
  readonly completionRate: number | null;
  /** Unrounded hours; null when no intent is complete. */
  readonly avgElapsedHours: number | null;
  /** 0-100, one decimal; null when nothing can be judged. */
  readonly pluginAdoptionRate: number | null;
  readonly pluginLinesCounted: number;
  readonly pluginLinesUnknown: number;
}

export interface OrgComparisonAnalytics {
  readonly rows: readonly OrgComparisonRow[];
}

/** BR67.1: the memory files a learned rule can come from (org.md is left out). */
export type LearnedRuleFile = 'team' | 'project' | 'phase';

export interface RuleGroup {
  /** The line as first written (earliest learnedAt, then spaceKey order). */
  readonly text: string;
  /** spaceKey (projectKey/space) list in order. */
  readonly spaces: readonly string[];
  readonly spaceCount: number;
  /** YYYY-MM-DD. */
  readonly firstLearnedAt: string;
  readonly files: readonly LearnedRuleFile[];
}

export interface RuleSpaceCount {
  readonly spaceKey: string;
  /** project name / space name. */
  readonly label: string;
  readonly learnedCount: number;
}

export interface RuleSpreadAnalytics {
  readonly groups: readonly RuleGroup[];
  readonly bySpace: readonly RuleSpaceCount[];
}

/**
 * U21 (C39, BR131.1-BR131.2): one row per (organization, plugin) the organization actually
 * uses, plus - for an organization whose judgeable count is 0 with unknown projects - one row
 * per C34 column name (adopted 0, judgeable 0). The server never divides: the screen formats
 * '3/4 (75%)' and '— (분모 0)' from the three integers.
 */
export interface PluginSpreadRow {
  readonly orgKey: string;
  /** U3 display name; never blank (an unlisted key gets the '조직 없음' fallback). */
  readonly orgName: string;
  /** Plugin name (the C34 column name). */
  readonly plugin: string;
  /** Projects of the organization whose enabled[] holds this plugin (FR10.1 numerator). */
  readonly adopted: number;
  /** Projects with unknown false (FR10.1 denominator); 0 -> the screen shows '—'. */
  readonly judgeable: number;
  /** Projects with unknown true, shown apart as '확인 불가 n'. */
  readonly unknownCount: number;
}

export interface PluginSpreadAnalytics {
  readonly rows: readonly PluginSpreadRow[];
}

export interface AnalyticsData {
  readonly bottleneck: BottleneckAnalytics;
  readonly quality: QualityAnalytics;
  readonly 'org-comparison': OrgComparisonAnalytics;
  readonly 'rule-spread': RuleSpreadAnalytics;
  readonly 'plugin-spread': PluginSpreadAnalytics;
}

/** NFR2.44, NFR9.8: every field each U8 answer item carries, in contract order. */
export const REPORT_REQUIRED_FIELDS = {
  PeriodSummary: [
    'period',
    'dataMode',
    'generatedAt',
    'hasActivity',
    'totals',
    'byOrg',
    'completedWithoutTime',
  ],
  ReportPeriodRange: ['from', 'to', 'timeZone'],
  SummaryMetrics: [
    'completedIntents',
    'inFlightIntents',
    'elapsedHours',
    'waitHours',
    'costUsd',
    'costExcludedIntents',
    'decisionCount',
  ],
  OrgSummaryRow: ['orgKey', 'orgName', 'metrics'],
  BottleneckRow: [
    'group',
    'key',
    'label',
    'closedWaits',
    'avgWaitHours',
    'openWaits',
    'otherClosedWaits',
    'changeRequests',
  ],
  QualityBucket: [
    'bucketStart',
    'bucketEnd',
    'granularity',
    'reviews',
    'notReady',
    'findingsCritical',
    'findingsMajor',
    'findingsMinor',
    'findingsOther',
    'coverage',
  ],
  OrgComparisonRow: [
    'orgKey',
    'orgName',
    'intentCount',
    'completedCount',
    'completionRate',
    'avgElapsedHours',
    'pluginAdoptionRate',
    'pluginLinesCounted',
    'pluginLinesUnknown',
  ],
  RuleGroup: ['text', 'spaces', 'spaceCount', 'firstLearnedAt', 'files'],
  RuleSpaceCount: ['spaceKey', 'label', 'learnedCount'],
  PluginSpreadRow: ['orgKey', 'orgName', 'plugin', 'adopted', 'judgeable', 'unknownCount'],
} as const satisfies {
  PeriodSummary: readonly (keyof PeriodSummary)[];
  ReportPeriodRange: readonly (keyof ReportPeriodRange)[];
  SummaryMetrics: readonly (keyof SummaryMetrics)[];
  OrgSummaryRow: readonly (keyof OrgSummaryRow)[];
  BottleneckRow: readonly (keyof BottleneckRow)[];
  QualityBucket: readonly (keyof QualityBucket)[];
  OrgComparisonRow: readonly (keyof OrgComparisonRow)[];
  RuleGroup: readonly (keyof RuleGroup)[];
  RuleSpaceCount: readonly (keyof RuleSpaceCount)[];
  PluginSpreadRow: readonly (keyof PluginSpreadRow)[];
};

// Calendar helpers shared by the server (period.ts) and the screen (the presets). Pure: the
// caller passes the date; YYYY-MM-DD strings are treated as calendar days (no time zone).

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** The calendar day `days` after a YYYY-MM-DD date (negative = before). */
export function addDays(date: string, days: number): string {
  const ms = Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8)),
  );
  const next = new Date(ms + days * 86_400_000);
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

/** The Monday of the week holding a YYYY-MM-DD date (weeks start on Monday, BR61.1). */
export function mondayOf(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

/** The last day of the month holding a YYYY-MM-DD date. */
export function monthEndOf(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return `${date.slice(0, 7)}-${pad2(new Date(Date.UTC(year, month, 0)).getUTCDate())}`;
}

/** BR61.1: the from/to of a preset (not custom) for `today` (YYYY-MM-DD in the server zone). */
export function reportPresetRange(
  preset: Exclude<ReportPreset, 'custom'>,
  today: string,
): { from: string; to: string } {
  const monday = mondayOf(today);
  switch (preset) {
    case 'this-week':
      return { from: monday, to: today };
    case 'last-week':
      return { from: addDays(monday, -7), to: addDays(monday, -1) };
    case 'this-month':
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case 'last-month': {
      const lastOfPrevious = addDays(`${today.slice(0, 7)}-01`, -1);
      return { from: `${lastOfPrevious.slice(0, 7)}-01`, to: lastOfPrevious };
    }
  }
}

/** The YYYY-MM-DD of an instant in a time zone (en-CA writes dates that way). */
export function dateInZone(epochMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(epochMs);
}
