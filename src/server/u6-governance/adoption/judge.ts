// AI-DLC plugin adoption of project x plugin name x harness (BR126.1-BR126.4, FR5.3-FR5.5),
// judged from the records U15 already read into the snapshot: the compose stamps, the
// harness.json plugin selection and the stage-graph nodes of each harness, against the plugin
// manifests of the registered plugin folders. Nothing here reads a file or the clock
// (ESLint keeps both out of adoption/, NFR8.6); every function is total: no input throws.
//
// Order of BR126.1 (the FR5.3 table, first match wins):
//   (1) the harness line cannot be judged (no harness folder, an unknown harness name, a
//       harness other than Claude Code, or an unreadable harness.json / compose stamp)
//       -> unknown with its reason; a stage-graph.json failure does NOT change the state;
//   (2) no compose stamp of that name, but the catalog has the name -> not-applied;
//   (3) no compose stamp and the catalog has no such name -> NO CELL (null);
//   (4) a stamp and harness.json has no `plugins` key (or no file) -> enabled;
//   (5) a stamp and the `plugins` list holds the name -> enabled;
//   (6) a stamp and the list does not hold it (an empty list disables all) -> composed-disabled.
// Name matching is EXACT (the manifest identity; the NFKC/lower-case matching of the
// internal-tool catalog stays there). harness.json is the authority: a graph node whose
// `enabled` contradicts that verdict in either direction is counted as records-disagree, once
// per project x plugin.
import type {
  AidlcPluginType,
  HarnessPluginSelection,
  PluginComposeStamp,
  PluginContributionKey,
  PluginReadIssue,
  PluginStageNode,
  UnknownReason,
  VersionMark,
} from '../../../shared/contracts/index.ts';

/** One manifest of a plugin folder as the judgement needs it (untruncated values). */
export interface CatalogPlugin {
  readonly name: string;
  readonly version: string;
  readonly pluginDir: string;
  readonly contributionKeys: readonly PluginContributionKey[];
  readonly addedStages: readonly { readonly slug: string; readonly phase: string }[];
}

/** Every catalog manifest by exact name, in folder order (two or more = version not unique). */
export interface AdoptionCatalog {
  readonly byName: ReadonlyMap<string, readonly CatalogPlugin[]>;
}

/** One harness line of a project, prepared once per project (BR126.1 row 1 inputs). */
export interface AdoptionLine {
  readonly harness: string;
  readonly harnessDir: string | null;
  /** Set when no cell of this line can be judged. */
  readonly reason: UnknownReason | null;
  /** Harness-relative file that could not be read. */
  readonly reasonFile: string | null;
  /** Compose stamps of this harness by plugin name. */
  readonly stamps: ReadonlyMap<string, PluginComposeStamp>;
  readonly selection: HarnessPluginSelection;
  /** stage-graph nodes by plugin name. */
  readonly nodes: ReadonlyMap<string, readonly PluginStageNode[]>;
  /** C33: another clone's compose stamps or plugin selection differ from this one's. */
  readonly clonesDiffer: boolean;
  /** The plugin read issues of this harness (C32/C33 meta.readIssues). */
  readonly recordIssues: readonly PluginReadIssue[];
}

export type AdoptionState = 'enabled' | 'composed-disabled' | 'not-applied' | 'unknown';

/** The plugin records of one harness as U15 read them (HarnessRecord's optional fields). */
export interface HarnessPluginRecords {
  readonly composeStamps?: readonly PluginComposeStamp[];
  readonly pluginSelection?: HarnessPluginSelection;
  readonly pluginStageNodes?: readonly PluginStageNode[];
  readonly pluginRecordIssues?: readonly PluginReadIssue[];
}

/** A harness.json or compose-stamp issue makes the harness unknown; a graph issue never does. */
const changesState = (issue: PluginReadIssue): boolean =>
  issue.reason !== 'graph-invalid' && !issue.file.endsWith('stage-graph.json');

const stampKeys = (records: HarnessPluginRecords): string =>
  [...(records.composeStamps ?? [])]
    .map((s) => `${s.name}\u0000${s.version}`)
    .sort()
    .join('\u0001');

const selectionKey = (records: HarnessPluginRecords): string => {
  const selection = records.pluginSelection ?? { state: 'absent-file' };
  return `${selection.state}\u0000${[...(selection.plugins ?? [])].sort().join('\u0001')}`;
};

