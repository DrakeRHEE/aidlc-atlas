// U20 trace state (BR123.1, C38; security-design.md section 1; NFR6.201): the one pure
// judgement over inputs the index already holds, and the PATH-based predicate for a unit's
// code-generation traceability file. New file outside chain/ (BR123.3, NFR11.201-202); no file
// is read here - the predicate only compares the relative paths the reader already listed, and
// the judgement never throws. Judged over the files actually read: a code-generation file lost
// to the 200-file cap or a read error counts as absent (documented boundary, NFR1.205).
// U26 (BR241.2, BR241.5, C46): the `before-tracing` branch and the read-uncertainty derivation
// over the read issues the reader already reported - both pure, both here so the path target
// on this file covers them (NFR9.261); index.ts only calls them.
import { TRACE_READ_REASONS, type TraceState } from '../../shared/contracts/index.ts';

/**
 * True only for exactly `construction/<one-segment>/code-generation/traceability.json`
 * (no unit argument - the unit name is whatever one segment the path carries). String
 * comparison only: no normalisation, no path joining, no execution (NFR2.201). Adversarial
 * shapes - a near-prefix (`code-generation2/`), relative fragments (`../`, `.`), a case
 * difference, an empty unit segment, another depth, backslashes, an absolute path, a trailing
 * slash, the empty string - are all false.
 */
export function isCodeGenTraceabilityPath(relativePath: string): boolean {
  const parts = relativePath.split('/');
  return (
    parts.length === 4 &&
    parts[0] === 'construction' &&
    parts[1] !== '' &&
    parts[1] !== '.' &&
    parts[1] !== '..' &&
    parts[2] === 'code-generation' &&
    parts[3] === 'traceability.json'
  );
}

/** The judgement's input (entities.md TraceStateInput). */
export interface TraceStateInput {
  /** The intent's completed flag, evaluated at answer time from the snapshot (NFR6.204). */
  readonly completed: boolean;
  /** Any trace file exists (today's hasTrace). */
  readonly hasTrace: boolean;
  /** Any read files[].relativePath passes isCodeGenTraceabilityPath (computed at read time). */
  readonly hasCodeGenTraceability: boolean;
  /**
   * U26 (BR241.5): a code-generation traceability file may have been lost to a read problem
   * (computed at read time by deriveCodeGenReadUncertain over the same read's issues).
   */
  readonly codeGenReadUncertain: boolean;
}

/**
 * BR241.2 (U26; extends BR123.1 / C38), evaluated in order: `none` when no trace file exists at
 * all; else `not-yet` when the intent is not complete AND no unit has a code-generation
 * traceability file; else `before-tracing` when the intent is complete, no unit has that file
 * AND no read problem may have hidden one; else `traced`. The only cell that changed is
 * "completed + trace + no code-generation file + certain read" (formerly traced). Returns one
 * of the four values for every input - it never throws (NFR6.201, NFR6.261).
 */
export function decideTraceState(input: TraceStateInput): TraceState {
  if (!input.hasTrace) return 'none';
  if (!input.completed && !input.hasCodeGenTraceability) return 'not-yet';
  if (input.completed && !input.hasCodeGenTraceability && !input.codeGenReadUncertain) {
    return 'before-tracing';
  }
  return 'traced';
}

/**
 * The read-issue shape the derivation looks at: the reader's ReadIssue fits it. The fields are
 * typed `unknown` on purpose - an issue whose path or reason cannot be judged is uncertain.
 */
export interface TraceReadIssueLike {
  readonly filePath?: unknown;
  readonly reason?: unknown;
}

const KNOWN_REASONS: ReadonlySet<string> = new Set(TRACE_READ_REASONS);

/** Reasons that leave a file out of `files` (a file read with a broken line still counts). */
const LOSS_REASONS: ReadonlySet<string> = new Set([
  'unreadable-file',
  'too-large',
  'invalid-json',
  'unsafe-path',
]);

/**
 * The intent-relative part of a workspace-relative issue path (the reader writes
 * `posix.join(intentDirRelative, rel)`, so the intent folder itself is `''`), or null when the
 * path is not below the intent folder or carries a segment that cannot be judged.
 */
function intentRelative(filePath: string, intentDir: string): string | null {
  let rel: string;
  if (filePath === intentDir) rel = '';
  else if (filePath.startsWith(`${intentDir}/`)) rel = filePath.slice(intentDir.length + 1);
  else return null;
  if (rel.includes('\\')) return null;
  if (rel !== '' && rel.split('/').some((s) => s === '' || s === '.' || s === '..')) return null;
  return rel;
}

/** BR241.5 for one issue: true unless it is certain no code-generation file was lost. */
function mayHideCodeGen(issue: unknown, intentDir: string): boolean {
  if (typeof issue !== 'object' || issue === null) return true;
  const { filePath, reason } = issue as TraceReadIssueLike;
  if (typeof reason !== 'string' || !KNOWN_REASONS.has(reason)) return true; // (3)
  if (reason === 'too-many-files') return true; // (1)
  if (typeof filePath !== 'string') return true; // (3)
  const rel = intentRelative(filePath, intentDir);
  if (rel === null) return true; // (3)
  if (!LOSS_REASONS.has(reason)) return false;
  // (2): below construction/, construction itself, or '' (the whole intent folder).
  return rel === '' || rel === 'construction' || rel.startsWith('construction/');
}

/**
 * BR241.5 (U26; NFR6.261): whether a code-generation traceability file may have been lost to a
 * read problem. Derived from the WHOLE `records.issues` of one read (never the 200 issues an
 * answer carries) and the intent folder the issue paths start with (workspace-relative). True
 * on (1) any too-many-files issue, (2) an unreadable-file / too-large / invalid-json /
 * unsafe-path issue whose intent-relative path is below `construction/`, is `construction`
 * itself or is `''`, (3) any issue whose path or reason cannot be judged. No issues: false.
 * Relaxing happens only when certain; it never throws and reads nothing (NFR1.261).
 */
export function deriveCodeGenReadUncertain(
  issues: readonly unknown[],
  intentDirRelative: string,
): boolean {
  if (!Array.isArray(issues)) return true;
  if (issues.length === 0) return false;
  const intentDir =
    typeof intentDirRelative === 'string' ? intentDirRelative.replace(/\/+$/, '') : '';
  if (intentDir === '') return true;
  return issues.some((issue) => mayHideCodeGen(issue, intentDir));
}
