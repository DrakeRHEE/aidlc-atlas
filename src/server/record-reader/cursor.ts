// File cursors: read only what changed (BR10.1-BR10.4, BR15.6, ADR-003).
// cursorId = sourceId + ':' + workspace-relative path.
// - Audit files: open once; size S and mtime M come from that handle (fstat) and exactly
//   [start, S) is read with it, so growth during the read waits for the next read.
//   U31 (BR313.2): same S, M and inode as before -> the file is not opened at all and the last
//   result is reused (cursors loaded from the read cache are opened once first). Grown (or same
//   size), same inode and the same last 16 KiB before readOffset -> read on from readOffset.
//   Shrunk, another inode or other tail bytes -> read from the start (BR313.3).
//   U31 (BR313.1): the new bytes are read in 4 MiB pieces, each filled by 1 MiB reads (every read
//   is progress); after each piece the file's cursor so far is kept in `next`, so a source that
//   stops part-way keeps the pieces it finished (BR312.5).
// - Other files (state, intents list, marker, rules, index, stamps, harness settings):
//   same size and mtime -> reuse; otherwise read the whole file again.
// - U31 (BR314.1, BR314.2): a record file over 64 MiB without an allowance is left out (a
//   too-large issue and one LargeFile); whole files are read at most limit + 1 bytes.
import { createHash } from 'node:crypto';
import type { LargeFile } from '../../shared/contracts/index.ts';
import { AuditEntryParser, feedSplit } from './audit.ts';
import { splitChunk, startState } from './audit-chunks.ts';
import { addIssue, type SourceContext } from './context.ts';
import {
  AUDIT_CHUNK_BYTES,
  AUDIT_SUB_READ_BYTES,
  fileLimit,
  MAX_AUDIT_LINE_BYTES,
  TAIL_DIGEST_BYTES,
  type SizeAllowance,
} from './limits.ts';
import { ProgressCounter } from './progress.ts';
import { isNotFound, type FileInfo, type ReadHandle } from './safe-fs.ts';
import type { AuditEntry, FileStats, ReadIssue } from './types.ts';

interface CursorBase {
  readonly size: number;
  readonly mtimeMs: number;
  /** Issues this file produced; re-emitted when the cursor is reused. */
  readonly issues: readonly ReadIssue[];
  /** U31: the large file this file was left out as; re-emitted when the cursor is reused. */
  readonly largeFile?: LargeFile;
}

export interface AuditCursor extends CursorBase {
  readonly kind: 'audit';
  /** U31 (BR313.2): the inode as decimal text; '0' = unknown. */
  readonly ino: string;
  readonly readOffset: number;
  /** U31 (BR313.2): SHA-256 of bytes [readOffset - tailLength, readOffset). */
  readonly tailDigest: string;
  /** min(16 KiB, readOffset). */
  readonly tailLength: number;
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
  /** U31 (BR313.2): the previous cursors came from the read cache: open every file once. */
  readonly verify: boolean;
  /** U31 (BR314.3): allowed large files of this source by relative path. */
  readonly allow: ReadonlyMap<string, SizeAllowance>;
  /** U31 (BR314.1): files this read left out for their size. */
  readonly largeFiles: LargeFile[];
  /** U31 (BR312.6): the files found and finished by this read. */
  readonly progress: ProgressCounter;
}

export interface CursorBookOptions {
  readonly verify?: boolean;
  readonly allow?: ReadonlyMap<string, SizeAllowance>;
  readonly progress?: ProgressCounter;
}

export function newCursorBook(
  prev: ReadonlyMap<string, unknown> = new Map(),
  options: CursorBookOptions = {},
): CursorBook {
  return {
    prev,
    next: new Map(),
    stats: { reused: 0, appended: 0, full: 0 },
    verify: options.verify ?? false,
    allow: options.allow ?? new Map(),
    largeFiles: [],
    progress: options.progress ?? new ProgressCounter(),
  };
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
  if (cursor.largeFile) ctx.cursors.largeFiles.push(cursor.largeFile);
  ctx.cursors.next.set(id, cursor);
  ctx.cursors.stats.reused += 1;
}

/** U31 (BR314.1): leaves one file out for its size - a too-large issue and a LargeFile. */
function leaveOut(ctx: SourceContext, rel: string, size: number): void {
  addIssue(ctx, rel, 'too-large');
  ctx.cursors.largeFiles.push({ relPath: rel, size });
}

/** U31: what a capped whole-file read gives for a file over its limit. */
export const TOO_LARGE: unique symbol = Symbol('too-large');

/**
 * U31 (BR314.2): reads a text file whose real path is inside the root, at most limit + 1 bytes
 * after its fstat - a file over the limit (64 MiB, or the allowance's min(2 x size, 256 MiB)),
 * also one that grew past it after the stat, is left out instead of read whole.
 */
