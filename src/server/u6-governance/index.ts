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
import { createHash } from 'node:crypto';
import {
  ALL_UNKNOWN_REASONS,
  MAX_PLUGIN_READ_ISSUES,
  PLUGIN_STATE_INDEX,
  PLUGIN_STATES,
  PLUGIN_STATUS_PAGE_SIZE,
  PLUGIN_TYPE_CODES,
  REASON_CODES,
  STATE_CODES,
  UNKNOWN_REASONS,
  type AdoptedPlugin,
  type AidlcAdoption,
  type AidlcAdoptionSummary,
  type AidlcPluginType,
  type CatalogEntry,
  type CatalogMetaExtra,
  type CatalogView,
  type DataMode,
  type HarnessVersion,
  type IntentVersionEstimate,
  type PluginCell,
  type PluginCellLine,
  type PluginFolderRecord,
  type PluginReadIssueView,
  type PluginStatusPage,
  type PluginStatusRow,
  type ReferenceDocument,
  type UnknownReason,
  type UnknownReasonCounts,
  type VersionGroup,
  type VersionMark,
} from '../../shared/contracts/index.ts';
import type { AppSettings } from '../app-settings/index.ts';
import { secretValues } from '../app-settings/index.ts';
import { HttpError } from '../http/errors.ts';
import type { IntentRecord } from '../record-reader/index.ts';
import { RETRY, withStableSnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery, ProjectListing } from '../u3-hierarchy-people/directory.ts';
import {
  adoptionLineOf,
  buildAdoptionCatalog,
  judgeAdoptionCell,
  type AdoptionCatalog,
  type AdoptionEvidence,
  type AdoptionLine,
  type CatalogPlugin,
} from './adoption/judge.ts';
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

/** U16 (C33): 'aidlc-' + the first 12 hex digits of SHA-256(plugin name). */
export const aidlcCatalogId = (name: string): string =>
  `aidlc-${createHash('sha256').update(name).digest('hex').slice(0, 12)}`;

/** U16: per-cell version-mark codes of the adoption arrays (0 = not applicable). */
const MARK_CODES: readonly (VersionMark | null)[] = [null, 'same', 'diff', 'unknown'];
/** U16: per-cell plugin-type codes. */
const TYPE_CODES: readonly AidlcPluginType[] = ['unknown', 'stages', 'overlays', 'both', 'other'];
/** U16: per-cell evidence keys (C33 evidence). */
const EVIDENCE_CODES: readonly AdoptionEvidence[] = [
  'line-unreadable',
  'compose-stamp-missing',
  'harness-no-key',
  'harness-absent-file',
  'harness-plugins-listed',
  'harness-plugins-missing',
];
/** U16: the code of a cell that does not exist at all (FR5.3 row 3). */
const NO_CELL = 255;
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
  readonly unknownByReason: UnknownReasonCounts;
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
  readonly unknownByReason: UnknownReasonCounts;
  /** U16 (C33): plugin read issues; kind=aidlc answers only. */
  readonly readIssues?: readonly PluginReadIssueView[];
  readonly readIssuesTruncated?: boolean;
  readonly snapshot: Snapshot;
}

const notFound = (): HttpError => new HttpError(404, 'NOT_FOUND');

type ReasonCounts = Partial<Record<UnknownReason, number>>;

/**
 * The reason counters of the queryless answer: exactly the four UNKNOWN_REASONS keys, so
 * meta.unknownByReason stays byte-identical after U16 appended record-unreadable (C33).
 */
const emptyReasons = (): ReasonCounts =>
  Object.fromEntries(UNKNOWN_REASONS.map((r) => [r, 0])) as ReasonCounts;

/** U16: the reason counters of a kind=aidlc answer, which can also hold record-unreadable. */
const emptyAidlcReasons = (): ReasonCounts =>
  Object.fromEntries(ALL_UNKNOWN_REASONS.map((r) => [r, 0])) as ReasonCounts;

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
          unknownByReason[cell.reason] = (unknownByReason[cell.reason] ?? 0) + 1;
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

