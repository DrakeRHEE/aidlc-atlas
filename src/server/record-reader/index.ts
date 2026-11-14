// Record reader entry point (NFR11.1, NFR11.2): the only module allowed to interpret AI-DLC
// record files. Other modules import from this file only (ESLint no-restricted-imports).
//
// readSources() never throws for a single source: every source ends as `ok` or `failed`
// (reliability-design.md NFR6.1). Each source has at most two file operations in flight
// (NFR6.8); results arriving after its stop are discarded.
// U2 adds: audit logs through file cursors (BR9, BR10), the other C14 reads (BR15), Git
// history within a 5 s budget (BR12.5, BR12.6), and a stop signal that makes every source stop
// starting new file reads (BR11.2 mode change).
// U31 (BR312.1, BR312.5, BR312.6, functional-spec.md 4.0): startSourceReads() gives one read
// handle per source at once - its promise (never rejecting), its progress, its stall question
// and its stop. A source's time limit is now 10 s without progress (a settled file operation),
// so a large source that keeps moving is read to the end. A source that fails keeps its
// previous cursors joined with the ones it finished (the next read starts from there).
// readSources() is the thin wrapper that waits for every handle (its callers are unchanged).
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { HarnessRecord, LargeFile } from '../../shared/contracts/index.ts';
import { errorFields } from '../error-fields.ts';
import { addIssue, type SourceContext } from './context.ts';
import { newCursorBook } from './cursor.ts';
import {
  readHarnessFields,
  readInstalledPlugins,
  readSpaceDecisionRows,
  readSpaceDocuments,
  readSpaceRules,
  stampPathOf,
} from './extras.ts';
import {
  GIT_BUDGET_MS,
  readGitHistory,
  type GitFsOptions,
  type GitHistoryCache,
} from './git-history.ts';
import { readSpaceIntents } from './intents.ts';
import { limitFs, MAX_READS_PER_SOURCE, SOURCE_STALL_MS, SourceStoppedError } from './limit.ts';
import type { SizeAllowance } from './limits.ts';
import { readPluginSource } from './plugins.ts';
import { ProgressClock, ProgressCounter, type ClockPort, type ProgressValues } from './progress.ts';
import { readRemote } from './remote.ts';
import { readRepoBundle } from './repos-json.ts';
import { nodeSafeFs, rootedFs, type SafeFs } from './safe-fs.ts';
import { isPluginFolderKind } from './types.ts';
import type {
  DecisionRow,
  FileStats,
  IntentRecord,
  PluginFolderReadResult,
  ReaderLogger,
  ReaderState,
  ReadIssue,
  ReadOutcome,
  SourceInput,
  SourceReadResult,
  SourceReaderState,
  SpaceRecord,
  WorkspaceReadResult,
  WorkspaceRecord,
} from './types.ts';
import { listHarnessDirs, listSpaceNames, probeWorkspace } from './workspace.ts';

