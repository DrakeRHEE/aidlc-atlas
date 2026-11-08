// The report screen's address (BR68.2, BR61.1): /reports?tab=…&preset=…&from=…&to=… . The
// summary, bottleneck and quality tabs share the period; organization comparison and rule
// spread have none. Unknown values fall back to the defaults.
import { REPORT_PRESETS, type ReportPreset } from '../../shared/contracts/index.ts';

export const REPORTS_PATH = '/reports';

// U21 (BR131.4): the sixth value, plugin-spread, sits beside rule-spread; the tab survives a
// reload because this list feeds readReportsLocation.
export const REPORT_TABS = [
  'summary',
  'bottleneck',
  'quality',
  'org-comparison',
  'rule-spread',
  'plugin-spread',
] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

/** Tabs that use the shared period. */
export const PERIOD_TABS: readonly ReportTab[] = ['summary', 'bottleneck', 'quality'];

export interface ReportsLocation {
  readonly tab: ReportTab;
  readonly preset: ReportPreset | null;
  readonly from: string | null;
  readonly to: string | null;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readReportsLocation(params: URLSearchParams): ReportsLocation {
  const tab = params.get('tab') as ReportTab | null;
  const preset = params.get('preset') as ReportPreset | null;
  const from = params.get('from');
  const to = params.get('to');
  const dates = from !== null && to !== null && DATE.test(from) && DATE.test(to);
  return {
    tab: tab !== null && REPORT_TABS.includes(tab) ? tab : 'summary',
    preset: preset !== null && REPORT_PRESETS.includes(preset) ? preset : null,
    from: dates ? from : null,
    to: dates ? to : null,
  };
}

export function reportsPath(location: Partial<ReportsLocation>): string {
  const params = new URLSearchParams();
  if (location.tab && location.tab !== 'summary') params.set('tab', location.tab);
  if (location.preset) params.set('preset', location.preset);
  if (location.from && location.to) {
    params.set('from', location.from);
    params.set('to', location.to);
  }
  const text = params.toString();
  return text ? `${REPORTS_PATH}?${text}` : REPORTS_PATH;
}

/** The U3 team screen of a space (spaceKey = projectKey/space). */
export const spaceHref = (spaceKey: string): string => `/spaces/${encodeURIComponent(spaceKey)}`;
