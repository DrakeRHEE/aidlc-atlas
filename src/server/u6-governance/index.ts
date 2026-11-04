// U6 governance: the one door other units use (BR53.1, NFR11.8 - ESLint lets U7 and U8 import
// this file only). It holds the plugin catalog store and one judgement cache slot.
//
// Cache (reliability-design.md NFR6.51, scalability-design.md NFR1.58): key
// `${snapshotId}|${catalog updatedAt ?? 'base'}|${snapshot dataMode}`. The slot keeps the state
// and reason codes of every project x entry x harness line in two Uint8Arrays (plus the
// install note), a small Map of matched keys, the current versions and the document index. A
// new key replaces the slot whole (one strong reference), so nothing old stays referenced.
// Organization names and order come from U3's C11 listProjects() on every request, so an
// organization assignment never needs a rebuild.
//
// Request order (like U4 and U5 index.ts): take the snapshot and the mode's catalog mirror,
// await listProjects(), check the snapshotId again; if it changed start over, at most 5 times,
// then 409 READ_IN_PROGRESS. A build for a key is shared by the requests that arrive while it
// is in progress (one Promise per key), so concurrent first requests build once.
// The clock is read here only; the rules/ folder gets `now` as a value (NFR8.6).
import {
  PLUGIN_STATE_INDEX,
  PLUGIN_STATES,
  PLUGIN_STATUS_PAGE_SIZE,
  REASON_CODES,
  STATE_CODES,
  UNKNOWN_REASONS,
  type CatalogEntry,
  type CatalogMetaExtra,
  type CatalogView,
  type DataMode,
  type HarnessVersion,
  type IntentVersionEstimate,
  type PluginCell,
  type PluginCellLine,
  type PluginStatusPage,
  type PluginStatusRow,
  type ReferenceDocument,
  type UnknownReason,
  type VersionGroup,
} from '../../shared/contracts/index.ts';
import type { AppSettings } from '../app-settings/index.ts';
import { secretValues } from '../app-settings/index.ts';
import { HttpError } from '../http/errors.ts';
import type { IntentRecord } from '../record-reader/index.ts';
import type { Snapshot, SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery, ProjectListing } from '../u3-hierarchy-people/directory.ts';
import { CatalogStore, type CatalogMirror, type SaveInput } from './catalog/store.ts';
import {
  buildDocumentIndex,
  filterDocuments,
  type DocumentIndex,
  type DocumentSpace,
} from './rules/documents.ts';
import type { KeyMatch } from './rules/match.ts';
import { chooseRepresentatives, type CloneRecord } from './rules/representative.ts';
import {
  harnessLines,
  judgeCell,
  summarizeRow,
  type HarnessLine,
  type StatusEntry,
} from './rules/status.ts';
import { compareNames, byCodeUnit, nfkcLower } from './rules/text.ts';
import {
  currentVersions,
  estimateVersion,
  intentTimes,
  newestByHarness,
  versionGroups,
  withNewest,
} from './rules/versions.ts';

export { CATALOG_SECTIONS } from './catalog/store.ts';

const MAX_ATTEMPTS = 5;
/** NFR6.55: a judgement build slower than this logs a warn line. */
export const SLOW_BUILD_MS = 500;

