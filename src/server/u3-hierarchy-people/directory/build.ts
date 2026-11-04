// U3 hierarchy (W11; BR16.1, BR16.2, BR16.6, BR16.7, BR17.1, BR21, BR22, NFR1.24, NFR1.31,
// NFR6.28, NFR8.3). Extends the base hierarchy U1 built into the snapshot (base.ts, moved
// from U1's org-directory): U1's projects, teams and intents stay as they are; U3 re-maps
// each project to its organization:
//   repositories = the repos.json bundle's addresses, else the workspace remote (BR17.1)
//   automatic organization = the (host, owner) every normalized address shares, else
//     unassigned: no-remote (no address) or mixed-orgs (two or more owners) (BR16.1)
//   an administrator assignment wins over the automatic organization (BR16.2)
// buildDirectory is synchronous and pure (no await): the caller snapshots the inputs first,
// so a save finishing meanwhile can never end up under a newer cache key (NFR6.23).
// Everything is one pass over the snapshot (O(intents)); the result is frozen.
import {
  ADMIN_ORG_PREFIX,
  INTENT_STATUS_FILTERS,
  UNASSIGNED_ORG_KEY,
  toStatusGroup,
  type DataMode,
  type FacetOption,
  type IntentDetail,
  type IntentFacets,
  type IntentStatusFilter,
  type IntentSummary,
  type OrgKind,
  type OrgSummary,
  type ProjectDetail,
  type ProjectSource,
  type SpaceSummary,
  type StatusGroup,
  type UnassignedReason,
} from '../../../shared/contracts/index.ts';
import type { WorkspaceRecord } from '../../record-reader/index.ts';
import type { Snapshot } from '../../snapshot/index.ts';
import { normalizeRemote } from '../../source-registry/normalize.ts';
import type { StoredAssignment } from './assignments.ts';
import { orgOf, UNASSIGNED_DISPLAY_NAME } from './base.ts';
import { compareNames, nfkcLower } from './text.ts';

/** BR16.6 suffix of administrator organizations whose name is shared. */
export const ADMIN_SUFFIX = '관리자';

export type DirectoryProject = Omit<ProjectDetail, 'spaces'>;

export interface DirectoryIntent {
  readonly detail: IntentDetail;
  readonly summary: IntentSummary;
  readonly group: StatusGroup;
  /** Start date in this computer's time zone (YYYY-MM-DD), null without a start (NFR8.3). */
  readonly localDate: string | null;
}

/** One search target with its normalized fields (NFR2.19: matched with includes only). */
export interface SearchItem {
  readonly key: string;
  readonly label: string;
  readonly fields: readonly string[];
  readonly context?: string;
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
}

export interface DirectoryCounts {
  readonly orgCount: number;
  readonly projectCount: number;
  readonly spaceCount: number;
  readonly intentCount: number;
  readonly inFlightCount: number;
  readonly unassignedProjectCount: number;
}

export interface InvariantCheck {
  readonly ok: boolean;
  readonly intents: number;
  readonly intentSum: number;
  readonly projects: number;
  readonly projectSum: number;
}

export interface DirectoryIndex {
  readonly snapshotId: string;
  readonly dataMode: DataMode;
  /** Display-name order, unassigned last (only organizations with projects). */
  readonly orgs: readonly OrgSummary[];
  readonly projects: readonly DirectoryProject[];
  readonly spaces: readonly SpaceSummary[];
  /** BR4.6 order (the snapshot's). */
  readonly intents: readonly DirectoryIntent[];
  readonly orgByKey: ReadonlyMap<string, OrgSummary>;
  readonly projectByKey: ReadonlyMap<string, DirectoryProject>;
  readonly spaceByKey: ReadonlyMap<string, SpaceSummary>;
  readonly intentByKey: ReadonlyMap<string, DirectoryIntent>;
  readonly projectsByOrg: ReadonlyMap<string, readonly DirectoryProject[]>;
  readonly spacesByProject: ReadonlyMap<string, readonly SpaceSummary[]>;
  readonly intentsByOrg: ReadonlyMap<string, readonly DirectoryIntent[]>;
  readonly intentsByProject: ReadonlyMap<string, readonly DirectoryIntent[]>;
  readonly intentsBySpace: ReadonlyMap<string, readonly DirectoryIntent[]>;
  readonly counts: DirectoryCounts;
  readonly facets: IntentFacets;
  readonly search: {
    readonly org: readonly SearchItem[];
    readonly project: readonly SearchItem[];
    readonly space: readonly SearchItem[];
    readonly intent: readonly SearchItem[];
  };
  readonly invariant: InvariantCheck;
}

