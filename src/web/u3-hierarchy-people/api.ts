// C2 and C4 requests used by the U3 screens.
import type {
  DashboardCounts,
  IntentFacets,
  IntentProgress,
  IntentStatusFilter,
  IntentSummary,
  Meta,
  OrgAssignment,
  OrgAssignmentRequest,
  OrgSummary,
  PeopleMapping,
  PeopleMetaExtra,
  PeopleView,
  ProjectDetail,
  ProjectSummary,
  SaveMappingRequest,
  SearchHit,
  SpaceDetail,
} from '../../shared/contracts/index.ts';
import { apiGet, apiSend } from '../api/client.ts';

const enc = encodeURIComponent;

export interface IntentQuery {
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
  readonly status?: IntentStatusFilter;
  readonly scope?: string;
  readonly harness?: string;
  readonly from?: string;
  readonly to?: string;
  readonly page: number;
}

export const FILTER_KEYS = [
  'orgKey',
  'projectKey',
  'spaceKey',
  'status',
  'scope',
  'harness',
  'from',
  'to',
] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

export function intentQueryString(query: IntentQuery): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = query[key];
    if (value) params.set(key, value);
  }
  params.set('page', String(query.page));
  return params.toString();
}

export const fetchDashboard = () => apiGet<DashboardCounts>('/dashboard');
export const fetchOrgs = () => apiGet<OrgSummary[]>('/orgs');
/** C2 ProjectSummary[]; U3's answer also carries the ProjectDetail fields except spaces. */
export type OrgProject = ProjectSummary & Partial<Omit<ProjectDetail, 'spaces'>>;
export const fetchOrgProjects = (orgKey: string) =>
  apiGet<OrgProject[]>(`/orgs/${enc(orgKey)}/projects`);
export const fetchProject = (projectKey: string) =>
  apiGet<ProjectDetail>(`/projects/${enc(projectKey)}`);
export const fetchSpace = (spaceKey: string, page: number) =>
  apiGet<SpaceDetail>(`/spaces/${enc(spaceKey)}?page=${page}`);
export const fetchFilteredIntents = (query: IntentQuery) =>
  apiGet<IntentSummary[]>(`/intents?${intentQueryString(query)}`);
export const fetchFacets = () => apiGet<IntentFacets>('/intents/facets');
/** U14 C29: the progress of these intents (complete ones, comma-free keys, at most 50). */
export const fetchIntentProgress = (keys: readonly string[]) =>
  apiGet<IntentProgress[]>(`/intents/progress?keys=${keys.map(enc).join(',')}`);
export const searchHits = (q: string, signal?: AbortSignal) =>
  apiGet<SearchHit[]>(`/search?q=${enc(q)}`, signal ? { signal } : {});

export interface PeopleEnvelope {
  readonly data: PeopleView;
  readonly meta: Meta & PeopleMetaExtra;
}
export interface MappingEnvelope {
  readonly data: PeopleMapping;
  readonly meta: Meta & { readonly isDemoBase?: boolean; readonly demoMappingBroken?: boolean };
}

export const fetchPeople = (page: number, unresolvedPage: number) =>
  apiGet<PeopleView>(
    `/people?page=${page}&unresolvedPage=${unresolvedPage}`,
  ) as Promise<PeopleEnvelope>;
export const fetchMapping = () =>
  apiGet<PeopleMapping>('/people/mapping') as Promise<MappingEnvelope>;
export const saveMapping = (request: SaveMappingRequest) =>
  apiSend<PeopleMapping>('PUT', '/people/mapping', request);
export const resetDemoMapping = () => apiSend<PeopleMapping>('DELETE', '/people/mapping');

export const fetchAssignments = () => apiGet<OrgAssignment[]>('/org-assignments');
export const saveAssignment = (request: OrgAssignmentRequest) =>
  apiSend<OrgAssignment>('PUT', '/org-assignments', request);
export const removeAssignment = (projectKey: string) =>
  apiSend<null>('DELETE', `/org-assignments/${enc(projectKey)}`);