/** The pino methods U6 uses (the U1 logger in the app, a memory stream in tests). */
export interface GovernanceLogger {
  debug(obj: object, msg: string): void;
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

export type GovernanceSettings = Pick<
  AppSettings,
  'readParsedSection' | 'updateSection' | 'getSettings' | 'listSources'
>;

export interface GovernanceOptions {
  readonly store: SnapshotStore;
  readonly settings: GovernanceSettings;
  readonly directory: Pick<DirectoryQuery, 'listProjects'>;
  readonly logger?: GovernanceLogger;
  /** Where token variable values are looked up (secretValues); default process.env. */
  readonly env?: NodeJS.ProcessEnv;
  /** The app root (holds demo/plugin-catalog.json). */
  readonly appRoot: string;
  /** Current instant for intents in progress (tests); default the system clock. */
  readonly now?: () => number;
  /** Build-time limit for the slow line (tests); default 500 ms. */
  readonly slowMs?: number;
  /** Clock of the catalog's updatedAt (tests). */
  readonly catalogNow?: () => Date;
}

interface JudgedProject {
  readonly projectKey: string;
  readonly lines: readonly HarnessLine[];
  /** Offset of the project's first cell line in the code arrays. */
  readonly base: number;
  readonly summary: PluginStatusRow['summary'];
  readonly versions: readonly HarnessVersion[];
}

interface JudgedIntent {
  readonly record: IntentRecord;
  readonly spaceKey: string;
  readonly harnesses: Snapshot['workspaces'][number]['harnesses'];
}

/** One cache slot (see the file comment). */
export interface Judgement {
  readonly key: string;
  readonly snapshotId: string;
  readonly mode: DataMode;
  /** Columns: catalog entries in name order. */
  readonly entries: readonly CatalogEntry[];
  readonly entryIndex: ReadonlyMap<string, number>;
  readonly projects: ReadonlyMap<string, JudgedProject>;
  /** Index into PLUGIN_STATES per cell line. */
  readonly states: Uint8Array;
  /** 0 = none, else 1 + index into UNKNOWN_REASONS. */
  readonly reasons: Uint8Array;
  /** 0 = null, 1 = false, 2 = true. */
  readonly installed: Uint8Array;
  /** Matched keys of enabled and installed-disabled cell lines. */
  readonly matches: ReadonlyMap<number, KeyMatch>;
  readonly unknownByReason: Readonly<Record<UnknownReason, number>>;
  readonly lineCount: number;
  readonly documents: DocumentIndex;
  readonly intents: ReadonlyMap<string, JudgedIntent>;
  readonly newest: ReadonlyMap<string, string>;
}

/** One consistent view: the snapshot, the catalog mirror, the C11 projects and the slot. */
export interface GovernanceView {
  readonly snapshot: Snapshot;
  readonly mirror: CatalogMirror;
  readonly projects: readonly ProjectListing[];
  readonly judgement: Judgement;
}

export interface StatusQuery {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly page?: number | undefined;
}

export interface StatusAnswer {
  readonly data: PluginStatusPage;
  readonly page: { readonly page: number; readonly pageSize: number; readonly totalRows: number };
  readonly unknownByReason: Readonly<Record<UnknownReason, number>>;
  readonly snapshot: Snapshot;
}

const notFound = (): HttpError => new HttpError(404, 'NOT_FOUND');

const emptyReasons = (): Record<UnknownReason, number> =>
  Object.fromEntries(UNKNOWN_REASONS.map((r) => [r, 0])) as Record<UnknownReason, number>;

/** Clone records of a project: every source of the listing that has a workspace record. */
function clonesOf(
  listing: ProjectListing,
  workspaces: ReadonlyMap<string, Snapshot['workspaces'][number]>,
): CloneRecord[] {
  const clones: CloneRecord[] = [];
  for (const source of listing.sources) {
    const ws = workspaces.get(source.sourceId);
    if (ws)
      clones.push({ sourceId: ws.sourceId, kind: source.kind, harnesses: ws.harnesses ?? [] });
  }
  return clones;
}

function documentSpaces(snapshot: Snapshot): DocumentSpace[] {
  const out: DocumentSpace[] = [];
  for (const ws of snapshot.workspaces) {
    const projectName = snapshot.index.projectByKey[ws.projectKey]?.name ?? ws.folderName;
    for (const space of ws.spaces) {
      const spaceKey = `${ws.projectKey}/${space.name}`;
      out.push({
        spaceKey,
        spaceName: space.name,
        projectKey: ws.projectKey,
        projectName,
        documents: space.documents ?? [],
        intents: space.intents.map((i) => ({
          uuid: i.uuid,
          intentKey: `${spaceKey}/${i.dirName}`,
          label: i.slug,
        })),
      });
    }
  }
  return out;
}

function intentIndex(snapshot: Snapshot): Map<string, JudgedIntent> {
  const out = new Map<string, JudgedIntent>();
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      const spaceKey = `${ws.projectKey}/${space.name}`;
      for (const record of space.intents) {
        out.set(`${spaceKey}/${record.dirName}`, { record, spaceKey, harnesses: ws.harnesses });
      }
    }
  }
  return out;
}

