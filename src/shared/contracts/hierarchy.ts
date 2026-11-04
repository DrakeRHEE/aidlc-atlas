// C2 hierarchy shapes (contract-summary.md C2). U1 implemented the base fields; U3 adds the
// fields marked "added by U3" (additive changes allowed by the contract ownership rules).
// Additive fields beyond C2 marked "added by U1": the intent list shows each intent's
// organization, project and team names (BR5.2).
// Each response type has a REQUIRED_FIELDS entry; integration tests check every answer item
// against it (NFR9.8).

export type Harness = 'claude' | 'kiro' | 'codex' | 'cursor' | 'opencode' | 'copilot' | 'unknown';
export type PhaseStatus = 'Pending' | 'Active' | 'Verified' | 'Skipped';

export const UNASSIGNED_ORG_KEY = 'unassigned';
/** Added by U3 (BR16.3): key prefix of organizations created by an administrator. */
export const ADMIN_ORG_PREFIX = 'admin/';

/** Added by U3: where an organization comes from. */
export type OrgKind = 'auto' | 'admin' | 'unassigned';
/** Added by U3: why the automatic mapping gave no organization (BR16.1). */
export type UnassignedReason = 'no-remote' | 'mixed-orgs';

export interface OrgSummary {
  /** host/owner in lower case, 'admin/<slug>' (U3), or 'unassigned'. */
  readonly orgKey: string;
  /** Owner as written in the remote; 'unassigned' for the unassigned group (the UI labels it). */
  readonly name: string;
  readonly host: string | null;
  readonly isUnassigned: boolean;
  readonly projectCount: number;
  readonly intentCount: number;
  /** Added by U3 (BR16.6): name with a suffix when two organizations share a name. */
  readonly displayName: string;
  /** Added by U3. */
  readonly kind: OrgKind;
}

export interface ProjectSummary {
  readonly projectKey: string;
  readonly name: string;
  readonly orgKey: string;
  readonly orgSource: 'auto' | 'admin';
  readonly harnesses: readonly Harness[];
  readonly spaceCount: number;
  readonly intentCount: number;
}

/** Added by U3: a source holding a project's records (BR20.1). */
export interface ProjectSource {
  readonly sourceId: string;
  readonly kind: string;
  readonly role: 'primary' | 'standby';
}

/** C2 ProjectDetail (U3, BR20.1). */
export interface ProjectDetail extends ProjectSummary {
  /** Added by U3: the organization the automatic mapping gives ([Revert to automatic]). */
  readonly autoOrgKey: string;
  /** Added by U3: set only when the automatic mapping gives no organization. */
  readonly unassignedReason: UnassignedReason | null;
  /** Normalized repository addresses (repos.json bundle: one per repository). */
  readonly repositories: readonly string[];
  readonly sources: readonly ProjectSource[];
  /** Added by U3: display name of the project's organization. */
  readonly orgName: string;
  readonly spaces: readonly SpaceSummary[];
}

export interface SpaceSummary {
  /** projectKey + '/' + space name. */
  readonly spaceKey: string;
  readonly projectKey: string;
  readonly projectName: string;
  readonly name: string;
  readonly intentCount: number;
  /** Added by U1. */
  readonly orgKey: string;
}

/** C2 SpaceDetail (U3, BR20.3): the first page of intents comes with it (meta.page). */
export interface SpaceDetail extends SpaceSummary {
  /** Added by U3: display name of the organization. */
  readonly orgName: string;
  readonly intents: readonly IntentSummary[];
}

export interface IntentSummary {
  /** spaceKey + '/' + record folder name. */
  readonly intentKey: string;
  readonly spaceKey: string;
  readonly label: string;
  /** Empty when the record has no scope; the UI shows a dash. */
  readonly scope: string;
  /** The intent list's status value, unchanged (e.g. in-flight). */
  readonly status: string;
  readonly currentStage: string | null;
  /** UTC ISO 8601, null when the state file gives none. */
  readonly startedAt: string | null;
  readonly harness: Harness;
  /** Added by U1: context names for the "belongs to" column. */
  readonly projectKey: string;
  readonly orgKey: string;
  readonly orgName: string;
  readonly projectName: string;
  readonly spaceName: string;
}