// --------------------------------------------------------------------------------------------
// U16 (C32, C33, C34; nfr-design/performance-design.md review M-1): the AI-DLC plugin adoption
// of one snapshot cache slot, computed at the FIRST aidlc request and kept as separate fields
// beside the slot - the internal-tool arrays above are untouched, so the queryless answer and
// the U8 organization comparison are unaffected (BR127.2 review M4), and the queryless cold
// path never pays for this (NFR1.163). One promise per slot key is shared, so concurrent first
// requests compute once; the slot's whole-discard policy drops these fields with it.
//
// Memory (NFR1.166): the per-cell values are small integer codes in typed arrays and the
// version strings are interned in one table, so 2,000 projects x 50 plugins stay a few MB.
// --------------------------------------------------------------------------------------------

/** One harness line of the adoption answer (the per-line values that are not per cell). */
interface AidlcLineHead {
  readonly harness: string;
  readonly clonesDiffer: boolean;
}

interface AidlcProject {
  readonly projectKey: string;
  readonly orgKey: string;
  readonly lines: readonly AidlcLineHead[];
  /** Offset of the project's first cell line in the code arrays. */
  readonly base: number;
  /** Graph-derived added stages by plugin index (the manifest's are read from the catalog). */
  readonly stages: ReadonlyMap<number, readonly { slug: string; phase: string | null }[]>;
  readonly adoption: AidlcAdoption;
  readonly summary: PluginStatusRow['summary'];
}

/** U16: one computed adoption field set of a snapshot slot. */
export interface AidlcJudgement {
  readonly key: string;
  readonly snapshotId: string;
  /** Columns: the union of catalog names and compose-stamp names, in name order. */
  readonly plugins: readonly string[];
  readonly pluginIndex: ReadonlyMap<string, number>;
  readonly catalogIds: readonly string[];
  readonly catalog: AdoptionCatalog;
  readonly projects: ReadonlyMap<string, AidlcProject>;
  /** PLUGIN_STATE_INDEX per cell line, or NO_CELL. */
  readonly states: Uint8Array;
  readonly marks: Uint8Array;
  readonly types: Uint8Array;
  /** 0 = none, else 1 + index into ALL_UNKNOWN_REASONS. */
  readonly reasons: Uint8Array;
  readonly evidences: Uint8Array;
  /** 0 = none, else 1 + index into versionTable. */
  readonly versions: Uint32Array;
  readonly versionTable: readonly string[];
  readonly reasonFiles: ReadonlyMap<number, string>;
  readonly unknownByReason: UnknownReasonCounts;
  readonly readIssues: readonly PluginReadIssueView[];
  readonly readIssuesTruncated: boolean;
  readonly lineCount: number;
}

/** The catalog manifests of the snapshot's plugin folders (untruncated, BR125.1). */
function catalogPluginsOf(
  folders: readonly PluginFolderRecord[],
): { readonly plugins: readonly CatalogPlugin[] }[] {
  return folders.map((folder) => ({
    plugins: folder.plugins.map((p) => ({
      name: p.name,
      version: p.version,
      pluginDir: p.pluginDir,
      contributionKeys: p.contributionKeys,
      addedStages: p.addedStages ?? [],
    })),
  }));
}

/** C32, C33: the plugin read issues of the folders, then of the harnesses, capped at 50. */
function readIssuesOf(
  folders: readonly PluginFolderRecord[],
  harnessIssues: readonly PluginReadIssueView[],
): { issues: PluginReadIssueView[]; truncated: boolean } {
  const all: PluginReadIssueView[] = [];
  for (const folder of folders) {
    for (const issue of folder.issues)
      all.push({ sourceLabel: folder.label, file: issue.file, reason: issue.reason });
  }
  all.push(...harnessIssues);
  return {
    issues: all.slice(0, MAX_PLUGIN_READ_ISSUES),
    truncated: all.length > MAX_PLUGIN_READ_ISSUES,
  };
}