/** The synchronous build of one slot (pure apart from the counts it returns). */
export function buildJudgement(
  snapshot: Snapshot,
  mirror: CatalogMirror,
  listings: readonly ProjectListing[],
  key: string,
): Judgement {
  const entries = [...mirror.entries].sort(
    (a, b) => compareNames(a.name, b.name) || byCodeUnit(a.catalogId, b.catalogId),
  );
  const statusEntries: StatusEntry[] = entries.map((e) => ({
    ...e,
    normalizedName: nfkcLower(e.name),
  }));
  const issueKeys = new Set(snapshot.issues.map((i) => `${i.sourceId}\u0000${i.filePath}`));
  const isUnreadable = (sourceId: string, filePath: string): boolean =>
    issueKeys.has(`${sourceId}\u0000${filePath}`);
  const workspaces = new Map(snapshot.workspaces.map((w) => [w.sourceId, w]));

  const prepared = listings.map((listing) => {
    const choices = chooseRepresentatives(clonesOf(listing, workspaces));
    return { listing, choices, lines: harnessLines(choices, isUnreadable) };
  });
  const lineCount = prepared.reduce((n, p) => n + p.lines.length * entries.length, 0);
  const states = new Uint8Array(lineCount);
  const reasons = new Uint8Array(lineCount);
  const installed = new Uint8Array(lineCount);
  const matches = new Map<number, KeyMatch>();
  const unknownByReason = emptyReasons();
  const versionLines = prepared.map((p) =>
    currentVersions(p.listing.projectKey, p.choices, isUnreadable),
  );
  const newest = newestByHarness(versionLines.flat());

  const projects = new Map<string, JudgedProject>();
  let offset = 0;
  prepared.forEach((p, index) => {
    const base = offset;
    const width = p.lines.length;
    statusEntries.forEach((entry, e) => {
      p.lines.forEach((line, l) => {
        const at = base + e * width + l;
        const cell = judgeCell(entry, line);
        states[at] = PLUGIN_STATE_INDEX[cell.state];
        if (cell.reason !== null) {
          reasons[at] = UNKNOWN_REASONS.indexOf(cell.reason) + 1;
          unknownByReason[cell.reason] += 1;
        }
        installed[at] = cell.installedHere === null ? 0 : cell.installedHere ? 2 : 1;
        if (cell.match) matches.set(at, cell.match);
      });
    });
    offset += width * entries.length;
    const summary = summarizeRow(statusEntries, p.lines, (e, l) => {
      return PLUGIN_STATES[states[base + e * width + l] ?? 0]!;
    });
    projects.set(p.listing.projectKey, {
      projectKey: p.listing.projectKey,
      lines: p.lines,
      base,
      summary,
      versions: (versionLines[index] ?? []).map((line) => withNewest(line, newest)),
    });
  });

  return {
    key,
    snapshotId: snapshot.snapshotId,
    mode: snapshot.dataMode,
    entries,
    entryIndex: new Map(entries.map((e, i) => [e.catalogId, i])),
    projects,
    states,
    reasons,
    installed,
    matches,
    unknownByReason,
    lineCount,
    documents: buildDocumentIndex(documentSpaces(snapshot)),
    intents: intentIndex(snapshot),
    newest,
  };
}

const installedOf = (code: number | undefined): boolean | null =>
  code === 2 ? true : code === 1 ? false : null;

export class Governance {
  readonly catalog: CatalogStore;
  private slot: Judgement | null = null;
  private pending: { key: string; promise: Promise<GovernanceView | null> } | null = null;
  private readonly options: GovernanceOptions;
  /** How many judgements were built (cache tests). */
  builds = 0;

  constructor(options: GovernanceOptions) {
    this.options = options;
    this.catalog = new CatalogStore({
      settings: options.settings,
      snapshots: options.store,
      appRoot: options.appRoot,
      ...(options.catalogNow ? { now: options.catalogNow } : {}),
    });
  }

