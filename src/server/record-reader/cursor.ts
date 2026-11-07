// File cursors: read only what changed (BR10.1-BR10.4, BR15.6, ADR-003).
// cursorId = sourceId + ':' + workspace-relative path. Cursors live in memory only.
// - Audit files: open once; size S and mtime M come from that handle (fstat) and exactly
//   [start, S) is read with it, so growth during the read waits for the next read.
//   Same S and M as before -> the file is not opened at all and the last result is reused.
//   Grown (or same size) with the same prefix digest -> read on from readOffset.
//   Shrunk or prefix changed -> read from the start. A vanished file simply has no cursor.
// - Other files (state, intents list, marker, rules, index, stamps, harness settings):
//   same size and mtime -> reuse; otherwise read the whole file again.
import { createHash } from 'node:crypto';
import { parseAuditChunk } from './audit.ts';
import { addIssue, type SourceContext } from './context.ts';
import { isNotFound } from './safe-fs.ts';
import type { AuditEntry, FileStats, ReadIssue } from './types.ts';

interface CursorBase {
  readonly size: number;
  readonly mtimeMs: number;
  /** Issues this file produced; re-emitted when the cursor is reused. */
  readonly issues: readonly ReadIssue[];
}

export interface AuditCursor extends CursorBase {
  readonly kind: 'audit';
  readonly readOffset: number;
  /** SHA-256 of bytes [0, readOffset). */
  readonly prefixDigest: string;
  readonly entryCount: number;
  readonly lineAtOffset: number;
  readonly lastStage: string | null;
  readonly entries: readonly AuditEntry[];
}

export interface TextCursor extends CursorBase {
  readonly kind: 'text';
  readonly parsed: unknown;
}

export type FileCursor = AuditCursor | TextCursor;

export interface CursorBook {
  readonly prev: ReadonlyMap<string, unknown>;
  readonly next: Map<string, unknown>;
  readonly stats: FileStats;
}

export function newCursorBook(prev: ReadonlyMap<string, unknown> = new Map()): CursorBook {
  return { prev, next: new Map(), stats: { reused: 0, appended: 0, full: 0 } };
}

const cursorIdOf = (ctx: SourceContext, rel: string): string => `${ctx.sourceId}:${rel}`;
const NO_ISSUES: readonly ReadIssue[] = Object.freeze([]);
const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

function previous<K extends FileCursor['kind']>(
  ctx: SourceContext,
  id: string,
  kind: K,
): Extract<FileCursor, { kind: K }> | undefined {
  const value = ctx.cursors.prev.get(id) as FileCursor | undefined;
  return value?.kind === kind ? (value as Extract<FileCursor, { kind: K }>) : undefined;
}

function reuse(ctx: SourceContext, id: string, cursor: FileCursor): void {
  ctx.issues.push(...cursor.issues);
  ctx.cursors.next.set(id, cursor);
  ctx.cursors.stats.reused += 1;
}

/**
 * A whole-file read with reuse (BR15.6). `load` reads and parses the file, reporting its own
 * issues through ctx; when the file is missing `load` runs uncached (it decides what that means).
 */
export async function cachedFile<T>(
  ctx: SourceContext,
  rel: string,
  path: string,
  load: () => Promise<T>,
): Promise<T> {
  let info;
  try {
    info = await ctx.fs.stat(path);
  } catch (err) {
    if (isNotFound(err)) return load();
    throw err;
  }
  const id = cursorIdOf(ctx, rel);
  const prev = previous(ctx, id, 'text');
  if (prev && prev.size === info.size && prev.mtimeMs === info.mtimeMs) {
    reuse(ctx, id, prev);
    return prev.parsed as T;
  }
  const before = ctx.issues.length;
  const parsed = await load();
  const own = ctx.issues.slice(before);
  const cursor: TextCursor = {
    kind: 'text',
    size: info.size,
    mtimeMs: info.mtimeMs,
    parsed,
    // U15 (NFR1.155): files without an issue share one empty list (tens of thousands of
    // plugin files are cached at scale).
    issues: own.length > 0 ? own : NO_ISSUES,
  };
  ctx.cursors.next.set(id, cursor);
  ctx.cursors.stats.full += 1;
  return parsed;
}

export interface AuditFileRead {
  readonly entries: readonly AuditEntry[];
  readonly mode: 'reused' | 'appended' | 'full';
}

/** W8: reads one audit file through its cursor. Throws OutsideRootError for unsafe links. */
export async function readAuditFile(
  ctx: SourceContext,
  rel: string,
  path: string,
  cloneId: string,
): Promise<AuditFileRead> {
  const id = cursorIdOf(ctx, rel);
  const prev = previous(ctx, id, 'audit');
  if (prev) {
    const info = await ctx.fs.stat(path);
    if (info.size === prev.size && info.mtimeMs === prev.mtimeMs) {
      reuse(ctx, id, prev);
      return { entries: prev.entries, mode: 'reused' };
    }
  }
  const handle = await ctx.fs.openInside(path);
  try {
    const { size, mtimeMs } = await handle.stat();
    let base: AuditCursor | null = null;
    let prefix: Uint8Array = new Uint8Array(0);
    if (prev && size >= prev.size && size >= prev.readOffset) {
      prefix = await handle.read(0, prev.readOffset);
      if (prefix.length === prev.readOffset && sha256(prefix) === prev.prefixDigest) base = prev;
    }
    const startAt = base?.readOffset ?? 0;
    const chunk = await handle.read(startAt, size - startAt);
    const parsed = await parseAuditChunk(chunk, {
      recordPrefix: id,
      cloneId,
      entryCount: base?.entryCount ?? 0,
      firstLine: base?.lineAtOffset ?? 1,
      lastStage: base?.lastStage ?? null,
      atFileStart: startAt === 0,
    });
    const before = ctx.issues.length;
    if (base) ctx.issues.push(...base.issues);
    for (const line of parsed.brokenLines) addIssue(ctx, rel, 'broken-line', line);
    const readOffset = startAt + parsed.consumed;
    const prefixBytes =
      base && parsed.consumed === 0
        ? null
        : startAt === 0
          ? chunk.subarray(0, parsed.consumed)
          : Buffer.concat([prefix, chunk.subarray(0, parsed.consumed)]);
    const entries = base ? [...base.entries, ...parsed.entries] : parsed.entries;
    const cursor: AuditCursor = {
      kind: 'audit',
      size,
      mtimeMs,
      readOffset,
      prefixDigest: prefixBytes === null ? base!.prefixDigest : sha256(prefixBytes),
      entryCount: parsed.entryCount,
      lineAtOffset: parsed.lineAfter,
      lastStage: parsed.lastStage,
      entries,
      issues: ctx.issues.slice(before),
    };
    ctx.cursors.next.set(id, cursor);
    if (base) ctx.cursors.stats.appended += 1;
    else ctx.cursors.stats.full += 1;
    return { entries, mode: base ? 'appended' : 'full' };
  } finally {
    await handle.close();
  }
}
