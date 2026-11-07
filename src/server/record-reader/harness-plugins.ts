// U15 harness plugin files (BR110.1-BR110.5, BR111.2; C30 HarnessRecord additions;
// scalability-design.md section 2). Only the Claude Code harness folder (.claude) is read:
// - tools/data/plugin-compose-*.json: the compose stamps, at most 200 by file name, 16 KB each;
//   the `name` field is the identity even when the file name differs (BR110.2);
// - tools/data/harness.json: NOT read again here. readHarnessFields reads it once (the same
//   cached readJsonFile that serves selectedPlugins) and passes the value and whether that read
//   reported the file; the selection state comes from that result (BR110.3);
// - tools/data/stage-graph.json: 2 MB, an array of nodes; only nodes with a `plugin` field are
//   kept, and only those filtered nodes are cached (BR110.4).
// Other harness folders get empty lists and absent-file (BR110.1).
import { join, posix } from 'node:path';
import type {
  HarnessPluginSelection,
  PluginComposeStamp,
  PluginReadIssue,
  PluginStageNode,
} from '../../shared/contracts/index.ts';
import { addIssue, isStopped, type SourceContext } from './context.ts';
import {
  MAX_COMPOSE_STAMP_BYTES,
  MAX_COMPOSE_STAMPS,
  MAX_STAGE_GRAPH_BYTES,
  keptText,
  openableFile,
  readJsonRecord,
  ShapeProblem,
} from './plugins.ts';
import { isNotFound, type DirEntry } from './safe-fs.ts';
import type { ReadIssue } from './types.ts';

/** BR110.1: only the Claude Code harness folder carries plugin compose records. */
export const CLAUDE_HARNESS_DIR = '.claude';

const DATA_REL = posix.join(CLAUDE_HARNESS_DIR, 'tools', 'data');
const HARNESS_JSON_REL = posix.join(DATA_REL, 'harness.json');
const STAGE_GRAPH_REL = posix.join(DATA_REL, 'stage-graph.json');
const STAMP_FILE = /^plugin-compose-.+\.json$/;
const STAMP_DIR = 'tools/data/';
const STAMP_PATH = /^\.claude\/tools\/data\/plugin-compose-[^/]+\.json$/;

export interface HarnessPluginFields {
  readonly composeStamps: readonly PluginComposeStamp[];
  readonly pluginSelection: HarnessPluginSelection;
  readonly pluginStageNodes: readonly PluginStageNode[];
  readonly pluginRecordIssues: readonly PluginReadIssue[];
}

/** The result of the one existing harness.json read (readJsonFile in extras.ts). */
export interface HarnessJsonRead {
  /** The parsed value; undefined when the file is missing or could not be read. */
  readonly value: unknown;
  /** True when that read added an issue for the file (broken JSON, link outside the root). */
  readonly reported: boolean;
}

export const noHarnessPlugins = (): HarnessPluginFields => ({
  composeStamps: [],
  pluginSelection: { state: 'absent-file' },
  pluginStageNodes: [],
  pluginRecordIssues: [],
});

/**
 * BR111.1: the exact workspace-relative paths of the three plugin files of a .claude harness.
 * The snapshot counts unsafe-path issues of these files as unreadable records; another
 * harness's harness.json is not one of them.
 */
export function isHarnessPluginFile(filePath: string): boolean {
  return filePath === HARNESS_JSON_REL || filePath === STAGE_GRAPH_REL || STAMP_PATH.test(filePath);
}