/** An interning table: the same string is stored once and referenced by its code. */
function interner(): { codeOf: (value: string) => number; table: string[] } {
  const table: string[] = [];
  const index = new Map<string, number>();
  return {
    table,
    codeOf: (value: string): number => {
      const found = index.get(value);
      if (found !== undefined) return found;
      table.push(value);
      index.set(value, table.length);
      return table.length;
    },
  };
}

/** The adoption summary of one project (BR127.2, FR9) from its judged cells. */
function adoptionOf(
  plugins: readonly string[],
  cells: readonly (AdoptionCell | null)[][],
): { adoption: AidlcAdoption; summary: PluginStatusRow['summary'] } {
  const enabled: AdoptedPlugin[] = [];
  let disabledCount = 0;
  let offered = 0;
  const judgeable = cells.some((lines) => lines.some((c) => c !== null && c.state !== 'unknown'));
  plugins.forEach((name, p) => {
    const lines = cells[p] ?? [];
    if (lines.some((c) => c !== null)) offered += 1;
    const on = lines.find((c) => c?.state === 'enabled');
    if (on) {
      enabled.push({
        name,
        version: on.composedVersion ?? '',
        versionMark: on.versionMark ?? 'unknown',
        authoredVersion: on.authoredVersion,
      });
      return;
    }
    if (lines.some((c) => c?.state === 'composed-disabled')) disabledCount += 1;
  });
  const firstReason = cells.flat().find((c) => c?.reason)?.reason ?? null;
  return {
    adoption: { enabled, disabledCount, unknown: !judgeable },
    summary: {
      enabled: enabled.length,
      offered,
      unknownReason: judgeable ? null : firstReason,
    },
  };
}

type AdoptionCell = NonNullable<ReturnType<typeof judgeAdoptionCell>>;

/** The prepared adoption input of one project: its harness lines and its read issues. */
interface PreparedAidlcProject {
  readonly listing: ProjectListing;
  readonly lines: readonly AdoptionLine[];
}

/**
 * The synchronous build of one slot's adoption fields (BR125.1, BR126, BR127.2). Pure apart
 * from the typed arrays it allocates: every input is a snapshot value.
 */