export interface IntentDetail extends IntentSummary {
  readonly phaseProgress: Readonly<Record<string, PhaseStatus>>;
}

/** C2 /dashboard (U3, BR19.1). */
export interface DashboardCounts {
  /** Organizations without the unassigned group. */
  readonly orgCount: number;
  readonly projectCount: number;
  readonly spaceCount: number;
  readonly intentCount: number;
  readonly inFlightCount: number;
  /** Added by U3. */
  readonly unassignedProjectCount: number;
  /** By display name, unassigned last (only when it has projects). */
  readonly orgs: readonly OrgSummary[];
}

/** Values of the /intents `status` filter (BR21.1): the status display groups. */
export const INTENT_STATUS_FILTERS = ['in-flight', 'complete', 'archived', 'other'] as const;
export type IntentStatusFilter = (typeof INTENT_STATUS_FILTERS)[number];

export interface FacetOption {
  readonly value: string;
  readonly label: string;
  /** Where the value belongs (organization of a project, project of a team). */
  readonly context?: string;
}

/** Added by U3: GET /intents/facets, the values present in the current snapshot (BR21.2). */
export interface IntentFacets {
  readonly orgs: readonly FacetOption[];
  readonly projects: readonly FacetOption[];
  readonly spaces: readonly FacetOption[];
  readonly statuses: readonly IntentStatusFilter[];
  readonly scopes: readonly string[];
  readonly harnesses: readonly string[];
}

export const SEARCH_KINDS = ['org', 'project', 'space', 'intent', 'person'] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

/** C2 SearchHit (BR22.1). */
export interface SearchHit {
  readonly kind: SearchKind;
  readonly key: string;
  readonly label: string;
  /** Where the hit belongs, e.g. organization › project. */
  readonly context?: string;
  /** Added by U3: keys of the hit's levels so the screen can open it (BR22.2). */
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
}

export const MAX_SEARCH_LENGTH = 200;
export const SEARCH_LIMIT_PER_KIND = 5;
export const MAX_PAGE = 10_000;
/** YYYY-MM-DD for the from/to filters. */
export const DATE_PATTERN = '^\\d{4}-\\d{2}-\\d{2}$';

/** NFR9.8: fields every item of a C2 answer carries. */
export const HIERARCHY_REQUIRED_FIELDS = {
  OrgSummary: [
    'orgKey',
    'name',
    'host',
    'isUnassigned',
    'projectCount',
    'intentCount',
    'displayName',
    'kind',
  ],
  ProjectSummary: ['projectKey', 'name', 'orgKey', 'orgSource'],
  ProjectDetail: [
    'projectKey',
    'name',
    'orgKey',
    'orgSource',
    'autoOrgKey',
    'unassignedReason',
    'repositories',
    'sources',
    'orgName',
    'spaces',
  ],
  SpaceSummary: ['spaceKey', 'projectKey', 'name', 'intentCount'],
  SpaceDetail: ['spaceKey', 'projectKey', 'name', 'intentCount', 'orgKey', 'orgName', 'intents'],
  IntentSummary: ['intentKey', 'spaceKey', 'label', 'scope', 'status'],
  DashboardCounts: [
    'orgCount',
    'projectCount',
    'spaceCount',
    'intentCount',
    'inFlightCount',
    'unassignedProjectCount',
    'orgs',
  ],
  IntentFacets: ['orgs', 'projects', 'spaces', 'statuses', 'scopes', 'harnesses'],
  SearchHit: ['kind', 'key', 'label'],
} as const satisfies {
  OrgSummary: readonly (keyof OrgSummary)[];
  ProjectSummary: readonly (keyof ProjectSummary)[];
  ProjectDetail: readonly (keyof ProjectDetail)[];
  SpaceSummary: readonly (keyof SpaceSummary)[];
  SpaceDetail: readonly (keyof SpaceDetail)[];
  IntentSummary: readonly (keyof IntentSummary)[];
  DashboardCounts: readonly (keyof DashboardCounts)[];
  IntentFacets: readonly (keyof IntentFacets)[];
  SearchHit: readonly (keyof SearchHit)[];
};
