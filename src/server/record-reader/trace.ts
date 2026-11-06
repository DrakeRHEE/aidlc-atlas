// U9 per-intent trace read (C18 readIntentTrace; BR90.1-BR90.4; performance-design.md section
// 1; security-design.md section 1; reliability-design.md sections 1-2). Called by TraceIndex the
// first time an intent's chain is needed - never at start-up or on a re-read (ADR-004).
//
// Only fixed paths below the intent record folder are read (BR90.1):
//   inception/{requirements-analysis,user-stories,domain-design,units-generation}/traceability.json
//   construction/<unit>/{functional-design,nfr-requirements,nfr-design,infrastructure-design,
//     code-generation}/traceability.json
//   construction/build-and-test/build-and-test-summary.md
// <unit> folder names come from readdir and are never stage names, hidden or path-like. One
// file = one limiter place for openInside (realpath + open, refused outside the root) -> stat
// -> read(0, min(size, limit + 1)) -> close in finally, so no buffer is ever bigger than the
// file and a size that changed after stat still cannot exceed the limit. Files are read one
// after the other inside an intent (many intents run side by side), which keeps the 16 MB
// budget deterministic. Nothing throws for a single file: problems become ReadIssues. Only an
// aborted snapshot signal throws (AbortError); the intent's own time limit marks the files
// not read yet as unreadable-file and returns what was read (NFR6.32).
import { posix } from 'node:path';
import { isNotFound, OutsideRootError, type FileInfo, type RootedFs } from './safe-fs.ts';
import { isAbortError, traceAbortError, type TraceLimiter } from './trace-limit.ts';
import type { ReadIssue, ReadIssueReason } from './types.ts';

/** security-design.md section 1: the four read limits. */
export const MAX_TRACE_FILE_BYTES = 1024 * 1024;
export const MAX_SUMMARY_BYTES = 2 * 1024 * 1024;
export const MAX_TRACE_FILES = 200;
export const MAX_INTENT_TRACE_BYTES = 16 * 1024 * 1024;
/** reliability-design.md section 2: one intent's time limit. */
export const TRACE_TIMEOUT_MS = 10_000;

export const INCEPTION_TRACE_STAGES = [
  'requirements-analysis',
  'user-stories',
  'domain-design',
  'units-generation',
] as const;
export const UNIT_TRACE_STAGES = [
  'functional-design',
  'nfr-requirements',
  'nfr-design',
  'infrastructure-design',
  'code-generation',
] as const;
/** Construction folders named after a stage are never unit folders (BR90.1, review R-03). */
export const CONSTRUCTION_STAGE_FOLDERS: ReadonlySet<string> = new Set([
  ...UNIT_TRACE_STAGES,
  'build-and-test',
  'ci-pipeline',
  'units-generation',
  'delivery-planning',
]);

const TRACE_FILE = 'traceability.json';
export const SUMMARY_PATH = 'construction/build-and-test/build-and-test-summary.md';
export const MATRIX_HEADING = '## Target Verification Matrix';
/** BR90.4: the matrix columns, by position (the earlier record format). */
const MATRIX_COLUMNS = 7;

/** Where one intent's records are (built by TraceIndex from the snapshot, never a request). */
export interface TraceTarget {
  readonly sourceId: string;
  /** Workspace root (absolute), the root the RootedFs is bound to. */
  readonly workspaceRoot: string;
  /** Intent record folder relative to the workspace root, POSIX separators. */
  readonly intentDirRelative: string;
}

export interface TraceReadOptions {
  /** createSafeFs(workspaceRoot) of the intent's source. */
  readonly fs: RootedFs;
  readonly limiter: TraceLimiter;
  /** The snapshot's signal: aborting it throws AbortError. */
  readonly signal: AbortSignal;
  /** The intent's own time limit (default 10 s). */
  readonly timeoutMs?: number;
}

export interface TraceIdEntry {
  readonly id: string;
  readonly kind: string;
  readonly of: string | null;
}

export interface TraceCoverageLine {
  readonly id: string;
  readonly status: string;
  readonly target: string;
}

