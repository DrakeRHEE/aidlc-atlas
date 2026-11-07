// U15 plugin folder reading (BR108, BR109, BR110.6, BR111.2; security-design.md sections 1-2,
// performance-design.md section 1, scalability-design.md section 1).
// - A plugin folder source is never a workspace (BR107.5): its root is listed once, every
//   first-level child folder (or link) whose real path stays inside the root is a candidate,
//   and only <child>/.aidlc-plugin/plugin.json, stages/<phase>/*.md and
//   contributions/<phase>/*.md are read. Paths come only from the root and readdir names.
// - Every new read goes through a handle opened with openInside and reads at most the limit
//   plus one byte (readLimitedJson) or the first 16 KB (readFrontmatterHead).
// - Each file goes through cachedFile one after the other (its issues are kept per file), so an
//   unchanged file is not parsed again and re-adds its issue once (BR110.5).
// - A broken file drops only its own record (NFR6.151); errors become reason codes, never
//   messages (an OutsideRootError message holds an absolute path, NFR2.154).
import { basename, join, posix } from 'node:path';
import {
  PLUGIN_CONTRIBUTION_KEYS,
  type PluginContributionKey,
  type PluginFolderRecord,
  type PluginManifestRecord,
  type PluginReadIssue,
  type PluginReadIssueReason,
} from '../../shared/contracts/index.ts';
import { addIssue, isOutsideRoot, isStopped, type SourceContext } from './context.ts';
import { cachedFile, type CursorBook } from './cursor.ts';
import { isNotFound, rootedFs, type DirEntry, type RootedFs, type SafeFs } from './safe-fs.ts';
import type { ReadIssue, SourceInput } from './types.ts';

/** NFR2.152: size and count limits of the plugin reads (one constant each). */
export const MAX_PLUGIN_MANIFEST_BYTES = 64 * 1024;
export const FRONTMATTER_HEAD_BYTES = 16 * 1024;
export const MAX_COMPOSE_STAMP_BYTES = 16 * 1024;
export const MAX_STAGE_GRAPH_BYTES = 2 * 1024 * 1024;
/** Child folders WITH a manifest read per plugin folder (NFR1.156). */
export const MAX_PLUGINS_PER_FOLDER = 200;
/** Stage files and overlay files read per plugin, each kind on its own (NFR2.152). */
export const MAX_FILES_PER_PLUGIN_KIND = 200;
export const MAX_COMPOSE_STAMPS = 200;
/** Candidate child entries looked at per plugin folder (scalability-design.md section 1). */
export const MAX_PLUGIN_CANDIDATES = 1000;

export const MANIFEST_DIR = '.aidlc-plugin';
export const MANIFEST_FILE = 'plugin.json';

// ---------------------------------------------------------------------------------------------
// Limited reads (BR110.6, NFR2.156)

export type LimitedJson =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly reason: 'too-large' | 'invalid-json' };

const strictUtf8 = new TextDecoder('utf-8', { fatal: true });
const looseUtf8 = new TextDecoder('utf-8');
const withoutBom = (text: string): string => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

/**
 * Opens `path` inside the root, refuses a file over `limit` by its size, reads at most
 * min(size, limit + 1) bytes and refuses a read longer than the limit (a file that grew after
 * stat), then parses JSON. Errors of opening (missing, outside the root) are thrown.
 */
export async function readLimitedJson(
  fs: RootedFs,
  path: string,
  limit: number,
): Promise<LimitedJson> {
  const handle = await fs.openInside(path);
  try {
    const info = await handle.stat();
    if (info.size > limit) return { ok: false, reason: 'too-large' };
    const bytes = await handle.read(0, Math.min(info.size, limit + 1));
    if (bytes.length > limit) return { ok: false, reason: 'too-large' };
    let text: string;
    try {
      text = withoutBom(strictUtf8.decode(bytes));
    } catch {
      return { ok: false, reason: 'invalid-json' };
    }
    try {
      return { ok: true, value: JSON.parse(text) as unknown };
    } catch {
      return { ok: false, reason: 'invalid-json' };
    }
  } finally {
    await handle.close();
  }
}