  /** The cached judgement, if any (memory tests hold it through a WeakRef). */
  get cachedJudgement(): Judgement | null {
    return this.slot;
  }

  /** NFR2.35: token values of the registered sources and every AIDLC_ATLAS_* variable. */
  secrets(): string[] {
    return secretValues(
      this.options.settings.listSources().map((s) => s.tokenEnvVar),
      this.options.env ?? process.env,
    );
  }

  private build(
    snapshot: Snapshot,
    mirror: CatalogMirror,
    listings: readonly ProjectListing[],
    key: string,
  ) {
    const started = performance.now();
    const judgement = buildJudgement(snapshot, mirror, listings, key);
    const ms = Math.round(performance.now() - started);
    this.builds += 1;
    // The old slot is dropped whole (NFR1.58).
    this.slot = judgement;
    const unknownLines = Object.values(judgement.unknownByReason).reduce((n, c) => n + c, 0);
    // NFR6.55, NFR2.36: counts and time only.
    const line = {
      projects: judgement.projects.size,
      entries: judgement.entries.length,
      lines: judgement.lineCount,
      unknownLines,
      ms,
    };
    if (ms > (this.options.slowMs ?? SLOW_BUILD_MS)) {
      this.options.logger?.warn({ event: 'plugin-status-slow', ...line }, 'plugin-status-slow');
    } else {
      this.options.logger?.debug({ event: 'plugin-status-built', ...line }, 'plugin-status-built');
    }
    return judgement;
  }

  private viewFor(
    key: string,
    snapshot: Snapshot,
    mirror: CatalogMirror,
  ): Promise<GovernanceView | null> {
    const { store, directory } = this.options;
    const slot = this.slot;
    if (slot && slot.key === key) {
      return directory
        .listProjects()
        .then((projects) =>
          store.get().snapshotId === snapshot.snapshotId
            ? { snapshot, mirror, projects, judgement: slot }
            : null,
        );
    }
    if (this.pending?.key !== key) {
      const promise = directory.listProjects().then((projects) => {
        // From here to the return there is no await.
        if (store.get().snapshotId !== snapshot.snapshotId) return null;
        const judgement =
          this.slot?.key === key ? this.slot : this.build(snapshot, mirror, projects, key);
        return { snapshot, mirror, projects, judgement };
      });
      const pending = { key, promise };
      this.pending = pending;
      const clear = (): void => {
        if (this.pending === pending) this.pending = null;
      };
      promise.then(clear, clear);
    }
    return this.pending!.promise;
  }

