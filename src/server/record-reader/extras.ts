// The other C14 reads (BR15.1-BR15.5, BR12.6): review copies and stage outputs (listing
// only), rule lines, the DocumentKB index, harness stamp/plugin fields and this computer's
// Claude Code plugin install record. Contents are not interpreted here (U4, U6 do that).
import { join } from 'node:path';
import { addIssue, isOutsideRoot, isStopped, relPath, type SourceContext } from './context.ts';
import { cachedFile, readInsideCapped, TOO_LARGE } from './cursor.ts';
import { DECISION_ROWS_MAX_BYTES, parseDecisionRows } from './deferred-backlog.ts';
import { stampVersion } from './git-history.ts';
import { readHarnessPlugins, type HarnessPluginFields } from './harness-plugins.ts';
import { createSafeFs, isNotFound, type SafeFs } from './safe-fs.ts';
import type {
  CatalogDocument,
  DecisionRow,
  ReviewCopy,
  RuleLine,
  StageOutputFile,
} from './types.ts';

export const PHASES = ['initialization', 'ideation', 'inception', 'construction', 'operation'];
const REVIEW_FILE = /^review-\d+\.md$/;
const SKIP_DIRS = new Set(['reviews', '.aidlc-engine']);

async function listDir(ctx: SourceContext, path: string) {
  try {
    return (await ctx.fs.readdir(path)).filter((e) => !e.name.startsWith('.'));
  } catch (err) {
    if (isNotFound(err)) return [];
    throw err;
  }
}

/** BR15.1 / BR15.2: review copies and stage output files of one record folder (names only). */
export async function listStageFiles(
  ctx: SourceContext,
  recordRel: string,
): Promise<{ reviewCopies: ReviewCopy[]; stageOutputs: StageOutputFile[] }> {
  const reviewCopies: ReviewCopy[] = [];
  const stageOutputs: StageOutputFile[] = [];
  const addStage = async (stageRel: string, stage: string, unit: string | null): Promise<void> => {
    for (const e of await listDir(ctx, join(ctx.root, stageRel))) {
      if (e.isFile)
        stageOutputs.push({ stage, unit, path: relPath(stageRel, e.name), name: e.name });
      else if (e.isDirectory && e.name === 'reviews') {
        for (const r of await listDir(ctx, join(ctx.root, stageRel, 'reviews'))) {
          if (r.isFile && REVIEW_FILE.test(r.name)) {
            reviewCopies.push({ stage, unit, path: relPath(stageRel, 'reviews', r.name) });
          }
        }
      }
    }
  };
  for (const phase of PHASES) {
    const phaseRel = relPath(recordRel, phase);
    for (const child of await listDir(ctx, join(ctx.root, phaseRel))) {
      if (!child.isDirectory || SKIP_DIRS.has(child.name)) continue;
      const childRel = relPath(phaseRel, child.name);
      const inner = await listDir(ctx, join(ctx.root, childRel));
      // construction/<unit>/<stage>/: a unit folder holds only folders.
      const isUnit =
        phase === 'construction' &&
        inner.length > 0 &&
        inner.every((e) => e.isDirectory && e.name !== 'reviews');
      if (!isUnit) {
        await addStage(childRel, child.name, null);
        continue;
      }
      for (const stage of inner) {
        await addStage(relPath(childRel, stage.name), stage.name, child.name);
      }
    }
  }
  const byPath = (a: { path: string }, b: { path: string }) => (a.path < b.path ? -1 : 1);
  return { reviewCopies: reviewCopies.sort(byPath), stageOutputs: stageOutputs.sort(byPath) };
}

const LEARNED = /\s*\(learned (\d{4}-\d{2}-\d{2})\)\s*/;