export interface BuildOptions {
  /** IANA time zone for start dates; default this computer's (NFR8.3). */
  readonly timeZone?: string;
  /** Receives the directory-invariant-failed line (NFR6.30). */
  readonly logger?: { error(obj: object, msg: string): void };
}

export const systemTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** YYYY-MM-DD of an instant in a time zone (en-CA formats dates that way). */
export function localDateFormatter(timeZone: string): (iso: string | null) => string | null {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return (iso) => {
    if (iso === null) return null;
    const time = Date.parse(iso);
    return Number.isNaN(time) ? null : format.format(time);
  };
}

interface AutoOrg {
  readonly org: { orgKey: string; host: string; name: string } | null;
  readonly reason: UnassignedReason | null;
  readonly repositories: string[];
}

/** host/owner of a normalized address that has a repository below its owner. */
function ownerOf(normalized: string): { orgKey: string; host: string; name: string } | null {
  const [host, owner, ...rest] = normalized.split('/');
  if (!host || !owner || rest.length === 0) return null;
  return { orgKey: `${host}/${owner.toLowerCase()}`, host, name: owner };
}

/** BR16.1 / BR17.1: the automatic organization of a project. */
export function autoOrgOf(projectKey: string, workspace: WorkspaceRecord | undefined): AutoOrg {
  if (workspace === undefined) {
    // Snapshots built without workspace records (U1 tests): U1's rule on the project key.
    const u1 = orgOf(projectKey);
    const repositories = u1.orgKey === UNASSIGNED_ORG_KEY ? [] : [projectKey];
    return u1.host === null
      ? { org: null, reason: 'no-remote', repositories }
      : { org: { orgKey: u1.orgKey, host: u1.host, name: u1.name }, reason: null, repositories };
  }
  const addresses =
    workspace.repositories && workspace.repositories.length > 0
      ? workspace.repositories
      : workspace.remote !== null
        ? [workspace.remote]
        : [];
  const repositories: string[] = [];
  const owners = new Map<string, { orgKey: string; host: string; name: string }>();
  for (const address of addresses) {
    const normalized = normalizeRemote(address);
    if (normalized === null) continue;
    repositories.push(normalized);
    const owner = ownerOf(normalized);
    if (owner && !owners.has(owner.orgKey)) owners.set(owner.orgKey, owner);
  }
  if (owners.size === 0) return { org: null, reason: 'no-remote', repositories };
  if (owners.size > 1) return { org: null, reason: 'mixed-orgs', repositories };
  return { org: [...owners.values()][0] ?? null, reason: null, repositories };
}

interface MutableOrg {
  orgKey: string;
  kind: OrgKind;
  name: string;
  host: string | null;
  projectCount: number;
  intentCount: number;
}

const kindOfKey = (orgKey: string): OrgKind =>
  orgKey === UNASSIGNED_ORG_KEY
    ? 'unassigned'
    : orgKey.startsWith(ADMIN_ORG_PREFIX)
      ? 'admin'
      : 'auto';

/** Names saved with the earliest assignment of each organization key (BR16.3). */
function assignedNames(assignments: readonly StoredAssignment[]): Map<string, StoredAssignment> {
  const first = new Map<string, StoredAssignment>();
  for (const a of assignments) {
    const known = first.get(a.orgKey);
    if (!known || a.assignedAt < known.assignedAt) first.set(a.orgKey, a);
  }
  return first;
}