/** C33 clonesDiffer: the compose stamp names and versions and the plugin selection are equal. */
export const sameAdoptionRecords = (a: HarnessPluginRecords, b: HarnessPluginRecords): boolean =>
  stampKeys(a) === stampKeys(b) && selectionKey(a) === selectionKey(b);

/** Harness-relative path of a workspace-relative file ('.claude/tools/data/x' -> 'tools/data/x'). */
const harnessRelative = (file: string, harnessDir: string | null): string =>
  harnessDir !== null && file.startsWith(`${harnessDir}/`)
    ? file.slice(harnessDir.length + 1)
    : file;

/**
 * BR126.1 row 1 for one harness of a project: the reason of the existing internal-tool line is
 * reused for "no harness folder", "unknown harness" and "not Claude Code"; an unreadable
 * settings.json is NOT one of them here (the adoption judgement never reads settings.json).
 * An unreadable harness.json or compose stamp makes the WHOLE harness unknown
 * (record-unreadable): without the stamp names no column of that harness can be judged.
 */
export function adoptionLineOf(input: {
  readonly harness: string;
  readonly harnessDir: string | null;
  /** The reason of the matching internal-tool harness line (rules/status.ts), or null. */
  readonly baseReason: UnknownReason | null;
  readonly records: HarnessPluginRecords;
  /** The same harness of the project's other clones (C33 clonesDiffer). */
  readonly others?: readonly HarnessPluginRecords[];
}): AdoptionLine {
  const { harness, harnessDir, records } = input;
  const selection = records.pluginSelection ?? { state: 'absent-file' };
  const blocking =
    selection.state === 'unreadable'
      ? { file: `${harnessDir ?? ''}/tools/data/harness.json` }
      : ((records.pluginRecordIssues ?? []).find(changesState) ?? null);
  let reason: UnknownReason | null = null;
  let reasonFile: string | null = null;
  if (input.baseReason !== null && input.baseReason !== 'settings-unreadable') {
    reason = input.baseReason;
  } else if (blocking) {
    reason = 'record-unreadable';
    reasonFile = harnessRelative(blocking.file, harnessDir);
  }
  const stamps = new Map<string, PluginComposeStamp>();
  for (const stamp of records.composeStamps ?? [])
    if (!stamps.has(stamp.name)) stamps.set(stamp.name, stamp);
  const nodes = new Map<string, PluginStageNode[]>();
  for (const node of records.pluginStageNodes ?? []) {
    const found = nodes.get(node.plugin);
    if (found) found.push(node);
    else nodes.set(node.plugin, [node]);
  }
  return {
    harness,
    harnessDir,
    reason,
    reasonFile,
    stamps,
    selection,
    nodes,
    clonesDiffer: (input.others ?? []).some((other) => !sameAdoptionRecords(records, other)),
    recordIssues: records.pluginRecordIssues ?? [],
  };
}

/**
 * Message key of the record that decided the state (C33 evidence). The screen turns it into
 * "which file said what".
 */
export type AdoptionEvidence =
  | 'harness-no-key'
  | 'harness-absent-file'
  | 'harness-plugins-listed'
  | 'harness-plugins-missing'
  | 'compose-stamp-missing'
  | 'line-unreadable';

/** One judged cell line (BR126.1-BR126.3). */
export interface AdoptionCell {
  readonly state: AdoptionState;
  readonly reason: UnknownReason | null;
  readonly reasonFile: string | null;
  /** null unless the state is enabled or composed-disabled (BR126.2). */
  readonly versionMark: VersionMark | null;
  readonly composedVersion: string | null;
  readonly authoredVersion: string | null;
  readonly catalogPluginDir: string | null;
  readonly pluginType: AidlcPluginType;
  readonly addedStages: readonly { readonly slug: string; readonly phase: string | null }[];
  readonly evidence: AdoptionEvidence;
  /** A graph node's `enabled` contradicts the harness.json verdict (records-disagree). */
  readonly disagrees: boolean;
  readonly clonesDiffer: boolean;
}

/** BR125.1: the catalog index of the plugin folders, same names from different folders both. */
export function buildAdoptionCatalog(
  folders: readonly { readonly plugins: readonly CatalogPlugin[] }[],
): AdoptionCatalog {
  const byName = new Map<string, CatalogPlugin[]>();
  for (const folder of folders) {
    for (const plugin of folder.plugins) {
      const found = byName.get(plugin.name);
      if (found) found.push(plugin);
      else byName.set(plugin.name, [plugin]);
    }
  }
  return { byName };
}