export type * from './types.ts';
// U15: runtime helpers of the plugin folder result branch (types.ts is otherwise type-only).
export { isPluginFolderKind, isWorkspaceResult } from './types.ts';
export type { SafeFs, DirEntry, FileInfo, ReadHandle } from './safe-fs.ts';
export { SOURCE_TIMEOUT_MS, SOURCE_STALL_MS, MAX_READS_PER_SOURCE } from './limit.ts';
// U31 (BR312, BR313, BR314): the progress clock and counter, the audit piece splitter, the size
// limits and the cursor shapes (the read cache stores and checks them).
export { ProgressClock, ProgressCounter, type ClockPort, type ProgressValues } from './progress.ts';
export { splitChunk, startState, type ChunkState, type LineSpan } from './audit-chunks.ts';
export {
  AUDIT_CHUNK_BYTES,
  AUDIT_SUB_READ_BYTES,
  MAX_AUDIT_LINE_BYTES,
  MAX_RECORD_FILE_BYTES,
  MAX_WHOLE_PARSE_BYTES,
  TAIL_DIGEST_BYTES,
  fileLimit,
  type SizeAllowance,
} from './limits.ts';
export type { AuditCursor, FileCursor, TextCursor } from './cursor.ts';
export {
  GIT_BUDGET_MS,
  createReadOnlyGitFs,
  ReadOnlyFsError,
  GitReadAborted,
  type GitHistoryCache,
} from './git-history.ts';
export { createSafeFs, OutsideRootError } from './safe-fs.ts';
export { parseAuditChunk, STAGED_EVENTS, UNIT_EVENTS, UNSTAGED_EVENTS } from './audit.ts';
export { parseState, parseStageChecklist } from './state.ts';
export { MAX_MANIFEST_BYTES } from './intent-extras.ts';
export { parseRules, parseDocumentIndex } from './extras.ts';
// U32 (C60): the deferred-backlog row parse and its size limit.
export { DECISION_ROWS_MAX_BYTES, parseDecisionRows } from './deferred-backlog.ts';
export {
  parseRepoBundle,
  stripJsonComments,
  MAX_REPOS_FILE_BYTES,
  MAX_REPOS_ENTRIES,
} from './repos-json.ts';
// U15 (C30): plugin folder and harness plugin file reading, limits and the issue rule.
export {
  readPluginSource,
  MAX_PLUGIN_MANIFEST_BYTES,
  FRONTMATTER_HEAD_BYTES,
  MAX_COMPOSE_STAMP_BYTES,
  MAX_STAGE_GRAPH_BYTES,
  MAX_PLUGINS_PER_FOLDER,
  MAX_FILES_PER_PLUGIN_KIND,
  MAX_COMPOSE_STAMPS,
  MAX_PLUGIN_CANDIDATES,
  type PluginSourceRead,
} from './plugins.ts';
export {
  isHarnessPluginFile,
  readHarnessPlugins,
  CLAUDE_HARNESS_DIR,
  type HarnessPluginFields,
} from './harness-plugins.ts';
export { newCursorBook, type CursorBook } from './cursor.ts';
// U9 (C18): one intent's trace records, read on first need (ADR-004), with their own limiter.
export type { RootedFs } from './safe-fs.ts';
export {
  readIntentTrace,
  statIntentTrace,
  MAX_TRACE_FILE_BYTES,
  MAX_SUMMARY_BYTES,
  MAX_TRACE_FILES,
  MAX_INTENT_TRACE_BYTES,
  TRACE_TIMEOUT_MS,
  type IntentTraceRecords,
  type TraceCoverageLine,
  type TraceFileStat,
  type TraceIdEntry,
  type TraceReadOptions,
  type TraceRecordFile,
  type TraceTarget,
  type VerificationMatrixRow,
} from './trace.ts';
export {
  createTraceLimiter,
  isAbortError,
  traceAbortError,
  TRACE_READS_PER_SOURCE,
  type TraceLimiter,
} from './trace-limit.ts';

export interface ReadOptions {
  /**
   * Per-source time limit in milliseconds (default 10 000, NFR6.8). U31 (BR312.1): the time
   * without progress after which a source is stopped as timeout.
   */
  readonly timeoutMs?: number;
  /** U31: the clock and timers of the progress clocks (tests drive them by hand). */
  readonly clock?: ClockPort;
  /** U31 (BR312.5): each source's own reader state; preferred over `state` when given. */
  readonly sourceStates?: ReadonlyMap<string, SourceReaderState>;
  /** U31 (BR313.2): sources whose cursors came from the read cache (opened once first). */
  readonly verify?: ReadonlySet<string>;
  /** U31 (BR314.3): allowed large files by sourceId, then by relative path. */
  readonly allowLarge?: ReadonlyMap<string, ReadonlyMap<string, SizeAllowance>>;
  /** Maximum concurrent file operations per source (default 2). */
  readonly maxConcurrentReads?: number;
  /** File access for a source. Tests inject stalled or counting implementations here. */
  readonly fsFor?: (source: SourceInput) => SafeFs;
  readonly logger?: ReaderLogger;
  readonly now?: () => Date;
  /** U2: cursors and Git caches from the previous read's outcome. */
  readonly state?: ReaderState;
  /** U2: stops every source from starting new reads (mode change, BR11.2). */
  readonly signal?: AbortSignal;
  /** U2: folder holding this computer's Claude Code data (default <home>/.claude). */
  readonly claudeHome?: string;
  /** U2: Git history budget per source (default 5 000 ms, NFR2.15). */
  readonly gitBudgetMs?: number;
  /** U2: test hooks for the read-only Git fs. */
  readonly gitFs?: (source: SourceInput) => GitFsOptions | undefined;
}

// U15 (reliability-design.md section 2): the workspace success branch only.
type OkWithoutTime = Omit<WorkspaceReadResult, 'durationMs'>;