/** BR15.3: '- ' lines under '## ' headings, without comments; learned marks split off. */
export function parseRules(text: string, file: RuleLine['file'], phase: string | null): RuleLine[] {
  const rules: RuleLine[] = [];
  let heading = '';
  const clean = text.replace(/<!--[\s\S]*?-->/g, '');
  for (const raw of clean.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const h = /^## (.+)$/.exec(line);
    if (h) {
      heading = (h[1] ?? '').trim();
      continue;
    }
    if (!line.startsWith('- ') || heading === '') continue;
    let body = line.slice(2).trim();
    const learned = LEARNED.exec(body);
    const learnedAt = learned?.[1] ?? null;
    if (learned) body = body.replace(LEARNED, ' ');
    // Removed comments leave gaps: collapse runs of spaces.
    body = body.replace(/[ \t]{2,}/g, ' ').trim();
    if (body !== '') rules.push({ file, phase, heading, text: body, learnedAt });
  }
  return rules;
}

/**
 * The file's text; null when missing; false when it could not be read (its one issue is
 * already added). U15 (NFR6.153): the "could not be read" value is no longer the string
 * 'unreadable', which callers took for file text and parsed, adding a second issue for the
 * same file (a JSON file linked outside the root gave unsafe-path and unreadable-file).
 */
async function readOptionalText(ctx: SourceContext, rel: string): Promise<string | null | false> {
  try {
    // U31 (BR314.2): memory files, the DocumentKB index and the harness JSON files are read at
    // most limit + 1 bytes; one over 64 MiB is left out (its too-large issue is already added).
    const text = await readInsideCapped(ctx, rel, join(ctx.root, rel));
    return text === TOO_LARGE ? false : text;
  } catch (err) {
    if (isNotFound(err)) return null;
    if ((err as { name?: unknown }).name === 'SourceStoppedError') throw err;
    addIssue(ctx, rel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
    return false;
  }
}

/** BR15.3 for one space: org/team/project and memory/phases/*.md. */
export async function readSpaceRules(ctx: SourceContext, space: string): Promise<RuleLine[]> {
  const memoryRel = relPath('aidlc', 'spaces', space, 'memory');
  const files: Array<{ rel: string; file: RuleLine['file']; phase: string | null }> = [
    'org',
    'team',
    'project',
  ].map((name) => ({
    rel: relPath(memoryRel, `${name}.md`),
    file: name as RuleLine['file'],
    phase: null,
  }));
  for (const e of await listDir(ctx, join(ctx.root, memoryRel, 'phases'))) {
    if (e.isFile && e.name.endsWith('.md')) {
      files.push({
        rel: relPath(memoryRel, 'phases', e.name),
        file: 'phase',
        phase: e.name.slice(0, -3),
      });
    }
  }
  const out: RuleLine[] = [];
  for (const f of files.sort((a, b) => (a.rel < b.rel ? -1 : 1))) {
    const rules = await cachedFile(ctx, f.rel, join(ctx.root, f.rel), async () => {
      const text = await readOptionalText(ctx, f.rel);
      return typeof text === 'string' ? parseRules(text, f.file, f.phase) : [];
    });
    out.push(...rules);
  }
  return out;
}

const strictUtf8 = new TextDecoder('utf-8', { fatal: true });
const withoutBom = (text: string): string => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

/** The deferred-backlog text, or the issue that stopped it (BR325.1, SC-1). */
async function readDecisionText(
  ctx: SourceContext,
  rel: string,
): Promise<string | 'missing' | 'issue'> {
  let handle;
  try {
    handle = await ctx.fs.openInside(join(ctx.root, rel));
  } catch (err) {
    if (isStopped(err)) throw err;
    if (isNotFound(err)) return 'missing';
    addIssue(ctx, rel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
    return 'issue';
  }
  try {
    const info = await handle.stat();
    if (info.size > DECISION_ROWS_MAX_BYTES) {
      addIssue(ctx, rel, 'too-large');
      return 'issue';
    }
    // At most limit + 1 bytes: a file that grew after stat is refused, never read whole.
    const bytes = await handle.read(0, Math.min(info.size, DECISION_ROWS_MAX_BYTES + 1));
    if (bytes.length > DECISION_ROWS_MAX_BYTES) {
      addIssue(ctx, rel, 'too-large');
      return 'issue';
    }
    return withoutBom(strictUtf8.decode(bytes));
  } catch (err) {
    if (isStopped(err)) throw err;
    addIssue(ctx, rel, 'unreadable-file');
    return 'issue';
  } finally {
    await handle.close();
  }
}

/**
 * U32 (C60, BR325.1-BR325.2, security-design.md SC-1): the "결정 필요" rows of one space's
 * knowledge/aidlc-shared/deferred-backlog.md. The path is fixed pieces and the space folder
 * name only. The file is opened inside the root (a link leading outside is an unsafe-path
 * issue), refused over 64 KiB by its size or by a longer read (too-large) and decoded as strict
 * UTF-8 (unreadable-file); each of these drops that one file only. A missing file is no issue.
 * Nothing is written, and only the item cells' titles leave this function.
 */
export async function readSpaceDecisionRows(
  ctx: SourceContext,
  space: string,
): Promise<DecisionRow[]> {
  const rel = relPath('aidlc', 'spaces', space, 'knowledge', 'aidlc-shared', 'deferred-backlog.md');
  return cachedFile(ctx, rel, join(ctx.root, rel), async () => {
    const text = await readDecisionText(ctx, rel);
    if (text === 'missing' || text === 'issue') return [];
    return parseDecisionRows(text, ctx.sourceId, rel);
  });
}

const fileName = (path: string): string => path.split(/[/\\]/).pop() ?? path;
const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
};

/** BR15.4: rows of documentkb/index.json without removed_at. Null when the file is broken. */
export function parseDocumentIndex(text: string): CatalogDocument[] | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const docs = (value as { documents?: unknown } | null)?.documents;
  if (!Array.isArray(docs)) return null;
  const out: CatalogDocument[] = [];
  for (const row of docs as Array<Record<string, unknown>>) {
    if (typeof row !== 'object' || row === null || typeof row.id !== 'string') continue;
    if (row.removed_at !== undefined) continue;
    const source = row.source as { path?: unknown } | undefined;
    const title = typeof source?.path === 'string' ? fileName(source.path) : row.id;
    const ids = row.related_intent_ids;
    out.push({
      documentId: row.id,
      title,
      kind: extensionOf(title),
      linkedIntentUuids: Array.isArray(ids)
        ? ids.filter((x): x is string => typeof x === 'string')
        : null,
      lastSyncedAt: typeof row.indexed_at === 'string' ? row.indexed_at : null,
    });
  }
  return out;
}

