// Record reader entry point (NFR11.1, NFR11.2): the only module allowed to interpret AI-DLC
// record files. Other modules import from this file only (ESLint no-restricted-imports).
//
// readSources() never throws for a single source: every source ends as `ok` or `failed`
// (reliability-design.md NFR6.1). Each source has its own 10 s limit and at most two file
// operations in flight (NFR6.8); results arriving after the limit are discarded.
// U2 adds: audit logs through file cursors (BR9, BR10), the other C14 reads (BR15), Git
// history within a 5 s budget inside the 10 s (BR12.5, BR12.6), and a stop signal that makes
// every source stop starting new file reads (BR11.2 mode change).
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { HarnessRecord } from '../../shared/contracts/index.ts';
import { addIssue, type SourceContext } from './context.ts';
import { newCursorBook } from './cursor.ts';
import {
  readHarnessFields,
  readInstalledPlugins,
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
import {
  limitFs,
  MAX_READS_PER_SOURCE,
  SOURCE_TIMEOUT_MS,
  SourceStoppedError,
  withTimeout,
} from './limit.ts';
import { readRemote } from './remote.ts';
import { readRepoBundle } from './repos-json.ts';
import { nodeSafeFs, rootedFs, type SafeFs } from './safe-fs.ts';
import type {
  FileStats,
  IntentRecord,
  ReaderLogger,
  ReaderState,
  ReadIssue,
  ReadOutcome,
  SourceInput,
  SourceReadResult,
  SpaceRecord,
  WorkspaceRecord,
} from './types.ts';
import { listHarnessDirs, listSpaceNames, probeWorkspace } from './workspace.ts';

export type * from './types.ts';
export type { SafeFs, DirEntry, FileInfo, ReadHandle } from './safe-fs.ts';
export { SOURCE_TIMEOUT_MS, MAX_READS_PER_SOURCE } from './limit.ts';
export {
  GIT_BUDGET_MS,
  createReadOnlyGitFs,
  ReadOnlyFsError,
  GitReadAborted,
} from './git-history.ts';
export { createSafeFs, OutsideRootError } from './safe-fs.ts';
export { parseAuditChunk, STAGED_EVENTS, UNIT_EVENTS, UNSTAGED_EVENTS } from './audit.ts';
export { parseState, parseStageChecklist } from './state.ts';
export { MAX_MANIFEST_BYTES } from './intent-extras.ts';
export { parseRules, parseDocumentIndex } from './extras.ts';
export {
  parseRepoBundle,
  stripJsonComments,
  MAX_REPOS_FILE_BYTES,
  MAX_REPOS_ENTRIES,
} from './repos-json.ts';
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
  /** Per-source time limit in milliseconds (default 10 000, NFR6.8). */
  readonly timeoutMs?: number;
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

type OkWithoutTime = Omit<Extract<SourceReadResult, { status: 'ok' }>, 'durationMs'>;

interface SourceRun {
  readonly source: SourceInput;
  readonly fs: SafeFs;
  readonly ctxCursors: ReturnType<typeof newCursorBook>;
  readonly gitCache: GitHistoryCache | undefined;
  readonly signal: AbortSignal;
  gitResult?: GitHistoryCache;
}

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

/** Reads one source; converts every failure into a result value. */
async function readOneSource(run: SourceRun, options: ReadOptions): Promise<SourceReadResult> {
  const { source } = run;
  const started = performance.now();
  const elapsed = (): number => Math.round(performance.now() - started);
  try {
    const result = await readWorkspace(run, options);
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
    const error = err instanceof Error ? err : new Error(String(err));
    options.logger?.error(
      { sourceId: source.sourceId, err: { name: error.name, message: error.message } },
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

const emptyState: ReaderState = { cursors: new Map(), git: new Map() };

/** Reads all sources concurrently; results keep the order of `sources`. */
export async function readSources(
  sources: readonly SourceInput[],
  options: ReadOptions = {},
): Promise<ReadOutcome> {
  const now = options.now ?? (() => new Date());
  const timeoutMs = options.timeoutMs ?? SOURCE_TIMEOUT_MS;
  const previous = options.state ?? emptyState;
  const readStartedAt = now().toISOString();
  const runs: SourceRun[] = [];
  const results = await Promise.all(
    sources.map((source) => {
      const limited = limitFs(
        options.fsFor?.(source) ?? nodeSafeFs,
        options.maxConcurrentReads ?? MAX_READS_PER_SOURCE,
      );
      const stop = new AbortController();
      const onOuterStop = (): void => {
        limited.stop();
        stop.abort();
      };
      if (options.signal?.aborted) onOuterStop();
      else options.signal?.addEventListener('abort', onOuterStop, { once: true });
      const run: SourceRun = {
        source,
        fs: limited.fs,
        ctxCursors: newCursorBook(previous.cursors),
        gitCache: previous.git.get(source.sourceId) as GitHistoryCache | undefined,
        signal: stop.signal,
      };
      runs.push(run);
      const started = performance.now();
      return withTimeout(readOneSource(run, options), timeoutMs, () => {
        limited.stop();
        stop.abort();
        return {
          source,
          status: 'failed',
          failureReason: 'timeout',
          issues: [],
          durationMs: Math.round(performance.now() - started),
        } satisfies SourceReadResult;
      }).finally(() => options.signal?.removeEventListener('abort', onOuterStop));
    }),
  );
  const cursors = new Map<string, unknown>();
  const git = new Map<string, unknown>();
  const fileStats: FileStats = { reused: 0, appended: 0, full: 0 };
  results.forEach((result, i) => {
    const run = runs[i];
    if (!run || result.status !== 'ok') return;
    for (const [id, cursor] of run.ctxCursors.next) cursors.set(id, cursor);
    if (run.gitResult) git.set(run.source.sourceId, run.gitResult);
    fileStats.reused += run.ctxCursors.stats.reused;
    fileStats.appended += run.ctxCursors.stats.appended;
    fileStats.full += run.ctxCursors.stats.full;
  });
  return {
    readStartedAt,
    readFinishedAt: now().toISOString(),
    results,
    state: { cursors, git },
    fileStats,
  };
}