/** C18 files[]: one traceability.json as read (values unchanged). */
export interface TraceRecordFile {
  /** Relative to the intent record folder. */
  readonly relativePath: string;
  readonly stage: string;
  readonly unit: string | null;
  /** requirements-analysis files only. */
  readonly ids: readonly TraceIdEntry[];
  readonly upstreamIds: readonly string[];
  readonly coverage: readonly TraceCoverageLine[];
}

/** C18 matrix.rows[]: one row of the Target Verification Matrix. */
export interface VerificationMatrixRow {
  readonly lineNumber: number;
  readonly targetId: string;
  readonly source: string;
  readonly expected: string;
  readonly actual: string;
  readonly evidence: string;
  readonly owningStage: string;
  readonly verdict: string;
}

/** Size and time of one candidate file (size -1: could not be opened). */
export interface TraceFileStat {
  readonly relativePath: string;
  readonly size: number;
  readonly mtimeMs: number;
}

/** C18 result. */
export interface IntentTraceRecords {
  readonly files: readonly TraceRecordFile[];
  /** Added by U9 (C18): unit folder names below construction/, by name. */
  readonly unitFolders: readonly string[];
  readonly matrix: {
    readonly relativePath: string | null;
    readonly rows: readonly VerificationMatrixRow[];
  };
  /** filePath relative to the workspace root (TraceIndex makes it intent-relative). */
  readonly issues: readonly ReadIssue[];
  /** Every candidate file with its size and time (TraceIndex's reuse signature). */
  readonly stats: readonly TraceFileStat[];
}

interface Listing {
  readonly unitFolders: string[];
  readonly tracePaths: string[];
  readonly summaryPath: string | null;
  readonly issues: ReadIssue[];
}

interface Context {
  readonly target: TraceTarget;
  readonly fs: RootedFs;
  readonly limiter: TraceLimiter;
  readonly signal: AbortSignal;
  readonly issues: ReadIssue[];
}

const abs = (ctx: Context, rel: string): string =>
  posix.join(ctx.target.workspaceRoot, ctx.target.intentDirRelative, rel);

function addIssue(
  ctx: Context,
  rel: string,
  reason: ReadIssueReason,
  line: number | null = null,
): void {
  ctx.issues.push({
    sourceId: ctx.target.sourceId,
    filePath: posix.join(ctx.target.intentDirRelative, rel),
    line,
    reason,
  });
}

/** A folder name a path may be built from (security-design.md section 1). */
const isPlainName = (name: string): boolean =>
  name !== '' && name !== '.' && name !== '..' && !name.startsWith('.') && !/[/\\]/.test(name);

/** Folder names below `rel` (empty when it does not exist; unreadable-file when it fails). */
async function folders(ctx: Context, rel: string): Promise<string[]> {
  try {
    const entries = await ctx.limiter.run(() => ctx.fs.readdir(abs(ctx, rel)), ctx.signal);
    return entries
      .filter((e) => e.isDirectory && isPlainName(e.name))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    if (isAbortError(err)) throw err;
    if (!isNotFound(err)) addIssue(ctx, rel, 'unreadable-file');
    return [];
  }
}

/**
 * security-design.md section 1: a unit folder whose real path leaves the source root (a
 * symbolic link) is left out with one unsafe-path issue; readdir and stat do not check the
 * root themselves.
 */
async function insideRoot(ctx: Context, rel: string): Promise<boolean> {
  try {
    const real = await ctx.limiter.run(() => ctx.fs.realpath(abs(ctx, rel)), ctx.signal);
    if (ctx.fs.isInside(real)) return true;
    addIssue(ctx, rel, 'unsafe-path');
    return false;
  } catch (err) {
    if (isAbortError(err)) throw err;
    if (!isNotFound(err)) addIssue(ctx, rel, 'unreadable-file');
    return false;
  }
}