export async function readSpaceDocuments(
  ctx: SourceContext,
  space: string,
): Promise<CatalogDocument[]> {
  const rel = relPath('aidlc', 'spaces', space, 'knowledge', 'documentkb', 'index.json');
  return cachedFile(ctx, rel, join(ctx.root, rel), async () => {
    const text = await readOptionalText(ctx, rel);
    if (typeof text !== 'string') return [];
    const docs = parseDocumentIndex(text);
    if (docs === null) {
      addIssue(ctx, rel, 'unreadable-file');
      return [];
    }
    return docs;
  });
}

const HARNESS_NAMES: Readonly<Record<string, string>> = {
  '.claude': 'claude',
  '.kiro': 'kiro',
  '.codex': 'codex',
  '.cursor': 'cursor',
  '.aidlc': 'opencode',
};

export const stampPathOf = (harnessDir: string): string =>
  relPath(harnessDir, 'tools', 'data', 'aidlc-stamp.json');

/** Plugin names from `enabledPlugins` (object of name -> true, or a list). */
export function pluginNames(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === 'string');
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, on]) => on === true)
      .map(([name]) => name);
  }
  return [];
}

/**
 * U6 BR52.1: plugin names written as false in an `enabledPlugins` object (selected in the
 * committed settings but switched off). A list form has no false names.
 */
export function disabledPluginNames(value: unknown): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [];
  return Object.entries(value as Record<string, unknown>)
    .filter(([, on]) => on === false)
    .map(([name]) => name);
}

/** U6 BR52.1: `enabledPlugins` that is present but neither an object nor a list. */
const isBadPluginShape = (value: unknown): boolean =>
  value !== undefined && (typeof value !== 'object' || value === null);

async function readJsonFile(ctx: SourceContext, rel: string): Promise<unknown> {
  return cachedFile(ctx, rel, join(ctx.root, rel), async () => {
    const text = await readOptionalText(ctx, rel);
    if (typeof text !== 'string') return undefined;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      addIssue(ctx, rel, 'unreadable-file');
      return undefined;
    }
  });
}