interface SourceRun {
  readonly source: SourceInput;
  readonly fs: SafeFs;
  readonly ctxCursors: ReturnType<typeof newCursorBook>;
  readonly gitCache: GitHistoryCache | undefined;
  readonly signal: AbortSignal;
  gitResult?: GitHistoryCache;
}

/** U32 (C60): the optional field, present only when the space has rows. */
const withDecisionRows = (rows: readonly DecisionRow[]): Pick<SpaceRecord, 'decisionRows'> =>
  rows.length > 0 ? { decisionRows: rows } : {};

function attachAuthors(spaces: SpaceRecord[], authors: GitHistoryCache['authors']): SpaceRecord[] {
  return spaces.map((space) => ({
    ...space,
    intents: space.intents.map((intent): IntentRecord => ({
      ...intent,
      auditFiles: (intent.auditFiles ?? []).map((file) => {
        const found = authors.get(file.file);
        return {
          ...file,
          firstCommitAuthor: found?.author ?? null,
          ...(found?.author ? {} : { authorUnknownReason: found?.reason ?? 'no-git' }),
        };
      }),
    })),
  }));
}

async function readWorkspace(
  run: SourceRun,
  options: ReadOptions,
): Promise<OkWithoutTime | 'folder-missing' | 'no-aidlc-records'> {
  const { source, fs } = run;
  const root = source.location;
  const probe = await probeWorkspace(fs, root);
  if (probe !== 'ok') return probe;

  const issues: ReadIssue[] = [];
  const realRoot = await fs.realpath(root);
  const ctx: SourceContext = {
    fs: rootedFs(fs, root, realRoot),
    sourceId: source.sourceId,
    source,
    root,
    realRoot,
    issues,
    cursors: run.ctxCursors,
  };
  const [remote, harnessDirs, spaceNames, repositories] = await Promise.all([
    readRemote(ctx),
    listHarnessDirs(fs, root),
    listSpaceNames(fs, root),
    readRepoBundle(ctx),
  ]);
  const spaces: SpaceRecord[] = await Promise.all(
    spaceNames.map(async (name) => ({
      name,
      ...(await readSpaceIntents(ctx, name)),
      rules: await readSpaceRules(ctx, name),
      documents: await readSpaceDocuments(ctx, name),
      // U32 (C60): the deferred-backlog "결정 필요" rows, only when there are some.
      ...withDecisionRows(await readSpaceDecisionRows(ctx, name)),
    })),
  );
  const harnessFields = await readHarnessFields(ctx, harnessDirs);

  // Git history: first-commit authors of every audit file and stamp histories (5 s budget).
  const targets = spaces.flatMap((s) =>
    s.intents.flatMap((i) => (i.auditFiles ?? []).map((f) => f.file)),
  );
  const stampPaths = harnessFields
    .filter((h) => h.stamp !== null)
    .map((h) => stampPathOf(h.harnessDir));
  const gitFs = options.gitFs?.(source);
  const history = await readGitHistory({
    root,
    targets,
    stampPaths,
    ...(run.gitCache ? { cache: run.gitCache } : {}),
    budgetMs: options.gitBudgetMs ?? GIT_BUDGET_MS,
    signal: run.signal,
    ...(gitFs ? { fs: gitFs } : {}),
  });
  run.gitResult = history;

  let installedHere: string[] | null = null;
  if (source.kind === 'local') {
    const installed = await readInstalledPlugins(options.claudeHome ?? join(homedir(), '.claude'));
    installedHere = installed.plugins;
    if (installed.unsafe) addIssue(ctx, '~/.claude/plugins/installed_plugins.json', 'unsafe-path');
  }
  const harnesses: HarnessRecord[] = harnessFields.map((h) => ({
    ...h,
    stampHistory: history.stamps.get(stampPathOf(h.harnessDir)) ?? [],
    installedHere: h.harness === 'claude' ? installedHere : null,
  }));

  const workspace: WorkspaceRecord = {
    sourceId: source.sourceId,
    rootPath: root,
    realRootPath: realRoot,
    remote: remote.remote,
    remoteSource: remote.remoteSource,
    markerDisplayName: remote.markerDisplayName,
    folderName: basename(root),
    harnessDirs,
    spaces: attachAuthors(spaces, history.authors),
    harnesses,
    repositories,
  };
  return { source, status: 'ok', issues, workspace };
}