  /** The request order of the file comment. Use the view without awaiting first. */
  async view(): Promise<GovernanceView> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      await this.catalog.ensure(this.options.store.get().dataMode);
      const snapshot = this.options.store.get();
      const mirror = this.catalog.peek(snapshot.dataMode);
      if (!mirror) continue;
      const key = `${snapshot.snapshotId}|${mirror.updatedAt ?? 'base'}|${snapshot.dataMode}`;
      const view = await this.viewFor(key, snapshot, mirror);
      if (view) return view;
    }
    throw new HttpError(409, 'READ_IN_PROGRESS');
  }

  /** GET /catalog: the mode's catalog in name order (BR44.2). */
  async catalogView(): Promise<{ snapshot: Snapshot; view: CatalogView; extra: CatalogMetaExtra }> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const snapshot = this.options.store.get();
      const { view, extra } = await this.catalog.view(snapshot.dataMode);
      if (this.options.store.get().snapshotId !== snapshot.snapshotId) continue;
      const entries = [...view.entries].sort(
        (a, b) => compareNames(a.name, b.name) || byCodeUnit(a.catalogId, b.catalogId),
      );
      return { snapshot, view: { ...view, entries }, extra };
    }
    throw new HttpError(409, 'READ_IN_PROGRESS');
  }

  /** POST /catalog. */
  createEntry(entry: unknown, baseUpdatedAt: string | null): Promise<CatalogEntry> {
    return this.catalog.create(this.saveInput(entry, baseUpdatedAt));
  }

  /** PUT /catalog/{catalogId}. */
  updateEntry(
    catalogId: string,
    entry: unknown,
    baseUpdatedAt: string | null,
  ): Promise<CatalogEntry> {
    return this.catalog.update(catalogId, this.saveInput(entry, baseUpdatedAt));
  }

  /** DELETE /catalog/{catalogId}. */
  removeEntry(catalogId: string, baseUpdatedAt: string | null): Promise<void> {
    return this.catalog.remove(catalogId, baseUpdatedAt);
  }

  /** DELETE /catalog?scope=demo-section. */
  resetDemoCatalog(): Promise<void> {
    return this.catalog.resetDemo();
  }

  private saveInput(entry: unknown, baseUpdatedAt: string | null): SaveInput {
    return { entry, baseUpdatedAt, secrets: this.secrets() };
  }

  /** The mode a save writes to (the snapshot's; the catalog-saved log line). */
  writeTarget(): DataMode {
    return this.options.store.get().dataMode;
  }

  /** Entries of the current mode's catalog (the catalog-saved log line). */
  entryCount(): number {
    return this.catalog.peek(this.options.store.get().dataMode)?.entries.length ?? 0;
  }

  /** GET /plugin-status (BR47.1): rows of projects by organization then name, 50 per page. */
  async statusPage(query: StatusQuery): Promise<StatusAnswer> {
    const { snapshot, projects, judgement } = await this.view();
    if (query.orgKey !== undefined && !projects.some((p) => p.orgKey === query.orgKey)) {
      throw notFound();
    }
    if (query.projectKey !== undefined && !judgement.projects.has(query.projectKey)) {
      throw notFound();
    }
    const rows = projects
      .filter(
        (p) =>
          judgement.projects.has(p.projectKey) &&
          (query.orgKey === undefined || p.orgKey === query.orgKey) &&
          (query.projectKey === undefined || p.projectKey === query.projectKey),
      )
      .sort(
        (a, b) =>
          compareNames(a.orgName, b.orgName) ||
          compareNames(a.label, b.label) ||
          byCodeUnit(a.projectKey, b.projectKey),
      );
    const page = query.page ?? 1;
    const slice = rows.slice((page - 1) * PLUGIN_STATUS_PAGE_SIZE, page * PLUGIN_STATUS_PAGE_SIZE);
    return {
      data: {
        entries: judgement.entries.map((e) => ({ catalogId: e.catalogId, name: e.name })),
        rows: slice.map((p) => this.rowOf(judgement, p)),
      },
      page: { page, pageSize: PLUGIN_STATUS_PAGE_SIZE, totalRows: rows.length },
      unknownByReason: judgement.unknownByReason,
      snapshot,
    };
  }

  private rowOf(judgement: Judgement, listing: ProjectListing): PluginStatusRow {
    const project = judgement.projects.get(listing.projectKey)!;
    const width = project.lines.length;
    const cells = judgement.entries.map((_, e) =>
      project.lines.map((line, l): PluginCellLine => {
        const at = project.base + e * width + l;
        const state = PLUGIN_STATES[judgement.states[at] ?? 0]!;
        const reasonCode = judgement.reasons[at] ?? 0;
        const reason = reasonCode > 0 ? UNKNOWN_REASONS[reasonCode - 1]! : null;
        const installed = installedOf(judgement.installed[at]);
        return {
          h: line.harness,
          s: STATE_CODES[state],
          ...(reason !== null ? { r: REASON_CODES[reason] } : {}),
          ...(reason !== null && line.reasonFile !== null ? { f: line.reasonFile } : {}),
          ...(installed !== null ? { i: installed } : {}),
          ...(line.clonesDiffer && state !== 'not-offered' ? { d: true as const } : {}),
        };
      }),
    );
    return {
      projectKey: listing.projectKey,
      label: listing.label,
      orgKey: listing.orgKey,
      orgName: listing.orgName,
      cells,
      summary: project.summary,
    };
  }

  /** GET /plugin-status/cell: the full lines of one cell; null for an unknown key. */
  async cell(
    projectKey: string,
    catalogId: string,
  ): Promise<{ data: PluginCell[]; snapshot: Snapshot } | null> {
    const { snapshot, judgement } = await this.view();
    const project = judgement.projects.get(projectKey);
    const e = judgement.entryIndex.get(catalogId);
    if (!project || e === undefined) return null;
    const width = project.lines.length;
    const data = project.lines.map((line, l): PluginCell => {
      const at = project.base + e * width + l;
      const state = PLUGIN_STATES[judgement.states[at] ?? 0]!;
      const reasonCode = judgement.reasons[at] ?? 0;
      const reason = reasonCode > 0 ? UNKNOWN_REASONS[reasonCode - 1]! : null;
      const match = judgement.matches.get(at) ?? null;
      return {
        projectKey,
        catalogId,
        harness: line.harness,
        state,
        matchedBy: match?.matchedBy ?? null,
        pluginKey: match?.pluginKey ?? null,
        installedHere: installedOf(judgement.installed[at]),
        reason,
        reasonFile: reason !== null ? line.reasonFile : null,
        clonesDiffer: state !== 'not-offered' && line.clonesDiffer,
      };
    });
    return { data, snapshot };
  }

  /** GET /versions/summary (BR48.3). */
  async versionSummary(): Promise<{ data: VersionGroup[]; snapshot: Snapshot }> {
    const { snapshot, projects, judgement } = await this.view();
    const data = versionGroups(
      projects
        .filter((p) => judgement.projects.has(p.projectKey))
        .map((p) => ({
          projectKey: p.projectKey,
          label: p.label,
          orgName: p.orgName,
          versions: judgement.projects.get(p.projectKey)!.versions,
        })),
      judgement.newest,
    );
    return { data, snapshot };
  }

  /** GET /projects/{projectKey}/versions (BR48.1, BR48.2); null for an unknown key. */
  async projectVersions(
    projectKey: string,
  ): Promise<{ data: HarnessVersion[]; snapshot: Snapshot } | null> {
    const { snapshot, judgement } = await this.view();
    const project = judgement.projects.get(projectKey);
    return project ? { data: [...project.versions], snapshot } : null;
  }

  /** GET /intents/{intentKey}/version (BR49.1): one estimate per harness; null when unknown. */
  async intentVersion(
    intentKey: string,
  ): Promise<{ data: IntentVersionEstimate[]; snapshot: Snapshot } | null> {
    const { snapshot, judgement } = await this.view();
    const found = judgement.intents.get(intentKey);
    if (!found) return null;
    const now = this.options.now?.() ?? Date.now();
    const times = intentTimes(
      {
        startedAt: found.record.startedAt,
        status: found.record.status,
        auditTimes: (found.record.auditEntries ?? []).map((a) => a.timestamp),
      },
      now,
    );
    const harnesses = found.harnesses ?? [];
    const data =
      harnesses.length === 0
        ? [
            estimateVersion({
              intentKey,
              harness: 'unknown',
              current: null,
              history: [],
              ...times,
            }),
          ]
        : harnesses.map((h) =>
            estimateVersion({
              intentKey,
              harness: h.harness,
              current: h.stamp?.frameworkVersion ?? null,
              history: h.stampHistory,
              ...times,
            }),
          );
    return { data, snapshot };
  }

  /** GET /documents (BR50.1); null when a given key is unknown. */
  async documents(filter: {
    spaceKey?: string | undefined;
    intentKey?: string | undefined;
  }): Promise<{ data: ReferenceDocument[]; snapshot: Snapshot } | null> {
    const { snapshot, judgement } = await this.view();
    if (
      filter.spaceKey !== undefined &&
      !Object.hasOwn(snapshot.index.spaceByKey, filter.spaceKey)
    ) {
      return null;
    }
    let intent: { intentKey: string; spaceKey: string } | undefined;
    if (filter.intentKey !== undefined) {
      const found = judgement.intents.get(filter.intentKey);
      if (!found) return null;
      intent = { intentKey: filter.intentKey, spaceKey: found.spaceKey };
    }
    return {
      data: filterDocuments(judgement.documents, { spaceKey: filter.spaceKey, intent }),
      snapshot,
    };
  }
}