export interface HarnessFields extends HarnessPluginFields {
  readonly harness: string;
  readonly harnessDir: string;
  readonly stamp: { frameworkVersion: string; distribution: string } | null;
  readonly enabledPlugins: string[];
  /** U6 BR52.1. */
  readonly disabledPlugins: string[];
  readonly selectedPlugins: string[];
}

/**
 * BR12.6: stamp value and plugin fields of each harness folder (history is added later).
 * U6 BR52.1: false entries of `enabledPlugins` are kept as disabledPlugins, and an
 * `enabledPlugins` that is neither an object nor a list makes the settings file an
 * unreadable-file issue (the same judgement as the Claude Code plugin tool). The shape issue
 * is added on every read, outside the cached parse, so a reused file still reports it once.
 * U15 BR110: harness.json is still read once here; that one result (and whether it reported
 * the file) gives the .claude plugin selection, beside the compose stamps and graph nodes.
 */
export async function readHarnessFields(
  ctx: SourceContext,
  harnessDirs: readonly string[],
): Promise<HarnessFields[]> {
  const out: HarnessFields[] = [];
  for (const dir of harnessDirs) {
    const stampRaw = (await readJsonFile(ctx, stampPathOf(dir))) as
      Record<string, unknown> | undefined;
    const version = stampRaw ? stampVersion(JSON.stringify(stampRaw)) : null;
    const settingsRel = relPath(dir, 'settings.json');
    const settings = (await readJsonFile(ctx, settingsRel)) as
      { enabledPlugins?: unknown } | null | undefined;
    const enabledRaw =
      typeof settings === 'object' && settings !== null ? settings.enabledPlugins : undefined;
    if (isBadPluginShape(enabledRaw)) addIssue(ctx, settingsRel, 'unreadable-file');
    const harnessRel = relPath(dir, 'tools', 'data', 'harness.json');
    const harnessFrom = ctx.issues.length;
    const harnessValue = await readJsonFile(ctx, harnessRel);
    const harnessData = harnessValue as { plugins?: unknown } | null | undefined;
    const reported = ctx.issues.slice(harnessFrom).some((i) => i.filePath === harnessRel);
    const plugins = await readHarnessPlugins(
      ctx,
      dir,
      { value: harnessValue, reported },
      harnessFrom,
    );
    out.push({
      harness: HARNESS_NAMES[dir] ?? 'unknown',
      harnessDir: dir,
      stamp:
        version !== null
          ? {
              frameworkVersion: version,
              distribution: typeof stampRaw?.distribution === 'string' ? stampRaw.distribution : '',
            }
          : null,
      enabledPlugins: pluginNames(enabledRaw),
      disabledPlugins: disabledPluginNames(enabledRaw),
      selectedPlugins: pluginNames(harnessData?.plugins),
      ...plugins,
    });
  }
  return out;
}

export const INSTALLED_PLUGINS_REL = join('plugins', 'installed_plugins.json');

/**
 * BR15.5 / NFR5.4: plugin keys ('name@marketplace') installed on this computer, read through a
 * safe fs rooted at <home>/.claude. Missing or broken -> null; a link leading outside -> null
 * and `unsafe: true` (counted as an unsafe-path issue by the caller).
 */
export async function readInstalledPlugins(
  claudeHome: string,
  base?: SafeFs,
): Promise<{ plugins: string[] | null; unsafe: boolean }> {
  let text: string;
  try {
    const fs = await createSafeFs(claudeHome, base);
    text = await fs.readInside(join(claudeHome, INSTALLED_PLUGINS_REL));
  } catch (err) {
    return { plugins: null, unsafe: isOutsideRoot(err) };
  }
  try {
    const plugins = (JSON.parse(text) as { plugins?: unknown }).plugins;
    if (typeof plugins !== 'object' || plugins === null || Array.isArray(plugins)) {
      return { plugins: null, unsafe: false };
    }
    return { plugins: Object.keys(plugins).sort(), unsafe: false };
  } catch {
    return { plugins: null, unsafe: false };
  }
}