/** BR111.2: the contract reason of one harness plugin file issue. */
export function harnessIssueOf(issue: ReadIssue): PluginReadIssue {
  const file = issue.filePath;
  if (issue.reason === 'unsafe-path') return { file, reason: 'symlink-outside-root' };
  if (file === HARNESS_JSON_REL) return { file, reason: 'harness-invalid' };
  if (file === STAGE_GRAPH_REL) return { file, reason: 'graph-invalid' };
  return { file, reason: 'compose-invalid' };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Kept values: control characters removed (NFR2.155).
const text = keptText;

const texts = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string').map((v) => keptText(v) ?? '')
    : [];

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * BR110.3: absent-file / no-key / list / unreadable from the one harness.json read. A value
 * that is not an object, or a `plugins` that is not a list, adds one unsupported-format issue
 * (only when the read itself reported nothing, so the file never has two issues).
 */
export function selectionOf(ctx: SourceContext, read: HarnessJsonRead): HarnessPluginSelection {
  if (read.reported) return { state: 'unreadable' };
  if (read.value === undefined) return { state: 'absent-file' };
  if (!isObject(read.value)) {
    addIssue(ctx, HARNESS_JSON_REL, 'unsupported-format');
    return { state: 'unreadable' };
  }
  if (!Object.hasOwn(read.value, 'plugins')) return { state: 'no-key' };
  const plugins = read.value.plugins;
  if (!Array.isArray(plugins)) {
    addIssue(ctx, HARNESS_JSON_REL, 'unsupported-format');
    return { state: 'unreadable' };
  }
  return { state: 'list', plugins: texts(plugins) };
}

/** BR110.2: one compose stamp's shape (name, version, sourceHash: non-empty strings). */
export function parseComposeStamp(
  value: unknown,
  stampFile: string,
): PluginComposeStamp | ShapeProblem {
  if (!isObject(value)) return new ShapeProblem('unsupported-format');
  const name = text(value.name);
  const version = text(value.version);
  const sourceHash = text(value.sourceHash);
  if (!name || !version || !sourceHash) return new ShapeProblem('unsupported-format');
  return { stampFile, name, version, sourceHash };
}

/** BR110.4: the nodes of a stage-graph.json array that carry a plugin field. */
export function pluginNodesOf(
  value: unknown,
  sourceId: string,
  harnessDir: string,
): PluginStageNode[] | ShapeProblem {
  if (!Array.isArray(value)) return new ShapeProblem('unsupported-format');
  // One key prefix per graph: each node key is then one join with its slug (NFR1.155).
  const keyPrefix = `${sourceId}|${harnessDir}|`;
  const nodes: PluginStageNode[] = [];
  for (const node of value) {
    if (!isObject(node)) continue;
    const plugin = text(node.plugin);
    const slug = text(node.slug);
    const name = text(node.name);
    const phase = text(node.phase);
    // A single bad node is skipped without an issue.
    if (!plugin || !slug || name === null || phase === null) continue;
    nodes.push({
      nodeKey: keyPrefix + slug,
      slug,
      plugin,
      name,
      phase,
      leadAgent: text(node.lead_agent) ?? text(node.leadAgent),
      produces: texts(node.produces),
      scopes: texts(node.scopes),
      enabled: node.enabled !== false,
    });
  }
  return nodes;
}

async function listData(ctx: SourceContext): Promise<DirEntry[]> {
  try {
    return await ctx.fs.readdir(join(ctx.root, DATA_REL));
  } catch (err) {
    if (isStopped(err)) throw err;
    if (!isNotFound(err)) addIssue(ctx, DATA_REL, 'unreadable-file');
    return [];
  }
}

async function readComposeStamps(ctx: SourceContext): Promise<PluginComposeStamp[]> {
  const entries = (await listData(ctx))
    .filter((e) => !e.isDirectory && STAMP_FILE.test(e.name))
    .sort((a, b) => byText(a.name, b.name));
  if (entries.length > MAX_COMPOSE_STAMPS) addIssue(ctx, DATA_REL, 'too-many-files');
  const stamps: PluginComposeStamp[] = [];
  for (const entry of entries.slice(0, MAX_COMPOSE_STAMPS)) {
    const rel = posix.join(DATA_REL, entry.name);
    const path = join(ctx.root, rel);
    if (!(await openableFile(ctx, rel, path, entry.isFile))) continue;
    // Harness-relative; one join with a shared prefix (NFR1.155).
    const stampFile = STAMP_DIR + entry.name;
    const stamp = await readJsonRecord(ctx, rel, path, MAX_COMPOSE_STAMP_BYTES, (value) =>
      parseComposeStamp(value, stampFile),
    );
    if (stamp !== null) stamps.push(stamp);
  }
  return stamps.sort((a, b) => byText(a.name, b.name) || byText(a.stampFile, b.stampFile));
}

async function readPluginStageNodes(ctx: SourceContext): Promise<readonly PluginStageNode[]> {
  const path = join(ctx.root, STAGE_GRAPH_REL);
  if (!(await openableFile(ctx, STAGE_GRAPH_REL, path, false))) return [];
  const nodes = await readJsonRecord(ctx, STAGE_GRAPH_REL, path, MAX_STAGE_GRAPH_BYTES, (value) =>
    pluginNodesOf(value, ctx.sourceId, CLAUDE_HARNESS_DIR),
  );
  return nodes ?? [];
}

/**
 * NFR1.152 entry point: the plugin fields of one harness folder. `issuesFrom` is the index of
 * ctx.issues before the harness.json read, so pluginRecordIssues also shows that read's issue.
 */
export async function readHarnessPlugins(
  ctx: SourceContext,
  harnessDir: string,
  harnessJson: HarnessJsonRead,
  issuesFrom: number,
): Promise<HarnessPluginFields> {
  if (harnessDir !== CLAUDE_HARNESS_DIR) return noHarnessPlugins();
  const pluginSelection = selectionOf(ctx, harnessJson);
  const composeStamps = await readComposeStamps(ctx);
  const pluginStageNodes = await readPluginStageNodes(ctx);
  const pluginRecordIssues = ctx.issues
    .slice(issuesFrom)
    .filter((i) => i.filePath === DATA_REL || isHarnessPluginFile(i.filePath))
    .map(harnessIssueOf);
  return { composeStamps, pluginSelection, pluginStageNodes, pluginRecordIssues };
}