/** BR16.6: suffix every organization of a group whose normalized names collide. */
function displayNames(orgs: readonly MutableOrg[]): Map<string, string> {
  const groups = new Map<string, MutableOrg[]>();
  for (const org of orgs) {
    if (org.kind === 'unassigned') continue;
    const key = nfkcLower(org.name);
    groups.set(key, [...(groups.get(key) ?? []), org]);
  }
  const names = new Map<string, string>();
  for (const group of groups.values()) {
    for (const org of group) {
      if (group.length === 1) names.set(org.orgKey, org.name);
      else if (org.kind === 'admin') names.set(org.orgKey, `${org.name} (${ADMIN_SUFFIX})`);
      else names.set(org.orgKey, `${org.name} (${org.host ?? ''})`);
    }
  }
  return names;
}

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function sourcesByProject(snapshot: Snapshot): Map<string, ProjectSource[]> {
  const out = new Map<string, ProjectSource[]>();
  for (const s of snapshot.sources) {
    if (s.status !== 'ok' || s.projectKey === null || s.role === null) continue;
    pushTo(out, s.projectKey, { sourceId: s.sourceId, kind: s.kind, role: s.role });
  }
  return out;
}

const STATUS_FILTER_OF: Readonly<Record<StatusGroup, IntentStatusFilter>> = {
  'in-progress': 'in-flight',
  complete: 'complete',
  archived: 'archived',
  other: 'other',
};

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    if (value instanceof Map) {
      for (const v of value.values()) deepFreeze(v);
    } else {
      for (const child of Object.values(value as object)) deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

interface ProjectMapping {
  readonly projects: DirectoryProject[];
  readonly orgOfProject: Map<string, string>;
  readonly orgs: Map<string, MutableOrg>;
}

/** Steps 2-4 of W11: repositories, automatic organization, assignment, organization table. */
function mapProjects(snapshot: Snapshot, assignments: readonly StoredAssignment[]): ProjectMapping {
  const workspaces = new Map(snapshot.workspaces.map((w) => [w.projectKey, w]));
  const assigned = new Map(assignments.map((a) => [a.projectKey, a]));
  const firstNames = assignedNames(assignments);
  const sources = sourcesByProject(snapshot);
  const orgs = new Map<string, MutableOrg>();
  const orgOfProject = new Map<string, string>();
  const projects: DirectoryProject[] = [];
  for (const p of snapshot.projects) {
    const auto = autoOrgOf(p.projectKey, workspaces.get(p.projectKey));
    const autoOrgKey = auto.org?.orgKey ?? UNASSIGNED_ORG_KEY;
    const assignment = assigned.get(p.projectKey);
    const admin = assignment && assignment.orgKey !== UNASSIGNED_ORG_KEY ? assignment : undefined;
    const orgKey = admin?.orgKey ?? autoOrgKey;
    if (!orgs.has(orgKey)) {
      const kind = kindOfKey(orgKey);
      const fromAuto = auto.org !== null && auto.org.orgKey === orgKey ? auto.org : null;
      orgs.set(orgKey, {
        orgKey,
        kind,
        name:
          kind === 'unassigned'
            ? UNASSIGNED_ORG_KEY
            : (fromAuto?.name ?? firstNames.get(orgKey)?.orgName ?? orgKey),
        host: kind === 'auto' ? (fromAuto?.host ?? orgKey.split('/')[0] ?? null) : null,
        projectCount: 0,
        intentCount: 0,
      });
    }
    const org = orgs.get(orgKey)!;
    org.projectCount += 1;
    org.intentCount += p.intentCount;
    orgOfProject.set(p.projectKey, orgKey);
    projects.push({
      ...p,
      orgKey,
      orgSource: admin ? 'admin' : 'auto',
      autoOrgKey,
      unassignedReason: auto.reason,
      repositories: auto.repositories,
      sources: sources.get(p.projectKey) ?? [],
      orgName: '',
    });
  }
  return { projects, orgOfProject, orgs };
}

function sortOrgs(orgs: Iterable<MutableOrg>, names: Map<string, string>): OrgSummary[] {
  return [...orgs]
    .map((o): OrgSummary => ({
      orgKey: o.orgKey,
      name: o.name,
      host: o.host,
      isUnassigned: o.kind === 'unassigned',
      projectCount: o.projectCount,
      intentCount: o.intentCount,
      displayName:
        o.kind === 'unassigned' ? UNASSIGNED_DISPLAY_NAME : (names.get(o.orgKey) ?? o.name),
      kind: o.kind,
    }))
    .sort((a, b) =>
      a.isUnassigned !== b.isUnassigned
        ? a.isUnassigned
          ? 1
          : -1
        : compareNames(a.displayName, b.displayName),
    );
}

const facetOrder = <T extends FacetOption>(a: T, b: T): number => compareNames(a.label, b.label);
const searchOrder = (a: SearchItem, b: SearchItem): number => compareNames(a.label, b.label);
const sortedValues = (values: Iterable<string>): string[] =>
  [...new Set(values)].filter((v) => v !== '').sort(compareNames);

export function buildDirectory(
  snapshot: Snapshot,
  assignments: readonly StoredAssignment[],
  options: BuildOptions = {},
): DirectoryIndex {
  const mapped = mapProjects(snapshot, assignments);
  const orgs = sortOrgs(mapped.orgs.values(), displayNames([...mapped.orgs.values()]));
  const orgByKey = new Map(orgs.map((o) => [o.orgKey, o]));
  const orgLabel = (orgKey: string | undefined): string =>
    (orgKey !== undefined ? orgByKey.get(orgKey)?.displayName : undefined) ?? '';
  const intentOrgName = (orgKey: string): string =>
    orgKey === UNASSIGNED_ORG_KEY ? UNASSIGNED_ORG_KEY : orgLabel(orgKey);

  const projects = mapped.projects.map((p) => ({ ...p, orgName: orgLabel(p.orgKey) }));
  const projectByKey = new Map(projects.map((p) => [p.projectKey, p]));
  const projectsByOrg = new Map<string, DirectoryProject[]>();
  for (const p of projects) pushTo(projectsByOrg, p.orgKey, p);

  const spaces = snapshot.spaces.map((s): SpaceSummary => ({
    ...s,
    orgKey: mapped.orgOfProject.get(s.projectKey) ?? s.orgKey,
  }));
  const spaceByKey = new Map(spaces.map((s) => [s.spaceKey, s]));
  const spacesByProject = new Map<string, SpaceSummary[]>();
  for (const s of spaces) pushTo(spacesByProject, s.projectKey, s);

  const localDate = localDateFormatter(options.timeZone ?? systemTimeZone());
  const intents: DirectoryIntent[] = [];
  const intentsByOrg = new Map<string, DirectoryIntent[]>();
  const intentsByProject = new Map<string, DirectoryIntent[]>();
  const intentsBySpace = new Map<string, DirectoryIntent[]>();
  let inFlight = 0;
  for (const base of snapshot.intents) {
    const orgKey = mapped.orgOfProject.get(base.projectKey) ?? base.orgKey;
    const detail: IntentDetail = { ...base, orgKey, orgName: intentOrgName(orgKey) };
    const { phaseProgress: _phases, ...summary } = detail;
    const entry: DirectoryIntent = {
      detail,
      summary,
      group: toStatusGroup(detail.status),
      localDate: localDate(detail.startedAt),
    };
    if (entry.group === 'in-progress') inFlight += 1;
    intents.push(entry);
    pushTo(intentsByOrg, orgKey, entry);
    pushTo(intentsByProject, detail.projectKey, entry);
    pushTo(intentsBySpace, detail.spaceKey, entry);
  }

  const unassigned = orgByKey.get(UNASSIGNED_ORG_KEY);
  const invariant: InvariantCheck = {
    intents: intents.length,
    intentSum: orgs.reduce((n, o) => n + o.intentCount, 0),
    projects: projects.length,
    projectSum: orgs.reduce((n, o) => n + o.projectCount, 0),
    ok: false,
  };
  const checked = {
    ...invariant,
    ok: invariant.intents === invariant.intentSum && invariant.projects === invariant.projectSum,
  };
  if (!checked.ok) {
    const { ok: _ok, ...counts } = checked;
    options.logger?.error(
      { event: 'directory-invariant-failed', ...counts },
      'organization totals do not add up',
    );
  }

  const groupsPresent = new Set(intents.map((i) => i.group));
  const facets: IntentFacets = {
    orgs: orgs.map((o) => ({ value: o.orgKey, label: o.displayName })),
    projects: projects
      .map((p) => ({ value: p.projectKey, label: p.name, context: p.orgName }))
      .sort(facetOrder),
    spaces: spaces
      .map((s) => ({ value: s.spaceKey, label: s.name, context: s.projectName }))
      .sort(facetOrder),
    statuses: INTENT_STATUS_FILTERS.filter((f) =>
      [...groupsPresent].some((g) => STATUS_FILTER_OF[g] === f),
    ),
    scopes: sortedValues(intents.map((i) => i.detail.scope)),
    harnesses: sortedValues(intents.map((i) => i.detail.harness)),
  };

  const search = {
    org: orgs
      .filter((o) => !o.isUnassigned)
      .map((o): SearchItem => ({
        key: o.orgKey,
        label: o.displayName,
        fields: [nfkcLower(o.displayName), nfkcLower(o.orgKey)],
        orgKey: o.orgKey,
      }))
      .sort(searchOrder),
    project: projects
      .map((p): SearchItem => ({
        key: p.projectKey,
        label: p.name,
        fields: [nfkcLower(p.name), nfkcLower(p.projectKey)],
        context: p.orgName,
        orgKey: p.orgKey,
        projectKey: p.projectKey,
      }))
      .sort(searchOrder),
    space: spaces
      .map((s): SearchItem => ({
        key: s.spaceKey,
        label: s.name,
        fields: [nfkcLower(s.name)],
        context: `${orgLabel(s.orgKey)} › ${s.projectName}`,
        orgKey: s.orgKey,
        projectKey: s.projectKey,
        spaceKey: s.spaceKey,
      }))
      .sort(searchOrder),
    intent: intents
      .map(({ detail: i }): SearchItem => ({
        key: i.intentKey,
        label: i.label,
        fields: [nfkcLower(i.label), nfkcLower(i.intentKey.slice(i.spaceKey.length + 1))],
        context: `${orgLabel(i.orgKey)} › ${i.projectName} › ${i.spaceName}`,
        orgKey: i.orgKey,
        projectKey: i.projectKey,
        spaceKey: i.spaceKey,
      }))
      .sort(searchOrder),
  };

  return deepFreeze({
    snapshotId: snapshot.snapshotId,
    dataMode: snapshot.dataMode,
    orgs,
    projects,
    spaces,
    intents,
    orgByKey,
    projectByKey,
    spaceByKey,
    intentByKey: new Map(intents.map((i) => [i.detail.intentKey, i])),
    projectsByOrg,
    spacesByProject,
    intentsByOrg,
    intentsByProject,
    intentsBySpace,
    counts: {
      orgCount: orgs.filter((o) => !o.isUnassigned).length,
      projectCount: projects.length,
      spaceCount: spaces.length,
      intentCount: intents.length,
      inFlightCount: inFlight,
      unassignedProjectCount: unassigned?.projectCount ?? 0,
    },
    facets,
    search,
    invariant: checked,
  });
}