export function buildAidlcJudgement(
  snapshot: Snapshot,
  prepared: readonly PreparedAidlcProject[],
  key: string,
): AidlcJudgement {
  const folders = snapshot.pluginFolders ?? [];
  const catalog = buildAdoptionCatalog(catalogPluginsOf(folders));
  const names = new Set<string>(catalog.byName.keys());
  for (const project of prepared) {
    for (const line of project.lines) for (const name of line.stamps.keys()) names.add(name);
  }
  const plugins = [...names].sort((a, b) => compareNames(a, b) || byCodeUnit(a, b));
  const pluginIndex = new Map(plugins.map((name, i) => [name, i]));
  const lineCount = prepared.reduce((n, p) => n + p.lines.length * plugins.length, 0);
  const states = new Uint8Array(lineCount).fill(NO_CELL);
  const marks = new Uint8Array(lineCount);
  const types = new Uint8Array(lineCount);
  const reasons = new Uint8Array(lineCount);
  const evidences = new Uint8Array(lineCount);
  const versions = new Uint32Array(lineCount);
  const versionInterner = interner();
  const reasonFiles = new Map<number, string>();
  const unknownByReason = emptyAidlcReasons();
  const harnessIssues: PluginReadIssueView[] = [];
  const projects = new Map<string, AidlcProject>();
  let offset = 0;
  for (const project of prepared) {
    const base = offset;
    const width = project.lines.length;
    const stages = new Map<number, readonly { slug: string; phase: string | null }[]>();
    const cells: (AdoptionCell | null)[][] = [];
    const disagreed = new Set<string>();
    plugins.forEach((name, p) => {
      const row: (AdoptionCell | null)[] = [];
      project.lines.forEach((line, l) => {
        const at = base + p * width + l;
        const cell = judgeAdoptionCell(name, catalog, line);
        row.push(cell);
        if (cell === null) return;
        states[at] = PLUGIN_STATE_INDEX[cell.state];
        marks[at] = cell.versionMark === null ? 0 : MARK_CODES.indexOf(cell.versionMark);
        types[at] = TYPE_CODES.indexOf(cell.pluginType);
        evidences[at] = EVIDENCE_CODES.indexOf(cell.evidence);
        if (cell.composedVersion !== null)
          versions[at] = versionInterner.codeOf(cell.composedVersion);
        if (cell.reason !== null) {
          reasons[at] = ALL_UNKNOWN_REASONS.indexOf(cell.reason) + 1;
          unknownByReason[cell.reason] = (unknownByReason[cell.reason] ?? 0) + 1;
          if (cell.reasonFile !== null) reasonFiles.set(at, cell.reasonFile);
        }
        if (line.nodes.has(name) && !stages.has(p)) stages.set(p, cell.addedStages);
        // records-disagree: once per project x plugin, whatever the harness or node count.
        if (cell.disagrees) disagreed.add(name);
      });
      cells.push(row);
    });
    for (const name of disagreed) {
      harnessIssues.push({
        sourceLabel: project.listing.label,
        file: `tools/data/stage-graph.json (${name})`,
        reason: 'records-disagree',
      });
    }
    for (const line of project.lines) {
      for (const issue of line.recordIssues ?? []) {
        harnessIssues.push({
          sourceLabel: project.listing.label,
          file: issue.file,
          reason: issue.reason,
        });
      }
    }
    const summaries = adoptionOf(plugins, cells);
    projects.set(project.listing.projectKey, {
      projectKey: project.listing.projectKey,
      orgKey: project.listing.orgKey,
      lines: project.lines.map((l) => ({ harness: l.harness, clonesDiffer: l.clonesDiffer })),
      base,
      stages,
      adoption: summaries.adoption,
      summary: summaries.summary,
    });
    offset += width * plugins.length;
  }
  const issues = readIssuesOf(folders, harnessIssues);
  return {
    key,
    snapshotId: snapshot.snapshotId,
    plugins,
    pluginIndex,
    catalogIds: plugins.map(aidlcCatalogId),
    catalog,
    projects,
    states,
    marks,
    types,
    reasons,
    evidences,
    versions,
    versionTable: versionInterner.table,
    reasonFiles,
    unknownByReason,
    readIssues: issues.issues,
    readIssuesTruncated: issues.truncated,
    lineCount,
  };
}

/**
 * The adoption input of every project: the same representative choice and harness order the
 * internal-tool lines use (BR126.1 reuses harnessLines), with each harness's plugin records and
 * the other clones' records of that harness (C33 clonesDiffer).
 */
export function prepareAidlc(
  snapshot: Snapshot,
  listings: readonly ProjectListing[],
): PreparedAidlcProject[] {
  const issueKeys = new Set(snapshot.issues.map((i) => `${i.sourceId}\u0000${i.filePath}`));
  const isUnreadable = (sourceId: string, filePath: string): boolean =>
    issueKeys.has(`${sourceId}\u0000${filePath}`);
  const workspaces = new Map(snapshot.workspaces.map((w) => [w.sourceId, w]));
  return listings.map((listing) => {
    const clones = clonesOf(listing, workspaces);
    const choices = chooseRepresentatives(clones);
    const base = harnessLines(choices, isUnreadable);
    const lines = base.map((line, i) => {
      const choice = choices[i];
      const others = choice
        ? clones
            .filter((c) => c.sourceId !== choice.sourceId)
            .flatMap((c) => c.harnesses.filter((h) => h.harness === choice.harness))
        : [];
      return adoptionLineOf({
        harness: line.harness,
        harnessDir: line.harnessDir,
        baseReason: line.reason,
        records: choice?.record ?? {},
        others,
      });
    });
    return { listing, lines };
  });
}