export async function readInsideCapped(
  ctx: SourceContext,
  rel: string,
  path: string,
): Promise<string | typeof TOO_LARGE> {
  const limit = fileLimit(ctx.cursors.allow.get(rel), true);
  const handle = await ctx.fs.openInside(path);
  try {
    const { size } = await handle.stat();
    if (size > limit) {
      leaveOut(ctx, rel, size);
      return TOO_LARGE;
    }
    const bytes = await handle.read(0, Math.min(size, limit) + 1);
    if (bytes.length > limit) {
      leaveOut(ctx, rel, bytes.length);
      return TOO_LARGE;
    }
    // Bytes that arrived after the stat wait for the next read (same rule as audit files).
    const length = Math.min(bytes.length, size);
    return Buffer.from(bytes.buffer, bytes.byteOffset, length).toString('utf8');
  } finally {
    await handle.close();
  }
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
  const book = ctx.cursors;
  book.progress.seen(rel, info.size);
  const id = cursorIdOf(ctx, rel);
  const prev = previous(ctx, id, 'text');
  // U31: a file left out for its size is read again once it is allowed.
  const nowAllowed = prev?.largeFile !== undefined && book.allow.has(rel);
  if (prev && prev.size === info.size && prev.mtimeMs === info.mtimeMs && !nowAllowed) {
    reuse(ctx, id, prev);
    book.progress.done(rel);
    return prev.parsed as T;
  }
  const before = ctx.issues.length;
  const largeBefore = book.largeFiles.length;
  const parsed = await load();
  const own = ctx.issues.slice(before);
  const largeFile = book.largeFiles.slice(largeBefore).find((f) => f.relPath === rel);
  const cursor: TextCursor = {
    kind: 'text',
    size: info.size,
    mtimeMs: info.mtimeMs,
    parsed,
    // U15 (NFR1.155): files without an issue share one empty list (tens of thousands of
    // plugin files are cached at scale).
    issues: own.length > 0 ? own : NO_ISSUES,
    ...(largeFile ? { largeFile } : {}),
  };
  ctx.cursors.next.set(id, cursor);
  ctx.cursors.stats.full += 1;
  book.progress.done(rel);
  return parsed;
}

export interface AuditFileRead {
  readonly entries: readonly AuditEntry[];
  readonly mode: 'reused' | 'appended' | 'full';
}

/** BR313.3: inodes are compared only when both sides know theirs ('0' = unknown). */
const sameInode = (a: string | undefined, b: string | undefined): boolean =>
  a === undefined || b === undefined || a === '0' || b === '0' || a === b;

const unchanged = (prev: AuditCursor, info: FileInfo): boolean =>
  info.size === prev.size && info.mtimeMs === prev.mtimeMs && sameInode(prev.ino, info.ino);

interface Tail {
  readonly digest: string;
  readonly length: number;
}

/** The SHA-256 of the (at most) 16 KiB before `offset` - one read of at most 16 KiB. */
async function tailOf(handle: ReadHandle, offset: number): Promise<Tail> {
  const length = Math.min(TAIL_DIGEST_BYTES, offset);
  const bytes = length === 0 ? new Uint8Array(0) : await handle.read(offset - length, length);
  return { digest: bytes.length === length ? sha256(bytes) : '', length };
}

/** BR313.2: the cursor's base still holds - same inode, not shrunk, the same tail bytes. */
async function baseOf(
  handle: ReadHandle,
  prev: AuditCursor | undefined,
  info: FileInfo,
): Promise<AuditCursor | null> {
  if (!prev || !sameInode(prev.ino, info.ino)) return null;
  if (info.size < prev.size || info.size < prev.readOffset) return null;
  const tail = await tailOf(handle, prev.readOffset);
  return tail.length === prev.tailLength && tail.digest === prev.tailDigest ? prev : null;
}

/**
 * Fills `buffer` with up to `want` bytes from `position` in 1 MiB reads (each one settles as
 * progress in the limited fs); returns how many bytes came (fewer when the file shrank).
 */
async function fill(
  ctx: SourceContext,
  rel: string,
  handle: ReadHandle,
  buffer: Uint8Array,
  position: number,
  want: number,
): Promise<number> {
  let filled = 0;
  while (filled < want) {
    const length = Math.min(AUDIT_SUB_READ_BYTES, want - filled);
    const part = await handle.read(position + filled, length);
    buffer.set(part, filled);
    filled += part.length;
    ctx.cursors.progress.advance(rel, part.length);
    if (part.length < length) break;
  }
  return filled;
}

interface ReadPlan {
  readonly id: string;
  readonly rel: string;
  readonly info: FileInfo;
  readonly base: AuditCursor | null;
}

/**
 * Builds the cursor for what the parser has consumed so far. A cursor of a read that stopped
 * part-way (`partial`) records the consumed bytes as its size, so the next read never reuses it
 * without opening the file: it reads on from readOffset after the tail check.
 */
