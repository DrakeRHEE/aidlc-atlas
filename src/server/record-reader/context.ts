// Shared per-source reading context and path helpers.
import { posix } from 'node:path';
import type { CursorBook } from './cursor.ts';
import { OutsideRootError, type RootedFs } from './safe-fs.ts';
import type { ReadIssue, ReadIssueReason, SourceInput } from './types.ts';

export { OutsideRootError };

export interface SourceContext {
  /** Read-only fs bound to the workspace root (createSafeFs). */
  readonly fs: RootedFs;
  readonly sourceId: string;
  readonly source: SourceInput;
  /** Workspace root as configured. */
  readonly root: string;
  /** Workspace root with symbolic links resolved. */
  readonly realRoot: string;
  readonly issues: ReadIssue[];
  /** File cursors of the previous read and the ones this read keeps (BR10, BR15.6). */
  readonly cursors: CursorBook;
}

/** Workspace-relative POSIX path used in ReadIssue.filePath. */
export const relPath = (...segments: string[]): string => posix.join(...segments);

export function addIssue(
  ctx: SourceContext,
  filePath: string,
  reason: ReadIssueReason,
  line: number | null = null,
): void {
  ctx.issues.push({ sourceId: ctx.sourceId, filePath, line, reason });
}

/**
 * BR1.8 / NFR2.7: reads a record file only when its real path stays inside the workspace root,
 * so a symbolic-link record file cannot make the reader open a file elsewhere.
 */
export function readInsideRoot(ctx: SourceContext, path: string): Promise<string> {
  return ctx.fs.readInside(path);
}

export const isOutsideRoot = (err: unknown): boolean => err instanceof OutsideRootError;

/** True for the error a stopped source throws (its time limit passed or a stop was asked). */
export const isStopped = (err: unknown): boolean =>
  (err as { name?: unknown } | null)?.name === 'SourceStoppedError';