/** BR90.1: the candidate files, the unit folders and the 200-file cap. */
async function listTrace(ctx: Context): Promise<Listing> {
  const inception = new Set(await folders(ctx, 'inception'));
  const paths: string[] = INCEPTION_TRACE_STAGES.filter((s) => inception.has(s)).map((s) =>
    posix.join('inception', s, TRACE_FILE),
  );
  const construction = await folders(ctx, 'construction');
  const unitFolders: string[] = [];
  const unitPaths: string[] = [];
  for (const unit of construction) {
    if (CONSTRUCTION_STAGE_FOLDERS.has(unit)) continue;
    const unitRel = posix.join('construction', unit);
    if (!(await insideRoot(ctx, unitRel))) continue;
    const inner = new Set(await folders(ctx, unitRel));
    const stages = UNIT_TRACE_STAGES.filter((s) => inner.has(s));
    if (stages.length === 0) continue;
    unitFolders.push(unit);
    for (const s of stages) unitPaths.push(posix.join(unitRel, s, TRACE_FILE));
  }
  // The 200-file cap keeps the inception files (the roots of every chain) first, then the
  // construction files by path; the files kept are read in path order.
  paths.sort();
  unitPaths.sort();
  const all = [...paths, ...unitPaths];
  if (all.length > MAX_TRACE_FILES) addIssue(ctx, 'construction', 'too-many-files');
  return {
    unitFolders,
    tracePaths: all.slice(0, MAX_TRACE_FILES).sort(),
    summaryPath: construction.includes('build-and-test') ? SUMMARY_PATH : null,
    issues: ctx.issues,
  };
}

type ReadResult =
  | { readonly kind: 'ok'; readonly bytes: Uint8Array; readonly info: FileInfo }
  | { readonly kind: 'too-large'; readonly info: FileInfo }
  | { readonly kind: 'missing' }
  | { readonly kind: 'failed'; readonly reason: ReadIssueReason };

/** performance-design.md section 1: one limiter place for the whole open -> close sequence. */
async function readLimited(ctx: Context, rel: string, limit: number): Promise<ReadResult> {
  try {
    return await ctx.limiter.run(async () => {
      const handle = await ctx.fs.openInside(abs(ctx, rel));
      try {
        const info = await handle.stat();
        if (info.size > limit) return { kind: 'too-large', info } as const;
        const bytes = await handle.read(0, Math.min(info.size, limit + 1));
        if (bytes.length > limit) return { kind: 'too-large', info } as const;
        return { kind: 'ok', bytes, info } as const;
      } finally {
        await handle.close();
      }
    }, ctx.signal);
  } catch (err) {
    if (isAbortError(err)) throw err;
    if (err instanceof OutsideRootError) return { kind: 'failed', reason: 'unsafe-path' };
    if (isNotFound(err)) return { kind: 'missing' };
    return { kind: 'failed', reason: 'unreadable-file' };
  }
}

const isText = (v: unknown): v is string => typeof v === 'string';
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export interface ParsedTrace {
  /** null: invalid-json (not JSON, or the top level is not an object). */
  readonly file: Omit<TraceRecordFile, 'relativePath'> | null;
  /** True when an item was left out because it had the wrong shape (one broken-line). */
  readonly brokenLine: boolean;
}

/**
 * BR90.3: a traceability.json text. `folderStage` is the stage folder name (used when `stage`
 * is not text); ids[] are read from requirements-analysis only, the first of each id kept.
 * Unknown fields are dropped; values stay as written.
 */