async function cursorOf(
  plan: ReadPlan,
  handle: ReadHandle,
  parser: AuditEntryParser,
  issues: readonly ReadIssue[],
  partial = false,
): Promise<AuditCursor> {
  const result = parser.result();
  const { base, info } = plan;
  const tail =
    base && result.consumed === base.readOffset
      ? { digest: base.tailDigest, length: base.tailLength }
      : await tailOf(handle, result.consumed);
  return {
    kind: 'audit',
    size: partial ? result.consumed : info.size,
    mtimeMs: info.mtimeMs,
    ino: info.ino ?? '0',
    readOffset: result.consumed,
    tailDigest: tail.digest,
    tailLength: tail.length,
    entryCount: result.entryCount,
    lineAtOffset: result.lineAfter,
    lastStage: result.lastStage,
    entries: base ? [...base.entries, ...result.entries] : result.entries,
    issues,
  };
}

const brokenIssues = (ctx: SourceContext, rel: string, lines: readonly number[]): ReadIssue[] =>
  lines.map((line) => ({ sourceId: ctx.sourceId, filePath: rel, line, reason: 'broken-line' }));

/** BR313.1: reads [startAt, size) in pieces; keeps the cursor so far after each piece. */
async function readPieces(
  ctx: SourceContext,
  plan: ReadPlan,
  handle: ReadHandle,
  cloneId: string,
): Promise<AuditEntryParser> {
  const { base, info } = plan;
  const startAt = base?.readOffset ?? 0;
  const firstLine = base?.lineAtOffset ?? 1;
  const parser = new AuditEntryParser(
    {
      recordPrefix: plan.id,
      cloneId,
      entryCount: base?.entryCount ?? 0,
      firstLine,
      lastStage: base?.lastStage ?? null,
      atFileStart: startAt === 0,
    },
    startAt,
  );
  const buffer = new Uint8Array(Math.max(0, Math.min(AUDIT_CHUNK_BYTES, info.size - startAt)));
  let state = startState(startAt, firstLine);
  let carry: Uint8Array = new Uint8Array(0);
  for (let pos = startAt; pos < info.size;) {
    const want = Math.min(AUDIT_CHUNK_BYTES, info.size - pos);
    const got = await fill(ctx, plan.rel, handle, buffer, pos, want);
    const split = splitChunk(carry, buffer.subarray(0, got), state, MAX_AUDIT_LINE_BYTES);
    await feedSplit(parser, split);
    carry = split.carry;
    state = split.state;
    pos += got;
    if (got < want) break;
    if (pos < info.size) {
      // BR312.5: the file's cursor so far, in case the source stops before the next piece.
      const sofar = [
        ...(base?.issues ?? []),
        ...brokenIssues(ctx, plan.rel, parser.result().brokenLines),
      ];
      ctx.cursors.next.set(plan.id, await cursorOf(plan, handle, parser, sofar, true));
    }
  }
  return parser;
}

/** W8: reads one audit file through its cursor. Throws OutsideRootError for unsafe links. */
export async function readAuditFile(
  ctx: SourceContext,
  rel: string,
  path: string,
  cloneId: string,
): Promise<AuditFileRead | null> {
  const id = cursorIdOf(ctx, rel);
  const book = ctx.cursors;
  const prev = previous(ctx, id, 'audit');
  const limit = fileLimit(book.allow.get(rel), false);
  const outer = await ctx.fs.stat(path);
  book.progress.seen(rel, outer.size);
  if (outer.size > limit) {
    leaveOut(ctx, rel, outer.size);
    book.progress.done(rel);
    return null;
  }
  if (prev && !book.verify && unchanged(prev, outer)) {
    reuse(ctx, id, prev);
    book.progress.done(rel);
    return { entries: prev.entries, mode: 'reused' };
  }
  const handle = await ctx.fs.openInside(path);
  try {
    const info = await handle.stat();
    if (info.size > limit) {
      leaveOut(ctx, rel, info.size);
      book.progress.done(rel);
      return null;
    }
    const base = await baseOf(handle, prev, info);
    const plan: ReadPlan = { id, rel, info, base };
    const parser = await readPieces(ctx, plan, handle, cloneId);
    const before = ctx.issues.length;
    if (base) ctx.issues.push(...base.issues);
    for (const line of parser.result().brokenLines) addIssue(ctx, rel, 'broken-line', line);
    const cursor = await cursorOf(plan, handle, parser, ctx.issues.slice(before));
    ctx.cursors.next.set(id, cursor);
    if (base) ctx.cursors.stats.appended += 1;
    else ctx.cursors.stats.full += 1;
    book.progress.done(rel);
    return { entries: cursor.entries, mode: base ? 'appended' : 'full' };
  } finally {
    await handle.close();
  }
}
