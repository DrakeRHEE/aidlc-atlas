// Queries over a built directory (BR19.1, BR20.1, BR20.3, BR21.1, BR22.1, NFR1.23-NFR1.26,
// NFR2.19). Everything reads the frozen index; nothing here builds a RegExp: search uses
// startsWith/includes on text normalized when the index was built.
import {
  PAGE_SIZE,
  SEARCH_LIMIT_PER_KIND,
  type DashboardCounts,
  type IntentFacets,
  type IntentStatusFilter,
  type IntentSummary,
  type ProjectDetail,
  type SearchHit,
  type SearchKind,
  type SpaceDetail,
  type StatusGroup,
} from '../../../shared/contracts/index.ts';
import type { DirectoryIndex, DirectoryIntent, SearchItem } from './build.ts';
import { nfkcLower } from './text.ts';

export function dashboard(dir: DirectoryIndex): DashboardCounts {
  return { ...dir.counts, orgs: dir.orgs };
}

/** BR21.2: filter choices are the values present in the current snapshot. */
export function facets(dir: DirectoryIndex): IntentFacets {
  return dir.facets;
}

export function projectDetail(dir: DirectoryIndex, projectKey: string): ProjectDetail | undefined {
  const project = dir.projectByKey.get(projectKey);
  if (!project) return undefined;
  return { ...project, spaces: dir.spacesByProject.get(projectKey) ?? [] };
}

export interface PageOf<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

/** 20 per page; a page past the last one is an empty page with the total (BR21.1). */
export function pageOf<T>(all: readonly T[], page: number, pageSize = PAGE_SIZE): PageOf<T> {
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize), page, pageSize, total: all.length };
}

export function spaceDetail(
  dir: DirectoryIndex,
  spaceKey: string,
  page = 1,
): { detail: SpaceDetail; page: PageOf<IntentSummary> } | undefined {
  const space = dir.spaceByKey.get(spaceKey);
  if (!space) return undefined;
  const intents = pageOf(
    (dir.intentsBySpace.get(spaceKey) ?? []).map((i) => i.summary),
    page,
  );
  const orgName = dir.orgByKey.get(space.orgKey)?.displayName ?? '';
  return { detail: { ...space, orgName, intents: intents.items }, page: intents };
}

export interface IntentFilter {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly spaceKey?: string | undefined;
  readonly status?: IntentStatusFilter | undefined;
  readonly scope?: string | undefined;
  readonly harness?: string | undefined;
  /** YYYY-MM-DD, inclusive, compared with the local start date (NFR8.3). */
  readonly from?: string | undefined;
  readonly to?: string | undefined;
}

const GROUP_OF_FILTER: Readonly<Record<IntentStatusFilter, StatusGroup>> = {
  'in-flight': 'in-progress',
  complete: 'complete',
  archived: 'archived',
  other: 'other',
};

/** Starts from the narrowest index; unknown keys give an empty list. */
function baseList(dir: DirectoryIndex, filter: IntentFilter): readonly DirectoryIntent[] {
  if (filter.spaceKey !== undefined) return dir.intentsBySpace.get(filter.spaceKey) ?? [];
  if (filter.projectKey !== undefined) return dir.intentsByProject.get(filter.projectKey) ?? [];
  if (filter.orgKey !== undefined) return dir.intentsByOrg.get(filter.orgKey) ?? [];
  return dir.intents;
}

/** BR21.1: every given condition must hold (AND); BR4.6 order is kept. */
export function filterIntents(dir: DirectoryIndex, filter: IntentFilter): DirectoryIntent[] {
  const group = filter.status !== undefined ? GROUP_OF_FILTER[filter.status] : undefined;
  const { orgKey, projectKey, scope, harness, from, to } = filter;
  const dated = from !== undefined || to !== undefined;
  return baseList(dir, filter).filter((i) => {
    const d = i.detail;
    if (orgKey !== undefined && d.orgKey !== orgKey) return false;
    if (projectKey !== undefined && d.projectKey !== projectKey) return false;
    if (group !== undefined && i.group !== group) return false;
    if (scope !== undefined && d.scope !== scope) return false;
    if (harness !== undefined && d.harness !== harness) return false;
    if (dated) {
      if (i.localDate === null) return false;
      if (from !== undefined && i.localDate < from) return false;
      if (to !== undefined && i.localDate > to) return false;
    }
    return true;
  });
}

/**
 * BR22.1 ranking within one kind: prefix matches first, then other partial matches, each in
 * the (pre-sorted) name order; at most `limit`. Stops once the prefix list is full.
 */
export function rankItems(
  items: readonly SearchItem[],
  query: string,
  limit = SEARCH_LIMIT_PER_KIND,
): SearchItem[] {
  const prefix: SearchItem[] = [];
  const partial: SearchItem[] = [];
  for (const item of items) {
    let match = 0;
    for (const field of item.fields) {
      if (field.startsWith(query)) {
        match = 2;
        break;
      }
      if (match === 0 && field.includes(query)) match = 1;
    }
    if (match === 2) {
      prefix.push(item);
      if (prefix.length >= limit) break;
    } else if (match === 1 && partial.length < limit) {
      partial.push(item);
    }
  }
  return [...prefix, ...partial].slice(0, limit);
}

const toHit = (kind: SearchKind, item: SearchItem): SearchHit => ({
  kind,
  key: item.key,
  label: item.label,
  ...(item.context !== undefined ? { context: item.context } : {}),
  ...(item.orgKey !== undefined ? { orgKey: item.orgKey } : {}),
  ...(item.projectKey !== undefined ? { projectKey: item.projectKey } : {}),
  ...(item.spaceKey !== undefined ? { spaceKey: item.spaceKey } : {}),
});

/** BR22.1: organizations, projects, teams, intents, then people; up to 5 of each kind. */
export function search(
  dir: DirectoryIndex,
  people: readonly SearchItem[],
  rawQuery: string,
): SearchHit[] {
  const query = nfkcLower(rawQuery);
  if (query === '') return [];
  const kinds: Array<[SearchKind, readonly SearchItem[]]> = [
    ['org', dir.search.org],
    ['project', dir.search.project],
    ['space', dir.search.space],
    ['intent', dir.search.intent],
    ['person', people],
  ];
  return kinds.flatMap(([kind, items]) => rankItems(items, query).map((i) => toHit(kind, i)));
}