export function parseTraceJson(
  text: string,
  folderStage: string,
  unit: string | null,
): ParsedTrace {
  let value: unknown;
  try {
    value = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch {
    return { file: null, brokenLine: false };
  }
  if (!isObject(value)) return { file: null, brokenLine: false };
  let broken = false;
  const ids: TraceIdEntry[] = [];
  if (folderStage === 'requirements-analysis' && Array.isArray(value.ids)) {
    const seen = new Set<string>();
    for (const item of value.ids) {
      if (!isObject(item) || !isText(item.id) || !isText(item.kind)) {
        broken = true;
        continue;
      }
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      ids.push({ id: item.id, kind: item.kind, of: isText(item.of) ? item.of : null });
    }
  }
  const upstreamIds: string[] = [];
  if (Array.isArray(value.upstream_ids)) {
    for (const id of value.upstream_ids) {
      if (isText(id)) upstreamIds.push(id);
      else broken = true;
    }
  }
  const coverage: TraceCoverageLine[] = [];
  if (Array.isArray(value.coverage)) {
    for (const item of value.coverage) {
      if (isObject(item) && isText(item.id) && isText(item.status) && isText(item.target)) {
        coverage.push({ id: item.id, status: item.status, target: item.target });
      } else {
        broken = true;
      }
    }
  }
  return {
    file: {
      stage: isText(value.stage) ? value.stage : folderStage,
      unit,
      ids,
      upstreamIds,
      coverage,
    },
    brokenLine: broken,
  };
}

/** Cells of one table line: outer '|' removed, split at '|' not written as '\|', trimmed. */
export function splitCells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

const isTableLine = (line: string): boolean => line.trimStart().startsWith('|');
const isSeparator = (line: string): boolean => /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(line);

export interface ParsedMatrix {
  readonly rows: VerificationMatrixRow[];
  /** 1-based line numbers of matrix-row-shape problems. */
  readonly problemLines: number[];
}

/** BR90.4: the first table after "## Target Verification Matrix", before the next "## ". */
export function parseMatrix(text: string): ParsedMatrix {
  const lines = text.split(/\r?\n/);
  const heading = lines.findIndex(
    (l) => l.startsWith(MATRIX_HEADING) && l.slice(MATRIX_HEADING.length).trim() === '',
  );
  const rows: VerificationMatrixRow[] = [];
  const problemLines: number[] = [];
  if (heading < 0) return { rows, problemLines };
  let at = heading + 1;
  while (at < lines.length && !isTableLine(lines[at]!)) {
    if (lines[at]!.startsWith('## ')) return { rows, problemLines };
    at += 1;
  }
  if (at >= lines.length) return { rows, problemLines };
  const header = splitCells(lines[at]!);
  if (header.length !== MATRIX_COLUMNS) return { rows, problemLines: [at + 1] };
  at += 1;
  if (at < lines.length && isTableLine(lines[at]!) && isSeparator(lines[at]!)) at += 1;
  for (; at < lines.length && isTableLine(lines[at]!); at += 1) {
    const cells = splitCells(lines[at]!);
    if (cells.length !== header.length) {
      problemLines.push(at + 1);
      continue;
    }
    const [targetId, source, expected, actual, evidence, owningStage, verdict] = cells as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    rows.push({
      lineNumber: at + 1,
      targetId,
      source,
      expected,
      actual,
      evidence,
      owningStage,
      verdict,
    });
  }
  return { rows, problemLines };
}

const decode = (bytes: Uint8Array): string => Buffer.from(bytes).toString('utf8');

/** construction/<unit>/<stage>/traceability.json -> unit; inception files -> null. */
function unitOf(rel: string): string | null {
  const parts = rel.split('/');
  return parts[0] === 'construction' && parts.length === 4 ? (parts[1] ?? null) : null;
}

const folderStageOf = (rel: string): string => {
  const parts = rel.split('/');
  return parts[parts.length - 2] ?? '';
};

function makeContext(target: TraceTarget, options: TraceReadOptions, signal: AbortSignal) {
  return { target, fs: options.fs, limiter: options.limiter, signal, issues: [] } as Context;
}

/** BR90.1 listing + fs.stat of each candidate (TraceIndex's reuse signature, no file read). */
export async function statIntentTrace(
  target: TraceTarget,
  options: TraceReadOptions,
): Promise<readonly TraceFileStat[]> {
  const ctx = makeContext(target, options, options.signal);
  const listing = await listTrace(ctx);
  const paths = [...listing.tracePaths, ...(listing.summaryPath ? [listing.summaryPath] : [])];
  const stats: TraceFileStat[] = [];
  for (const rel of paths) {
    try {
      const info = await ctx.limiter.run(() => ctx.fs.stat(abs(ctx, rel)), ctx.signal);
      stats.push({ relativePath: rel, size: info.size, mtimeMs: info.mtimeMs });
    } catch (err) {
      if (isAbortError(err)) throw err;
      if (!isNotFound(err)) stats.push({ relativePath: rel, size: -1, mtimeMs: 0 });
    }
  }
  return stats;
}

interface Budget {
  remaining: number;
}

/** Reads one candidate into `out`; returns false once the intent's time limit has passed. */
async function readOne(
  ctx: Context,
  rel: string,
  budget: Budget,
  out: { files: TraceRecordFile[]; stats: TraceFileStat[]; matrix: ParsedMatrix | null },
): Promise<void> {
  const isSummary = rel === SUMMARY_PATH;
  const max = isSummary ? MAX_SUMMARY_BYTES : MAX_TRACE_FILE_BYTES;
  const result = await readLimited(ctx, rel, Math.min(max, budget.remaining));
  if (result.kind === 'missing') return;
  if (result.kind === 'failed') {
    addIssue(ctx, rel, result.reason);
    out.stats.push({ relativePath: rel, size: -1, mtimeMs: 0 });
    return;
  }
  out.stats.push({ relativePath: rel, size: result.info.size, mtimeMs: result.info.mtimeMs });
  if (result.kind === 'too-large') {
    // A file within its own limit that only the intent's 16 MB budget stops is "the intent read
    // too much" (too-many-files), counted once per intent; a file over its own limit is too-large.
    const byBudget = budget.remaining < max && result.info.size <= max;
    if (!byBudget) addIssue(ctx, rel, 'too-large');
    else if (!ctx.issues.some((i) => i.reason === 'too-many-files')) {
      addIssue(ctx, rel, 'too-many-files');
    }
    return;
  }
  budget.remaining -= result.bytes.length;
  const text = decode(result.bytes);
  if (isSummary) {
    out.matrix = parseMatrix(text);
    for (const line of out.matrix.problemLines) addIssue(ctx, rel, 'matrix-row-shape', line);
    return;
  }
  const parsed = parseTraceJson(text, folderStageOf(rel), unitOf(rel));
  if (parsed.file === null) {
    addIssue(ctx, rel, 'invalid-json');
    return;
  }
  if (parsed.brokenLine) addIssue(ctx, rel, 'broken-line');
  out.files.push({ relativePath: rel, ...parsed.file });
}

/** C18 readIntentTrace (see the file header). */
export async function readIntentTrace(
  target: TraceTarget,
  options: TraceReadOptions,
): Promise<IntentTraceRecords> {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? TRACE_TIMEOUT_MS);
  const signal = AbortSignal.any([options.signal, timeout]);
  const ctx = makeContext(target, options, signal);
  const out = {
    files: [] as TraceRecordFile[],
    stats: [] as TraceFileStat[],
    matrix: null as ParsedMatrix | null,
  };
  const stopIfSnapshotAborted = (err: unknown): void => {
    if (!isAbortError(err) || options.signal.aborted) throw err;
  };
  let listing: Listing = { unitFolders: [], tracePaths: [], summaryPath: null, issues: [] };
  try {
    listing = await listTrace(ctx);
  } catch (err) {
    stopIfSnapshotAborted(err);
    addIssue(ctx, '', 'unreadable-file');
  }
  const paths = [...listing.tracePaths, ...(listing.summaryPath ? [listing.summaryPath] : [])];
  const budget: Budget = { remaining: MAX_INTENT_TRACE_BYTES };
  for (const rel of paths) {
    if (options.signal.aborted) throw traceAbortError();
    if (timeout.aborted) {
      addIssue(ctx, rel, 'unreadable-file');
      continue;
    }
    try {
      await readOne(ctx, rel, budget, out);
    } catch (err) {
      stopIfSnapshotAborted(err);
      addIssue(ctx, rel, 'unreadable-file');
    }
  }
  if (options.signal.aborted) throw traceAbortError();
  return {
    files: out.files,
    unitFolders: listing.unitFolders,
    matrix: {
      relativePath: out.matrix ? SUMMARY_PATH : null,
      rows: out.matrix?.rows ?? [],
    },
    issues: ctx.issues,
    stats: out.stats,
  };
}