/** C33: the short cell lines of one aidlc row (the optional v, a, m, t, g fields). */
function aidlcRowOf(aidlc: AidlcJudgement, listing: ProjectListing): PluginStatusRow {
  const project = aidlc.projects.get(listing.projectKey)!;
  const width = project.lines.length;
  const cells = aidlc.plugins.map((name, p) => {
    const lines: PluginCellLine[] = [];
    project.lines.forEach((line, l) => {
      const at = project.base + p * width + l;
      const code = aidlc.states[at] ?? NO_CELL;
      if (code === NO_CELL) return;
      const state = PLUGIN_STATES[code]!;
      const reasonCode = aidlc.reasons[at] ?? 0;
      const reason = reasonCode > 0 ? ALL_UNKNOWN_REASONS[reasonCode - 1]! : null;
      const mark = MARK_CODES[aidlc.marks[at] ?? 0] ?? null;
      const versionCode = aidlc.versions[at] ?? 0;
      const type = TYPE_CODES[aidlc.types[at] ?? 0]!;
      const authored = authoredVersionOf(aidlc, name);
      const stages = addedStagesOf(aidlc, project, p, name);
      lines.push({
        h: line.harness,
        s: STATE_CODES[state],
        ...(reason !== null ? { r: REASON_CODES[reason] } : {}),
        ...(reason !== null && aidlc.reasonFiles.has(at) ? { f: aidlc.reasonFiles.get(at)! } : {}),
        ...(line.clonesDiffer ? { d: true as const } : {}),
        ...(versionCode > 0 ? { v: aidlc.versionTable[versionCode - 1]! } : {}),
        ...(mark !== null && authored !== null ? { a: authored } : {}),
        ...(mark !== null ? { m: mark } : {}),
        t: PLUGIN_TYPE_CODES[type],
        // The stage list rides a judged cell only: an unknown cell shows its reason alone
        // (interaction-spec PluginStatusCell).
        ...(stages.length > 0 && state !== 'unknown' && (type === 'stages' || type === 'both')
          ? { g: stages.map((s) => `${s.slug}|${s.phase ?? ''}`) }
          : {}),
      });
    });
    return lines;
  });
  return {
    projectKey: listing.projectKey,
    label: listing.label,
    orgKey: listing.orgKey,
    orgName: listing.orgName,
    cells,
    summary: project.summary,
    adoption: project.adoption,
  };
}

/** The catalog's authored version of a plugin name, or null when it is not unique (Q1 A). */
function authoredVersionOf(aidlc: AidlcJudgement, name: string): string | null {
  const entries = aidlc.catalog.byName.get(name) ?? [];
  return entries.length === 1 ? entries[0]!.version : null;
}

/** The graph-derived stages of this project, else the manifest's (C33 addedStages). */
function addedStagesOf(
  aidlc: AidlcJudgement,
  project: AidlcProject,
  p: number,
  name: string,
): readonly { slug: string; phase: string | null }[] {
  const fromGraph = project.stages.get(p);
  if (fromGraph) return fromGraph;
  const entries = aidlc.catalog.byName.get(name) ?? [];
  return (entries[0]?.addedStages ?? []).map((s) => ({ slug: s.slug, phase: s.phase }));
}