export type FrontmatterHead =
  | { readonly ok: true; readonly block: readonly string[] | null }
  | { readonly ok: false; readonly reason: 'too-large' };

/**
 * BR109.5, BR109.6: reads only the first 16 KB whatever the file size. A file that does not
 * start with a `---` line has no frontmatter (block null); one whose closing `---` line is not
 * inside those 16 KB is too-large. The body after the frontmatter is never read.
 */
export async function readFrontmatterHead(fs: RootedFs, path: string): Promise<FrontmatterHead> {
  const handle = await fs.openInside(path);
  try {
    const bytes = await handle.read(0, FRONTMATTER_HEAD_BYTES);
    const lines = withoutBom(looseUtf8.decode(bytes)).split(/\r?\n/);
    if (lines[0]?.trimEnd() !== '---') return { ok: true, block: null };
    const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
    // A last line cut at the 16 KB edge may only look like `---`.
    const cut = bytes.length >= FRONTMATTER_HEAD_BYTES && end === lines.length - 1;
    if (end < 0 || cut) return { ok: false, reason: 'too-large' };
    return { ok: true, block: lines.slice(1, end) };
  } finally {
    await handle.close();
  }
}

const isControl = (code: number): boolean => code <= 0x1f || code === 0x7f;

/**
 * NFR2.155: removes control characters (U+0000-U+001F, U+007F); nothing else is changed.
 * NFR1.155: a text without one is returned as it is, and a cleaned text is built once as one
 * flat string (adding one character at a time would keep a rope node per character).
 */
export function stripControl(text: string): string {
  let first = -1;
  for (let i = 0; i < text.length; i += 1) {
    if (isControl(text.charCodeAt(i))) {
      first = i;
      break;
    }
  }
  if (first < 0) return text;
  const kept: string[] = [text.slice(0, first)];
  for (let i = first + 1; i < text.length; i += 1) {
    if (!isControl(text.charCodeAt(i))) kept.push(text.charAt(i));
  }
  return kept.join('');
}

/**
 * The value of a top-level `key:` line of a frontmatter block: surrounding spaces and one pair
 * of matching quotes are removed. Null when the key is absent; 'invalid' for an empty value or
 * a multi-line (block scalar) value, which is not read (security-design.md assumption).
 */
export function frontmatterValue(block: readonly string[], key: string): string | null | 'invalid' {
  const prefix = `${key}:`;
  const line = block.find((l) => l.startsWith(prefix));
  if (line === undefined) return null;
  let value = line.slice(prefix.length).trim();
  if (value.startsWith('|') || value.startsWith('>')) return 'invalid';
  const quote = value[0];
  if (value.length >= 2 && (quote === '"' || quote === "'") && value.endsWith(quote)) {
    value = value.slice(1, -1);
  }
  value = stripControl(value);
  return value === '' ? 'invalid' : shared(detach(value));
}

/**
 * NFR1.155: a copy of `text` that does not keep the string it was cut from alive (a cut of 13
 * or more characters would otherwise hold the whole decoded 16 KB head in the cache).
 */
export function detach(text: string): string {
  return Buffer.from(text, 'utf8').toString('utf8');
}

// ---------------------------------------------------------------------------------------------
// Manifest (BR109.1-BR109.4)

