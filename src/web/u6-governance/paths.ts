// U6 screen addresses (functional-spec.md section 5): the plugin screen keeps its tab, filters
// and page in the query (URLSearchParams encodes every value), the document screen its space.
// Keys of other screens go into one path segment through encodeURIComponent (NFR2.34).

export const PLUGINS_PATH = '/plugins';
export const DOCUMENTS_PATH = '/documents';

/**
 * U16 (BR128.1): the four tabs of the plugin screen - the AI-DLC plugin catalog (the default),
 * the AI-DLC adoption table, the in-house tool section (the old catalog form plus the old
 * adoption table) and the unchanged versions tab.
 */
export type PluginsTab = 'aidlc' | 'status' | 'internal' | 'versions';
const TABS: readonly PluginsTab[] = ['aidlc', 'status', 'internal', 'versions'];
export const DEFAULT_PLUGINS_TAB: PluginsTab = 'aidlc';
/** U16: old address values that still have a place (?tab=catalog was the in-house form). */
const OLD_TABS: Readonly<Record<string, PluginsTab>> = { catalog: 'internal' };

export interface PluginsLocation {
  readonly tab: PluginsTab;
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly page?: number | undefined;
}

/** '/plugins?tab=status&orgKey=…'; the default tab, page 1 and empty values are left out. */
export function pluginsHref(location: Partial<PluginsLocation> = {}): string {
  const params = new URLSearchParams();
  if (location.tab && location.tab !== DEFAULT_PLUGINS_TAB) params.set('tab', location.tab);
  if (location.orgKey) params.set('orgKey', location.orgKey);
  if (location.projectKey) params.set('projectKey', location.projectKey);
  if (location.page && location.page > 1) params.set('page', String(location.page));
  const query = params.toString();
  return query ? `${PLUGINS_PATH}?${query}` : PLUGINS_PATH;
}

/**
 * The plugin screen's state from its address (unknown values fall back to the defaults).
 * U16 (BR128.1): an old `?tab=catalog` link lands on the in-house tool tab; `?tab=status`
 * keeps its place and now shows the AI-DLC adoption table.
 */
export function readPluginsLocation(params: URLSearchParams): PluginsLocation {
  const value = params.get('tab');
  const tab = (value !== null ? (OLD_TABS[value] ?? value) : null) as PluginsTab | null;
  const page = Number(params.get('page'));
  return {
    tab: tab !== null && TABS.includes(tab) ? tab : DEFAULT_PLUGINS_TAB,
    ...(params.get('orgKey') ? { orgKey: params.get('orgKey')! } : {}),
    ...(params.get('projectKey') ? { projectKey: params.get('projectKey')! } : {}),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export const documentsHref = (spaceKey?: string): string =>
  spaceKey ? `${DOCUMENTS_PATH}?${new URLSearchParams({ spaceKey }).toString()}` : DOCUMENTS_PATH;

/** The U4 intent detail and the U3 project detail (addresses only; no U3/U4 code). */
export const intentHref = (intentKey: string): string =>
  `/intents/${encodeURIComponent(intentKey)}`;
export const projectHref = (projectKey: string): string =>
  `/projects/${encodeURIComponent(projectKey)}`;
