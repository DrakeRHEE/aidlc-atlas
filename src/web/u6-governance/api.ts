// C7 requests of the U6 screens. Writes go through the shared apiSend (same-origin requests
// carry the Origin header the server checks); DELETE sends no body and no content-type (an
// empty JSON body would be a 400, security-design.md NFR2.32).
import type {
  AidlcCatalogMetaExtra,
  AidlcPluginCatalog,
  CatalogEntry,
  CatalogEntryInput,
  CatalogMetaExtra,
  CatalogView,
  Envelope,
  HarnessVersion,
  IntentVersionEstimate,
  Meta,
  PluginCell,
  PluginStatusMeta,
  PluginStatusPage,
  ReferenceDocument,
  VersionGroup,
} from '../../shared/contracts/index.ts';
import { apiGet, apiSend } from '../api/client.ts';

const enc = encodeURIComponent;

export interface Answer<T, M = Meta> {
  readonly data: T;
  readonly meta: M;
}

export const fetchCatalog = () =>
  apiGet<CatalogView>('/catalog') as unknown as Promise<
    Answer<CatalogView, Meta & CatalogMetaExtra>
  >;

export const createEntry = (entry: CatalogEntryInput, baseUpdatedAt: string | null) =>
  apiSend<CatalogEntry>('POST', '/catalog', { entry, baseUpdatedAt });

export const updateEntry = (
  catalogId: string,
  entry: CatalogEntryInput,
  baseUpdatedAt: string | null,
) => apiSend<CatalogEntry>('PUT', `/catalog/${enc(catalogId)}`, { entry, baseUpdatedAt });

export const deleteEntry = (catalogId: string, baseUpdatedAt: string | null) =>
  apiSend<null>(
    'DELETE',
    `/catalog/${enc(catalogId)}${
      baseUpdatedAt ? `?${new URLSearchParams({ baseUpdatedAt }).toString()}` : ''
    }`,
  );

export const resetDemoCatalog = () => apiSend<CatalogView>('DELETE', '/catalog?scope=demo-section');

export interface StatusQuery {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly page?: number | undefined;
  /** U16 (C33): 'aidlc' asks for the AI-DLC plugin columns; absent = the in-house catalog. */
  readonly kind?: 'aidlc' | undefined;
}

export function statusQueryString(query: StatusQuery): string {
  const params = new URLSearchParams();
  if (query.kind) params.set('kind', query.kind);
  if (query.orgKey) params.set('orgKey', query.orgKey);
  if (query.projectKey) params.set('projectKey', query.projectKey);
  if (query.page && query.page > 1) params.set('page', String(query.page));
  return params.toString();
}

export const fetchStatus = (query: StatusQuery) => {
  const qs = statusQueryString(query);
  return apiGet<PluginStatusPage>(`/plugin-status${qs ? `?${qs}` : ''}`) as unknown as Promise<
    Answer<PluginStatusPage, PluginStatusMeta>
  >;
};

export const fetchCell = (projectKey: string, catalogId: string, kind?: 'aidlc') =>
  apiGet<PluginCell[]>(
    `/plugin-status/cell?${new URLSearchParams({
      ...(kind ? { kind } : {}),
      projectKey,
      catalogId,
    }).toString()}`,
  );

/** U16 (C32): the AI-DLC plugin catalog of the registered plugin folders. */
export const fetchAidlcPlugins = () =>
  apiGet<AidlcPluginCatalog>('/aidlc-plugins') as unknown as Promise<
    Answer<AidlcPluginCatalog, Meta & AidlcCatalogMetaExtra>
  >;

export const fetchVersionSummary = () => apiGet<VersionGroup[]>('/versions/summary');

export const fetchProjectVersions = (projectKey: string) =>
  apiGet<HarnessVersion[]>(`/projects/${enc(projectKey)}/versions`);

export const fetchIntentVersion = (intentKey: string) =>
  apiGet<IntentVersionEstimate[]>(`/intents/${enc(intentKey)}/version`);

export const fetchDocuments = (filter: { spaceKey?: string; intentKey?: string } = {}) => {
  const params = new URLSearchParams();
  if (filter.spaceKey) params.set('spaceKey', filter.spaceKey);
  if (filter.intentKey) params.set('intentKey', filter.intentKey);
  const qs = params.toString();
  return apiGet<ReferenceDocument[]>(`/documents${qs ? `?${qs}` : ''}`);
};

/** U3 C2 lists the U6 filters use (organizations, spaces). */
export const fetchOrgs = () =>
  apiGet<Array<{ orgKey: string; displayName: string; isUnassigned: boolean }>>('/orgs');
export const fetchFacets = () =>
  apiGet<{ spaces: Array<{ value: string; label: string; context?: string }> }>('/intents/facets');

export type { Envelope };