/** FR5.4 step 1: the type of a manifest's contribution keys. */
export function typeOfKeys(keys: readonly PluginContributionKey[]): AidlcPluginType {
  const stages = keys.includes('stages');
  const overlays = keys.includes('overlays');
  if (stages && overlays) return 'both';
  if (stages) return 'stages';
  if (overlays) return 'overlays';
  return 'other';
}

/**
 * BR126.2 (Q1 A): diff when the composed version differs from the catalog's single authored
 * version, same when equal, unknown when the catalog holds no entry of that name or two or
 * more of them (the authored version is then not unique). Comparison uses untruncated values.
 */
export function versionMarkOf(
  composedVersion: string,
  entries: readonly CatalogPlugin[],
): { mark: VersionMark; authoredVersion: string | null; catalogPluginDir: string | null } {
  const only = entries.length === 1 ? entries[0]! : null;
  if (!only) return { mark: 'unknown', authoredVersion: null, catalogPluginDir: null };
  return {
    mark: only.version === composedVersion ? 'same' : 'diff',
    authoredVersion: only.version,
    catalogPluginDir: only.pluginDir,
  };
}

const stagesOf = (
  nodes: readonly PluginStageNode[],
  entries: readonly CatalogPlugin[],
): { readonly slug: string; readonly phase: string | null }[] => {
  if (nodes.length > 0) return nodes.map((n) => ({ slug: n.slug, phase: n.phase }));
  const only = entries[0];
  return (only?.addedStages ?? []).map((s) => ({ slug: s.slug, phase: s.phase }));
};

/**
 * FR5.4: the manifest keys first (the first catalog entry of that name in folder order when the
 * name is in two folders), then a graph node of that name, then unknown.
 */
function typeOf(entries: readonly CatalogPlugin[], nodes: readonly PluginStageNode[]) {
  const only = entries[0];
  if (only) return typeOfKeys(only.contributionKeys);
  return nodes.length > 0 ? 'stages' : 'unknown';
}

/**
 * BR126.1-BR126.3 for one plugin name in one harness line. Returns null for row 3 of the
 * FR5.3 table: the project has no stamp of that name and no plugin folder offers it, so the
 * project has no cell there at all (the screen draws '—').
 */
export function judgeAdoptionCell(
  name: string,
  catalog: AdoptionCatalog,
  line: AdoptionLine,
): AdoptionCell | null {
  const entries = catalog.byName.get(name) ?? [];
  const nodes = line.nodes.get(name) ?? [];
  const base = {
    reason: null,
    reasonFile: null,
    versionMark: null,
    composedVersion: null,
    authoredVersion: null,
    catalogPluginDir: null,
    pluginType: typeOf(entries, nodes),
    addedStages: stagesOf(nodes, entries),
    disagrees: false,
    clonesDiffer: line.clonesDiffer,
  } as const;
  // Row 1: the whole harness line cannot be judged.
  if (line.reason !== null) {
    return {
      ...base,
      state: 'unknown',
      reason: line.reason,
      reasonFile: line.reasonFile,
      evidence: 'line-unreadable',
    };
  }
  const stamp = line.stamps.get(name);
  if (!stamp) {
    // Rows 2 and 3.
    if (entries.length === 0) return null;
    return { ...base, state: 'not-applied', evidence: 'compose-stamp-missing' };
  }
  // Rows 4 to 6.
  const selection = line.selection;
  const listed = selection.state === 'list' && (selection.plugins ?? []).includes(name);
  const state: AdoptionState =
    selection.state === 'list' ? (listed ? 'enabled' : 'composed-disabled') : 'enabled';
  const evidence: AdoptionEvidence =
    selection.state === 'list'
      ? listed
        ? 'harness-plugins-listed'
        : 'harness-plugins-missing'
      : selection.state === 'absent-file'
        ? 'harness-absent-file'
        : 'harness-no-key';
  const version = versionMarkOf(stamp.version, entries);
  // harness.json is the authority; a node that says otherwise is a read issue, not a state.
  const disagrees = nodes.some((n) => n.enabled !== (state === 'enabled'));
  return {
    ...base,
    state,
    versionMark: version.mark,
    composedVersion: stamp.version,
    authoredVersion: version.authoredVersion,
    catalogPluginDir: version.catalogPluginDir,
    evidence,
    disagrees,
  };
}