/**
 * U15 (BR107.5, security-design.md section 1): a plugin folder source branches off before any
 * workspace probe; it is read through the source's own limited fs and cursor book.
 */
async function readPluginFolderSource(
  run: SourceRun,
): Promise<Omit<PluginFolderReadResult, 'durationMs'> | 'folder-missing' | 'read-error'> {
  const read = await readPluginSource(run.source, run.fs, run.ctxCursors);
  if (typeof read === 'string') return read;
  return {
    source: run.source,
    status: 'ok',
    resultKind: 'plugin-folder',
    folder: read.folder,
    issues: read.issues,
  };
}

/** Reads one source; converts every failure into a result value. */
async function readOneSource(run: SourceRun, options: ReadOptions): Promise<SourceReadResult> {
  const { source } = run;
  const started = performance.now();
  const elapsed = (): number => Math.round(performance.now() - started);
  try {
    const result = isPluginFolderKind(source.kind)
      ? await readPluginFolderSource(run)
      : await readWorkspace(run, options);
    if (typeof result === 'string') {
      return { source, status: 'failed', failureReason: result, issues: [], durationMs: elapsed() };
    }
    return { ...result, durationMs: elapsed() };
  } catch (err) {
    if (err instanceof SourceStoppedError) {
      return {
        source,
        status: 'failed',
        failureReason: 'timeout',
        issues: [],
        durationMs: elapsed(),
      };
    }
    // U31 (BR318.2): the name, code and kind only; a message may hold record text.
    options.logger?.error(
      { event: 'source-read-failed', sourceId: source.sourceId, ...errorFields(err) },
      'source read failed',
    );
    return {
      source,
      status: 'failed',
      failureReason: 'read-error',
      issues: [],
      durationMs: elapsed(),
    };
  }
}