/** C33: the full lines of one aidlc cell (/plugin-status/cell?kind=aidlc). */
function aidlcCellsOf(
  aidlc: AidlcJudgement,
  project: AidlcProject,
  p: number,
  catalogId: string,
): PluginCell[] {
  const name = aidlc.plugins[p]!;
  const width = project.lines.length;
  const out: PluginCell[] = [];
  project.lines.forEach((line, l) => {
    const at = project.base + p * width + l;
    const code = aidlc.states[at] ?? NO_CELL;
    if (code === NO_CELL) return;
    const state = PLUGIN_STATES[code]!;
    const reasonCode = aidlc.reasons[at] ?? 0;
    const reason = reasonCode > 0 ? ALL_UNKNOWN_REASONS[reasonCode - 1]! : null;
    const versionCode = aidlc.versions[at] ?? 0;
    const entries = aidlc.catalog.byName.get(name) ?? [];
    out.push({
      projectKey: project.projectKey,
      catalogId,
      harness: line.harness,
      // C33: an aidlc cell never matches by name or id and never looks at this computer.
      state,
      matchedBy: null,
      pluginKey: versionCode > 0 ? name : null,
      installedHere: null,
      reason,
      reasonFile: aidlc.reasonFiles.get(at) ?? null,
      clonesDiffer: line.clonesDiffer,
      composedVersion: versionCode > 0 ? aidlc.versionTable[versionCode - 1]! : null,
      authoredVersion: authoredVersionOf(aidlc, name),
      versionMark: MARK_CODES[aidlc.marks[at] ?? 0] ?? null,
      pluginType: TYPE_CODES[aidlc.types[at] ?? 0]!,
      catalogPluginDir: entries.length === 1 ? entries[0]!.pluginDir : null,
      addedStages: addedStagesOf(aidlc, project, p, name),
      evidence: EVIDENCE_CODES[aidlc.evidences[at] ?? 0]!,
    });
  });
  return out;
}

