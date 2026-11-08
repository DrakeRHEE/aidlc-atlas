// U20 trace state (BR123.1, C38; security-design.md section 1; NFR6.201): the one pure
// judgement over inputs the index already holds, and the PATH-based predicate for a unit's
// code-generation traceability file. New file outside chain/ (BR123.3, NFR11.201-202); no file
// is read here - the predicate only compares the relative paths the reader already listed, and
// the judgement never throws. Judged over the files actually read: a code-generation file lost
// to the 200-file cap or a read error counts as absent (documented boundary, NFR1.205).
import type { TraceState } from '../../shared/contracts/index.ts';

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
}

/**
 * BR123.1 / C38, evaluated in order: `none` when no trace file exists at all; else `not-yet`
 * when the intent is not complete AND no unit has a code-generation traceability file; else
 * `traced`. Returns one of the three values for every input - it never throws (NFR6.201).
 */
export function decideTraceState(input: TraceStateInput): TraceState {
  if (!input.hasTrace) return 'none';
  if (!input.completed && !input.hasCodeGenTraceability) return 'not-yet';
  return 'traced';
}