/** The real clock of the progress clocks (performance.now and the global timers). */
export const realClock: ClockPort = {
  now: () => performance.now(),
  setTimer: (run, ms) => setTimeout(run, ms),
  clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/** U31: what one source's read ended with. */
export interface SourceRunOutcome {
  readonly result: SourceReadResult;
  /**
   * The source's reader state for the next read: ok -> the cursors this read kept; failed ->
   * the previous cursors joined with the ones it finished, the latter winning (BR312.5).
   */
  readonly state: SourceReaderState;
  readonly fileStats: FileStats;
  /** BR314.1: the files this read left out for their size. */
  readonly largeFiles: readonly LargeFile[];
  /** UTC ISO 8601. */
  readonly finishedAt: string;
}

/** U31 (functional-spec.md 4.0): one source's running read. */
export interface SourceReadHandle {
  readonly source: SourceInput;
  /** Settles once with the outcome; never rejects. */
  readonly done: Promise<SourceRunOutcome>;
  /** True once `done` has settled. */
  isDone(): boolean;
  /** The outcome once it is known (synchronously, also right after stall()); else null. */
  peek(): SourceRunOutcome | null;
  /** The clock time of the last progress (the start counts). */
  lastProgressAt(): number;
  /** BR312.6: how far the read has come. */
  progress(): ProgressValues;
  /** BR312.2: true when the source had no progress for the stall time at `at` (clock time). */
  isStalled(at: number): boolean;
  /** BR312.2: ends the read now as timeout (the manager's on-time decision). */
  stall(): void;
  /** Stops the read (mode change, cache clear, source removal); its result is to be dropped. */
  abort(): void;
}

const emptyState: ReaderState = { cursors: new Map(), git: new Map() };

function stateOf(options: ReadOptions, sourceId: string): SourceReaderState {
  const own = options.sourceStates?.get(sourceId);
  if (own) return own;
  const merged = options.state ?? emptyState;
  return { cursors: merged.cursors, git: merged.git.get(sourceId) };
}

/** BR312.5: the previous cursors of this source with the ones this read finished on top. */
function joinedCursors(
  prev: ReadonlyMap<string, unknown>,
  next: ReadonlyMap<string, unknown>,
  sourceId: string,
): Map<string, unknown> {
  const own = new Map<string, unknown>();
  const prefix = `${sourceId}:`;
  for (const [id, cursor] of prev) if (id.startsWith(prefix)) own.set(id, cursor);
  for (const [id, cursor] of next) own.set(id, cursor);
  return own;
}

function outcomeOf(
  run: SourceRun,
  prev: SourceReaderState,
  result: SourceReadResult,
  finishedAt: string,
): SourceRunOutcome {
  const book = run.ctxCursors;
  const state: SourceReaderState =
    result.status === 'ok'
      ? { cursors: new Map(book.next), git: run.gitResult ?? prev.git }
      : { cursors: joinedCursors(prev.cursors, book.next, run.source.sourceId), git: prev.git };
  return {
    result,
    state,
    fileStats: { ...book.stats },
    largeFiles: [...book.largeFiles],
    finishedAt,
  };
}

/** U31: starts every source's read at once and gives its handle (same order as `sources`). */
export function startSourceReads(
  sources: readonly SourceInput[],
  options: ReadOptions = {},
): SourceReadHandle[] {
  return sources.map((source) => startOne(source, options));
}

function startOne(source: SourceInput, options: ReadOptions): SourceReadHandle {
  const now = options.now ?? (() => new Date());
  const clock = options.clock ?? realClock;
  const prev = stateOf(options, source.sourceId);
  const counter = new ProgressCounter();
  let settled: SourceRunOutcome | null = null;
  let settle!: (outcome: SourceRunOutcome) => void;
  const done = new Promise<SourceRunOutcome>((resolve) => {
    settle = resolve;
  });
  // BR312.1: the start counts as the first progress; the stall callback runs from a timer only.
  const progressClock = new ProgressClock(clock, options.timeoutMs ?? SOURCE_STALL_MS, () =>
    onStall(),
  );
  const limited = limitFs(
    options.fsFor?.(source) ?? nodeSafeFs,
    options.maxConcurrentReads ?? MAX_READS_PER_SOURCE,
    () => progressClock.tick(),
  );
  const stop = new AbortController();
  const halt = (): void => {
    limited.stop();
    stop.abort();
  };
  const run: SourceRun = {
    source,
    fs: limited.fs,
    ctxCursors: newCursorBook(prev.cursors, {
      verify: options.verify?.has(source.sourceId) ?? false,
      allow: options.allowLarge?.get(source.sourceId) ?? new Map(),
      progress: counter,
    }),
    gitCache: prev.git as GitHistoryCache | undefined,
    signal: stop.signal,
  };
  const started = performance.now();
  const finish = (result: SourceReadResult): void => {
    if (settled !== null) return;
    progressClock.stop();
    options.signal?.removeEventListener('abort', halt);
    settled = outcomeOf(run, prev, result, now().toISOString());
    settle(settled);
  };
  const onStall = (): void => {
    // BR312.1: no progress for the stall time - stop the source; late operations are ignored.
    halt();
    finish({
      source,
      status: 'failed',
      failureReason: 'timeout',
      issues: [],
      durationMs: Math.round(performance.now() - started),
    });
  };
  if (options.signal?.aborted) halt();
  else options.signal?.addEventListener('abort', halt, { once: true });
  void readOneSource(run, options).then(finish);
  return {
    source,
    done,
    isDone: () => settled !== null,
    peek: () => settled,
    lastProgressAt: () => progressClock.lastProgress,
    progress: () => counter.values(),
    isStalled: (at) => settled === null && progressClock.isStalled(at),
    stall: () => progressClock.markStalled(),
    abort: halt,
  };
}

/** Reads all sources concurrently; results keep the order of `sources`. */
export async function readSources(
  sources: readonly SourceInput[],
  options: ReadOptions = {},
): Promise<ReadOutcome> {
  const now = options.now ?? (() => new Date());
  const readStartedAt = now().toISOString();
  const outcomes = await Promise.all(startSourceReads(sources, options).map((h) => h.done));
  const cursors = new Map<string, unknown>();
  const git = new Map<string, unknown>();
  const fileStats: FileStats = { reused: 0, appended: 0, full: 0 };
  for (const outcome of outcomes) {
    for (const [id, cursor] of outcome.state.cursors) cursors.set(id, cursor);
    if (outcome.state.git !== undefined) git.set(outcome.result.source.sourceId, outcome.state.git);
    if (outcome.result.status !== 'ok') continue;
    fileStats.reused += outcome.fileStats.reused;
    fileStats.appended += outcome.fileStats.appended;
    fileStats.full += outcome.fileStats.full;
  }
  return {
    readStartedAt,
    readFinishedAt: now().toISOString(),
    results: outcomes.map((o) => o.result),
    state: { cursors, git },
    fileStats,
  };
}