export class Governance {
  readonly catalog: CatalogStore;
  private slot: Judgement | null = null;
  private pending: { key: string; promise: Promise<GovernanceView | null> } | null = null;
  /**
   * U16 (performance-design.md review M-1): the adoption fields of the current slot, computed
   * at the first aidlc request. One promise per slot key, so concurrent first requests compute
   * once; a new slot drops it (build()).
   */
  private aidlcSlot: { key: string; promise: Promise<AidlcJudgement> } | null = null;
  private readonly options: GovernanceOptions;
  /** How many judgements were built (cache tests). */
  builds = 0;
  /** U16: how many adoption field sets were computed (lazy-memo tests). */
  aidlcBuilds = 0;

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
    // The old slot is dropped whole (NFR1.58), the U16 adoption fields of that slot with it.
    this.slot = judgement;
    this.aidlcSlot = null;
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
    return withStableSnapshot(
      async () => {
        await this.catalog.ensure(this.options.store.get().dataMode);
        const snapshot = this.options.store.get();
        const mirror = this.catalog.peek(snapshot.dataMode);
        if (!mirror) return RETRY;
        const key = `${snapshot.snapshotId}|${mirror.updatedAt ?? 'base'}|${snapshot.dataMode}`;
        const view = await this.viewFor(key, snapshot, mirror);
        if (view) return view;
        return RETRY;
      },
      { exhausted: () => new HttpError(409, 'READ_IN_PROGRESS') },
    );
  }

  /** GET /catalog: the mode's catalog in name order (BR44.2). */
  async catalogView(): Promise<{ snapshot: Snapshot; view: CatalogView; extra: CatalogMetaExtra }> {
    return withStableSnapshot(
      async () => {
        const snapshot = this.options.store.get();
        const { view, extra } = await this.catalog.view(snapshot.dataMode);
        if (this.options.store.get().snapshotId !== snapshot.snapshotId) return RETRY;
        const entries = [...view.entries].sort(
          (a, b) => compareNames(a.name, b.name) || byCodeUnit(a.catalogId, b.catalogId),
        );
        return { snapshot, view: { ...view, entries }, extra };
      },
      { exhausted: () => new HttpError(409, 'READ_IN_PROGRESS') },
    );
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

  // ------------------------------------------------------------------------------------------
  // U16: the AI-DLC plugin paths (C32 /aidlc-plugins, C33 /plugin-status?kind=aidlc and its
  // cell, C34 aidlcAdoption). They all read the one lazily computed field set of the current
  // slot, so the page, the project cell and the module gate can never disagree (NFR6.163).
  // ------------------------------------------------------------------------------------------

  /** The adoption fields of this view's slot; computed once per slot key (review M-1). */
  private aidlcOf(view: GovernanceView): Promise<AidlcJudgement> {
    const key = view.judgement.key;
    const found = this.aidlcSlot;
    if (found && found.key === key) return found.promise;
    const promise = Promise.resolve().then(() => {
      const prepared = prepareAidlc(view.snapshot, view.projects);
      this.aidlcBuilds += 1;
      return buildAidlcJudgement(view.snapshot, prepared, key);
    });
    const slot = { key, promise };
    this.aidlcSlot = slot;
    // A rejection must not stick to the slot: without this the next request for the same
    // snapshot would replay the same failure until the slot itself is replaced.
    promise.catch(() => {
      if (this.aidlcSlot === slot) this.aidlcSlot = null;
    });
    return promise;
  }

  /** One consistent view with its adoption fields. */
  private async aidlcView(): Promise<{ view: GovernanceView; aidlc: AidlcJudgement }> {
    const view = await this.view();
    return { view, aidlc: await this.aidlcOf(view) };
  }

  /** GET /aidlc-plugins (C32, BR125.1-BR125.2): the plugin folders and their manifests. */
  async aidlcCatalog(): Promise<{
    snapshot: Snapshot;
    folders: readonly PluginFolderRecord[];
    readIssues: readonly PluginReadIssueView[];
    readIssuesTruncated: boolean;
  }> {
    const snapshot = this.options.store.get();
    const folders = snapshot.pluginFolders ?? [];
    const issues = readIssuesOf(folders, []);
    return {
      snapshot,
      folders,
      readIssues: issues.issues,
      readIssuesTruncated: issues.truncated,
    };
  }

  /** GET /plugin-status?kind=aidlc (C33, BR127.1): the same page shape, aidlc columns. */
  async aidlcStatusPage(query: StatusQuery): Promise<StatusAnswer> {
    const { view, aidlc } = await this.aidlcView();
    const { snapshot, projects } = view;
    if (query.orgKey !== undefined && !projects.some((p) => p.orgKey === query.orgKey)) {
      throw notFound();
    }
    if (query.projectKey !== undefined && !aidlc.projects.has(query.projectKey)) throw notFound();
    const rows = projects
      .filter(
        (p) =>
          aidlc.projects.has(p.projectKey) &&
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
        entries: aidlc.plugins.map((name, i) => ({ catalogId: aidlc.catalogIds[i]!, name })),
        rows: slice.map((p) => aidlcRowOf(aidlc, p)),
      },
      page: { page, pageSize: PLUGIN_STATUS_PAGE_SIZE, totalRows: rows.length },
      unknownByReason: aidlc.unknownByReason,
      readIssues: aidlc.readIssues,
      readIssuesTruncated: aidlc.readIssuesTruncated,
      snapshot,
    };
  }

  /** GET /plugin-status/cell?kind=aidlc (C33): the full lines of one aidlc cell. */
  async aidlcCell(
    projectKey: string,
    catalogId: string,
  ): Promise<{ data: PluginCell[]; snapshot: Snapshot } | null> {
    const { view, aidlc } = await this.aidlcView();
    const project = aidlc.projects.get(projectKey);
    const p = aidlc.catalogIds.indexOf(catalogId);
    if (!project || p < 0) return null;
    return { data: aidlcCellsOf(aidlc, project, p, catalogId), snapshot: view.snapshot };
  }

  /**
   * C34 Governance.aidlcAdoption(snapshotId): the per-project adoption summary of that
   * snapshot. Retries like the other methods while the snapshot moves, then 409.
   */
  async aidlcAdoption(snapshotId: string): Promise<AidlcAdoptionSummary> {
    return withStableSnapshot(
      async () => {
        const { view, aidlc } = await this.aidlcView();
        if (view.snapshot.snapshotId !== snapshotId) return RETRY;
        return {
          snapshotId,
          plugins: [...aidlc.plugins],
          projects: [...aidlc.projects.values()].map((project) => ({
            projectKey: project.projectKey,
            orgKey: project.orgKey,
            unknown: project.adoption.unknown,
            enabled: project.adoption.enabled.map((e) => e.name),
          })),
        };
      },
      { exhausted: () => new HttpError(409, 'READ_IN_PROGRESS') },
    );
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
