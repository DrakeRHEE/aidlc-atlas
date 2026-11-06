// Screen addresses of U3 (functional-spec.md section 5) and where each search hit or card
// goes (BR19.2, BR22.2). Keys go into one path segment, URL-encoded.
import type { SearchHit } from '../../shared/contracts/index.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';

const enc = encodeURIComponent;

export const DASHBOARD_PATH = '/';
export const INTENTS_PATH = '/intents';
export const PEOPLE_PATH = '/people';
export const ORG_ASSIGNMENTS_PATH = '/settings/orgs';
export const PROJECT_ROUTE = '/projects/:projectKey';
export const SPACE_ROUTE = '/spaces/:spaceKey';

export const projectHref = (projectKey: string): string => `/projects/${enc(projectKey)}`;
export const spaceHref = (spaceKey: string): string => `/spaces/${enc(spaceKey)}`;
export const orgExplorerHref = (orgKey: string): string => scopeHref({ orgKey });
export const personHref = (personId: string): string => `${PEOPLE_PATH}?personId=${enc(personId)}`;
/** C27 (U11): the intent detail of a key, on its summary tab (U14 BR100.1). */
export const intentDetailPath = (intentKey: string): string => `/intents/${enc(intentKey)}`;
export const cloneHref = (cloneId: string): string => `${PEOPLE_PATH}?cloneId=${enc(cloneId)}`;

export function intentsHref(filters: Readonly<Record<string, string>>): string {
  const query = new URLSearchParams(filters).toString();
  return query ? `${INTENTS_PATH}?${query}` : INTENTS_PATH;
}

/** BR22.2: where a search hit opens. */
export function hitHref(hit: SearchHit): string {
  switch (hit.kind) {
    case 'org':
      return orgExplorerHref(hit.key);
    case 'project':
      return projectHref(hit.key);
    case 'space':
      return spaceHref(hit.key);
    case 'intent':
      // U4: an intent opens its detail screen (timeline, graph, feed, outputs).
      return intentDetailPath(hit.key);
    case 'person':
      return personHref(hit.key);
  }
}