export interface ManifestCore {
  readonly name: string;
  readonly version: string;
  readonly description: string | null;
  readonly authorName: string | null;
  readonly dependencies: readonly string[];
  readonly contributionKeys: readonly PluginContributionKey[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** NFR1.155: the most distinct short values kept in the shared table, and their length. */
export const MAX_SHARED_TEXTS = 10_000;
export const MAX_SHARED_TEXT_LENGTH = 128;
const sharedTexts = new Map<string, string>();

/**
 * NFR1.155: one string per distinct short value. The same plugin is composed into many
 * projects, so its node names, agents, scopes, versions and hashes repeat in every harness;
 * each repeat would otherwise be its own string. The table is bounded (values longer than 128
 * characters and values past 10,000 distinct ones are kept as they are).
 */
export function shared(text: string): string {
  if (text.length > MAX_SHARED_TEXT_LENGTH) return text;
  const known = sharedTexts.get(text);
  if (known !== undefined) return known;
  if (sharedTexts.size < MAX_SHARED_TEXTS) sharedTexts.set(text, text);
  return text;
}

/** A kept JSON text value: control characters removed, repeats shared (NFR2.155, NFR1.155). */
export const keptText = (value: unknown): string | null =>
  typeof value === 'string' ? shared(stripControl(value)) : null;

const textOrNull = keptText;

/**
 * Copies only the schema fields into a new object (no prototype keys are ever copied, so a
 * `__proto__` key cannot change the result). Not an object -> invalid-json; name or version
 * missing, not a string or empty -> unsupported-format.
 */
export function parseManifest(
  value: unknown,
):
  | { readonly ok: true; readonly core: ManifestCore }
  | { readonly ok: false; readonly reason: 'invalid-json' | 'unsupported-format' } {
  if (!isObject(value)) return { ok: false, reason: 'invalid-json' };
  const name = textOrNull(value.name);
  const version = textOrNull(value.version);
  if (!name || !version) return { ok: false, reason: 'unsupported-format' };
  const author = value.author;
  const deps = value.dependencies;
  const dependencies = Array.isArray(deps)
    ? deps.filter((d): d is string => typeof d === 'string').map((d) => keptText(d) ?? '')
    : isObject(deps)
      ? Object.keys(deps).map((d) => keptText(d) ?? '')
      : [];
  const contributes = isObject(value.aidlc) ? value.aidlc.contributes : undefined;
  const contributionKeys = isObject(contributes)
    ? PLUGIN_CONTRIBUTION_KEYS.filter((key) => Object.hasOwn(contributes, key))
    : [];
  return {
    ok: true,
    core: {
      name,
      version,
      description: textOrNull(value.description),
      authorName: isObject(author) ? textOrNull(author.name) : null,
      dependencies,
      contributionKeys,
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Folder scan (BR108)

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const byEntryName = (a: DirEntry, b: DirEntry): number => byText(a.name, b.name);

/** A name from readdir that may be joined to a path: no separators, not hidden, not empty. */
const isPlainName = (name: string): boolean =>
  name !== '' && !name.startsWith('.') && !name.includes('/') && !name.includes('\\');

/** BR109.5: the AI-DLC phase order; other phase folders follow by name. */
const PHASE_ORDER = ['initialization', 'ideation', 'inception', 'construction', 'operation'];

const phaseRank = (phase: string): number => {
  const i = PHASE_ORDER.indexOf(phase);
  return i < 0 ? PHASE_ORDER.length : i;
};
const byPhase = (a: string, b: string): number => phaseRank(a) - phaseRank(b) || byText(a, b);

const isLoop = (err: unknown): boolean => (err as { code?: unknown } | null)?.code === 'ELOOP';

/** Runs one read; a failure becomes one issue on `rel` (missing files are silent). */
async function guarded<T>(
  ctx: SourceContext,
  rel: string,
  read: () => Promise<T>,
): Promise<T | undefined> {
  try {
    return await read();
  } catch (err) {
    if (isStopped(err)) throw err;
    if (isNotFound(err)) return undefined;
    addIssue(ctx, rel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
    return undefined;
  }
}

/** A folder whose real path is inside the root; outside -> unsafe-path, others -> null. */
async function listInside(
  ctx: SourceContext,
  rel: string,
  path: string,
): Promise<DirEntry[] | null> {
  const listed = await guarded(ctx, rel, async () => {
    const real = await ctx.fs.realpath(path);
    if (!ctx.fs.isInside(real)) {
      addIssue(ctx, rel, 'unsafe-path');
      return null;
    }
    return ctx.fs.readdir(real);
  });
  return listed ?? null;
}

/**
 * The kind of a fixed-name or linked file, following links: a regular file, missing, or
 * something else (folder, FIFO, device), which is never opened. A non-file resolving outside
 * the root is reported as outside.
 */
async function fileKind(
  ctx: SourceContext,
  path: string,
): Promise<'file' | 'missing' | 'outside' | 'other'> {
  try {
    if ((await ctx.fs.stat(path)).isFile) return 'file';
    return ctx.fs.isInside(await ctx.fs.realpath(path)) ? 'other' : 'outside';
  } catch (err) {
    if (isStopped(err)) throw err;
    if (isNotFound(err) || isLoop(err)) return 'missing';
    throw err;
  }
}

/** The shape check's verdict on a parsed JSON value that cannot be used. */
export class ShapeProblem {
  readonly reason: 'invalid-json' | 'unsupported-format';
  constructor(reason: 'invalid-json' | 'unsupported-format') {
    this.reason = reason;
  }
}

/**
 * True when `path` may be opened: an entry readdir listed as a regular file, or a link or
 * fixed name that resolves to a regular file. Outside the root -> one unsafe-path issue; a
 * folder, FIFO or device is never opened (it could block the read).
 */
export async function openableFile(
  ctx: SourceContext,
  rel: string,
  path: string,
  listedAsFile: boolean,
): Promise<boolean> {
  if (listedAsFile) return true;
  const kind = await guarded(ctx, rel, () => fileKind(ctx, path));
  if (kind === 'outside') addIssue(ctx, rel, 'unsafe-path');
  return kind === 'file';
}

/**
 * BR110.5, BR110.6: one JSON record file through the per-file cache and the limited read.
 * `parse` checks the shape; its reason (and too-large / invalid-json) becomes one issue on
 * `rel` and the record is null. Only the parsed value is kept in the cache.
 */
export async function readJsonRecord<T>(
  ctx: SourceContext,
  rel: string,
  path: string,
  limit: number,
  parse: (value: unknown) => T | ShapeProblem,
): Promise<T | null> {
  return cachedFile(ctx, rel, path, async () => {
    const parsed = await guarded(ctx, rel, async () => {
      const read = await readLimitedJson(ctx.fs, path, limit);
      if (!read.ok) {
        addIssue(ctx, rel, read.reason);
        return null;
      }
      const value = parse(read.value);
      if (value instanceof ShapeProblem) {
        addIssue(ctx, rel, value.reason);
        return null;
      }
      return value;
    });
    return parsed ?? null;
  });
}

interface KindFile {
  readonly phase: string;
  readonly name: string;
  readonly rel: string;
  readonly path: string;
  readonly isFile: boolean;
}

/** The *.md files of <plugin>/<sub>/<phase>/, phase order then name, at most 200. */
async function listKindFiles(
  ctx: SourceContext,
  folderName: string,
  dir: string,
  sub: 'stages' | 'contributions',
): Promise<KindFile[]> {
  const subRel = posix.join(folderName, sub);
  const subPath = join(dir, sub);
  const phases = await listInside(ctx, subRel, subPath);
  if (phases === null) return [];
  const files: KindFile[] = [];
  for (const phase of phases.filter((e) => isPlainName(e.name) && !e.isFile).sort(byEntryName)) {
    const phaseRel = posix.join(subRel, phase.name);
    const phasePath = join(subPath, phase.name);
    const inner = await listInside(ctx, phaseRel, phasePath);
    for (const e of inner ?? []) {
      if (!isPlainName(e.name) || !e.name.endsWith('.md') || e.isDirectory) continue;
      files.push({
        phase: phase.name,
        name: e.name,
        rel: posix.join(phaseRel, e.name),
        path: join(phasePath, e.name),
        isFile: e.isFile,
      });
    }
  }
  files.sort((a, b) => byPhase(a.phase, b.phase) || byText(a.name, b.name));
  if (files.length > MAX_FILES_PER_PLUGIN_KIND) addIssue(ctx, subRel, 'too-many-files');
  return files.slice(0, MAX_FILES_PER_PLUGIN_KIND);
}

/** Reads one stage or overlay file's frontmatter value through the per-file cache. */
async function readKindValue(
  ctx: SourceContext,
  file: KindFile,
  key: 'slug' | 'target',
): Promise<string | null> {
  if (!(await openableFile(ctx, file.rel, file.path, file.isFile))) return null;
  const value = await cachedFile(ctx, file.rel, file.path, async () => {
    const parsed = await guarded(ctx, file.rel, async () => {
      const head = await readFrontmatterHead(ctx.fs, file.path);
      if (!head.ok) {
        addIssue(ctx, file.rel, 'too-large');
        return null;
      }
      const found = head.block === null ? null : frontmatterValue(head.block, key);
      if (found === 'invalid' || (found === null && key === 'target')) {
        addIssue(ctx, file.rel, 'unreadable-file');
        return null;
      }
      // BR109.5: a stage without a slug line takes its file name.
      return found ?? keptText(file.name.slice(0, -'.md'.length)) ?? '';
    });
    return parsed ?? null;
  });
  return value;
}

/** BR109.1-BR109.6: one plugin from its manifest and the names beside it; null when dropped. */
async function readPlugin(
  ctx: SourceContext,
  folderName: string,
  dir: string,
): Promise<PluginManifestRecord | null> {
  const rel = posix.join(folderName, MANIFEST_DIR, MANIFEST_FILE);
  const path = join(dir, MANIFEST_DIR, MANIFEST_FILE);
  const core = await readJsonRecord(ctx, rel, path, MAX_PLUGIN_MANIFEST_BYTES, (value) => {
    const manifest = parseManifest(value);
    return manifest.ok ? manifest.core : new ShapeProblem(manifest.reason);
  });
  if (core === null) return null;
  const addedStages: { slug: string; phase: string }[] = [];
  if (core.contributionKeys.includes('stages')) {
    for (const file of await listKindFiles(ctx, folderName, dir, 'stages')) {
      const slug = await readKindValue(ctx, file, 'slug');
      if (slug !== null) addedStages.push({ slug, phase: file.phase });
    }
  }
  const overlayTargets: { phase: string; target: string }[] = [];
  if (core.contributionKeys.includes('overlays')) {
    for (const file of await listKindFiles(ctx, folderName, dir, 'contributions')) {
      const target = await readKindValue(ctx, file, 'target');
      if (target !== null) overlayTargets.push({ phase: file.phase, target });
    }
  }
  addedStages.sort((a, b) => byPhase(a.phase, b.phase) || byText(a.slug, b.slug));
  overlayTargets.sort((a, b) => byPhase(a.phase, b.phase) || byText(a.target, b.target));
  return { pluginDir: folderName, folderName, ...core, addedStages, overlayTargets };
}

/**
 * BR108.1, BR108.2: the real path of a candidate child (a folder, or a link to a folder inside
 * the root), or null. Outside the root -> unsafe-path; the root itself, a path already seen,
 * a broken link and a link loop are skipped.
 */
async function childDir(
  ctx: SourceContext,
  entry: DirEntry,
  seen: Set<string>,
): Promise<string | null> {
  const path = join(ctx.root, entry.name);
  try {
    if (!entry.isDirectory) {
      const info = await ctx.fs.lstat(path);
      if (!info.isSymbolicLink && !info.isDirectory) return null;
    }
    const real = await ctx.fs.realpath(path);
    if (!ctx.fs.isInside(real)) {
      addIssue(ctx, entry.name, 'unsafe-path');
      return null;
    }
    if (seen.has(real)) return null;
    seen.add(real);
    return real;
  } catch (err) {
    if (isStopped(err)) throw err;
    if (isNotFound(err) || isLoop(err)) return null;
    addIssue(ctx, entry.name, 'unreadable-file');
    return null;
  }
}

/**
 * BR108.1-BR108.4: lists the root once and reads every plugin, in folder name order (code
 * unit order). The root missing -> 'folder-missing'; not listable -> 'read-error' (BR108.3).
 * At most 1,000 candidates are looked at and 200 manifests read; past either limit one
 * too-many-files issue on the root ('.') is added.
 */
export async function readPluginFolder(
  ctx: SourceContext,
): Promise<PluginManifestRecord[] | 'folder-missing' | 'read-error'> {
  let entries: DirEntry[];
  try {
    entries = await ctx.fs.readdir(ctx.root);
  } catch (err) {
    if (isStopped(err)) throw err;
    return isNotFound(err) ? 'folder-missing' : 'read-error';
  }
  const candidates = entries
    .filter((e) => isPlainName(e.name) && e.name !== 'dist' && !e.isFile)
    .sort(byEntryName);
  if (candidates.length > MAX_PLUGIN_CANDIDATES) addIssue(ctx, '.', 'too-many-files');
  const seen = new Set<string>([ctx.realRoot]);
  const plugins: PluginManifestRecord[] = [];
  let manifests = 0;
  for (const entry of candidates.slice(0, MAX_PLUGIN_CANDIDATES)) {
    const dir = await childDir(ctx, entry, seen);
    if (dir === null) continue;
    const rel = posix.join(entry.name, MANIFEST_DIR, MANIFEST_FILE);
    const kind = await guarded(ctx, rel, () =>
      fileKind(ctx, join(dir, MANIFEST_DIR, MANIFEST_FILE)),
    );
    if (kind === undefined || kind === 'missing') continue;
    if (kind !== 'file') {
      addIssue(ctx, rel, kind === 'outside' ? 'unsafe-path' : 'unreadable-file');
      continue;
    }
    if (manifests === MAX_PLUGINS_PER_FOLDER) {
      addIssue(ctx, '.', 'too-many-files');
      break;
    }
    manifests += 1;
    const plugin = await readPlugin(ctx, entry.name, dir);
    if (plugin !== null) plugins.push(plugin);
  }
  return plugins;
}

// ---------------------------------------------------------------------------------------------
// Reason codes (BR111.2) and the source entry point

const MANIFEST_SUFFIX = `/${MANIFEST_DIR}/${MANIFEST_FILE}`;

/** BR111.2: the contract reason of one plugin folder issue (file relative to the source root). */
export function folderIssueOf(issue: ReadIssue): PluginReadIssue {
  const file = issue.filePath;
  let reason: PluginReadIssueReason;
  if (issue.reason === 'unsafe-path') reason = 'symlink-outside-root';
  else if (file.endsWith(MANIFEST_SUFFIX)) {
    reason =
      issue.reason === 'too-large'
        ? 'manifest-too-large'
        : issue.reason === 'unsupported-format'
          ? 'manifest-missing-field'
          : 'manifest-invalid-json';
  } else if (file === '.' || !file.includes('/')) reason = 'folder-unreadable';
  else reason = 'contribution-invalid';
  return { file, reason };
}

export interface PluginSourceRead {
  readonly folder: PluginFolderRecord;
  readonly issues: ReadIssue[];
}

/**
 * NFR1.152 entry point: reads one plugin folder source through `base` (the source's limited
 * fs) with the given cursor book. Returns the source failure reason when the root is missing
 * or cannot be listed.
 */
export async function readPluginSource(
  source: SourceInput,
  base: SafeFs,
  cursors: CursorBook,
): Promise<PluginSourceRead | 'folder-missing' | 'read-error'> {
  let realRoot: string;
  try {
    realRoot = await base.realpath(source.location);
  } catch (err) {
    if (isStopped(err)) throw err;
    return isNotFound(err) ? 'folder-missing' : 'read-error';
  }
  const issues: ReadIssue[] = [];
  const ctx: SourceContext = {
    fs: rootedFs(base, source.location, realRoot),
    sourceId: source.sourceId,
    source,
    root: source.location,
    realRoot,
    issues,
    cursors,
  };
  const plugins = await readPluginFolder(ctx);
  if (typeof plugins === 'string') return plugins;
  return {
    folder: {
      sourceId: source.sourceId,
      label: basename(source.location),
      sample: source.kind === 'demo-plugin-folder',
      status: 'ok',
      plugins,
      issues: issues.map(folderIssueOf),
    },
    issues,
  };
}
