// U11 intent detail address (C27, BR84.1, NFR2.11, security-design.md section 1): the tab and
// the focus come from the query through this one pure function. A tab outside the five names
// (or 'trace' while no unit fills the trace slot) falls back to the tab the other query asks
// for: ?event= opens the decisions tab, ?output= the outputs tab, anything else the summary.
// The only focus value is 'first-A' (demo scene 3); any other value is ignored. The values are
// used as state only, never as markup, style or a path.

export const DETAIL_TABS = ['summary', 'timeline', 'decisions', 'outputs', 'trace'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

export const FIRST_A_FOCUS = 'first-A';
export type DetailFocus = typeof FIRST_A_FOCUS;

export interface DetailQuery {
  readonly tab: DetailTab;
  readonly focus: DetailFocus | null;
}

const isTab = (value: string | null): value is DetailTab =>
  value !== null && (DETAIL_TABS as readonly string[]).includes(value);

/** The tabs drawn: the trace tab only while some unit fills intent.detail.trace (C26). */
export function visibleTabs(hasTraceSlot: boolean): DetailTab[] {
  return DETAIL_TABS.filter((tab) => tab !== 'trace' || hasTraceSlot);
}

export function parseDetailQuery(params: URLSearchParams, hasTraceSlot: boolean): DetailQuery {
  const asked = params.get('tab');
  const focus = params.get('focus') === FIRST_A_FOCUS ? FIRST_A_FOCUS : null;
  if (isTab(asked) && (asked !== 'trace' || hasTraceSlot)) return { tab: asked, focus };
  if (params.get('event')) return { tab: 'decisions', focus };
  if (params.get('output')) return { tab: 'outputs', focus };
  return { tab: 'summary', focus };
}
