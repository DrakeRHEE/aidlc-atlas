// C2 base-path requests used by the U1 screens (U3 takes these over with the routes).
import type {
  IntentDetail,
  IntentSummary,
  OrgSummary,
  ProjectSummary,
  SpaceSummary,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';

const enc = encodeURIComponent;

export const fetchOrgs = () => apiGet<OrgSummary[]>('/orgs');

export const fetchProjects = (orgKey: string) =>
  apiGet<ProjectSummary[]>(`/orgs/${enc(orgKey)}/projects`);

export const fetchSpaces = (projectKey: string) =>
  apiGet<SpaceSummary[]>(`/projects/${enc(projectKey)}/spaces`);

export interface IntentQuery {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly spaceKey?: string | undefined;
  /** U19 (BR119.2): the existing status filter (BR21.1); the server already accepts it. */
  readonly status?: string | undefined;
  readonly page: number;
}

export function fetchIntents(query: IntentQuery) {
  const params = new URLSearchParams();
  if (query.orgKey) params.set('orgKey', query.orgKey);
  if (query.projectKey) params.set('projectKey', query.projectKey);
  if (query.spaceKey) params.set('spaceKey', query.spaceKey);
  if (query.status) params.set('status', query.status);
  params.set('page', String(query.page));
  return apiGet<IntentSummary[]>(`/intents?${params.toString()}`);
}

export const fetchIntent = (intentKey: string) =>
  apiGet<IntentDetail>(`/intents/${enc(intentKey)}`);
