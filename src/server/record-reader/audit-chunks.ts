// U31 (BR313.1, performance-design.md section 3): splits the bytes of an audit file, read in
// pieces, into complete lines. Pure: bytes in, line views and the state for the next piece out;
// no file system, no network and no clock (ESLint B2).
//   - Lines end at LF; a CR before the LF is dropped; a UTF-8 BOM at the very start of the file
//     is skipped.
//   - A line that crosses a piece boundary is carried: its start (at most maxLine bytes) waits in
//     `carry` and is joined to the next piece's first line - only that one line is copied, never
//     the whole piece, so the largest buffer made here is maxLine bytes.
//   - A line longer than maxLine is one broken line: it is not returned, and the bytes up to the
//     next LF are skipped (`skipping`), so a file without line breaks never stops the read.
//   - The unterminated end of the last piece stays in `carry` for the next read.

/** One complete line: its bytes (without CR / LF) and where it is in the file. */
export interface LineSpan {
  readonly bytes: Uint8Array;
  /** 1-based line number. */
  readonly line: number;
  /** File offset of the line's first byte. */
  readonly start: number;
  /** File offset just after the line's LF. */
  readonly end: number;
}

/** What one piece hands to the next. */
export interface ChunkState {
  /** File offset of the first byte of the next piece. */
  readonly at: number;
  /** Line number of the next line to start. */
  readonly line: number;
  /** True while nothing of the file has been split yet (the BOM check). */
  readonly atFileStart: boolean;
  /** True while the bytes of an over-long line are skipped up to its LF. */
  readonly skipping: boolean;
  /** Line number of the line being skipped (0 when not skipping). */
  readonly skippedLine: number;
}

export interface SplitResult {
  readonly lines: readonly LineSpan[];
  /** The start of a line that has not ended yet (at most maxLine bytes). */
  readonly carry: Uint8Array;
  readonly state: ChunkState;
  /** Line numbers of the lines over maxLine (broken lines). */
  readonly brokenLines: readonly number[];
}

const LF = 0x0a;
const CR = 0x0d;
const EMPTY = new Uint8Array(0);

/** The state at a file offset where a line starts (a read from a cursor or from the start). */
export function startState(at: number, line: number): ChunkState {
  return { at, line, atFileStart: at === 0, skipping: false, skippedLine: 0 };
}

const withoutCr = (bytes: Uint8Array): Uint8Array =>
  bytes.length > 0 && bytes[bytes.length - 1] === CR ? bytes.subarray(0, bytes.length - 1) : bytes;

function joined(carry: Uint8Array, head: Uint8Array): Uint8Array {
  if (carry.length === 0) return head;
  const out = new Uint8Array(carry.length + head.length);
  out.set(carry, 0);
  out.set(head, carry.length);
  return out;
}

/** Splits one piece (see the header). `carry` and `state` come from the previous piece. */
export function splitChunk(
  carry: Uint8Array,
  chunk: Uint8Array,
  state: ChunkState,
  maxLine: number,
): SplitResult {
  const lines: LineSpan[] = [];
  const brokenLines: number[] = [];
  let pos = 0;
  let line = state.line;
  let lineStart = state.at - carry.length;
  let pending = carry;
  if (state.atFileStart && pending.length === 0) {
    if (chunk[0] === 0xef && chunk[1] === 0xbb && chunk[2] === 0xbf) pos = 3;
    lineStart = state.at + pos;
  }
  if (state.skipping) {
    const lf = chunk.indexOf(LF);
    if (lf === -1) {
      const next = { ...state, at: state.at + chunk.length, atFileStart: false };
      return { lines, carry: EMPTY, state: next, brokenLines };
    }
    pos = lf + 1;
    line = state.skippedLine + 1;
    lineStart = state.at + pos;
    pending = EMPTY;
  }
  while (pos < chunk.length) {
    const lf = chunk.indexOf(LF, pos);
    if (lf === -1) break;
    const end = state.at + lf + 1;
    if (pending.length + (lf - pos) > maxLine) brokenLines.push(line);
    else {
      const bytes = withoutCr(joined(pending, chunk.subarray(pos, lf)));
      lines.push({ bytes, line, start: lineStart, end });
    }
    pending = EMPTY;
    pos = lf + 1;
    line += 1;
    lineStart = end;
  }
  const tailLength = pending.length + (chunk.length - pos);
  const at = state.at + chunk.length;
  if (tailLength > maxLine) {
    brokenLines.push(line);
    return {
      lines,
      carry: EMPTY,
      state: { at, line, atFileStart: false, skipping: true, skippedLine: line },
      brokenLines,
    };
  }
  // Always a copy: the caller may reuse the piece's buffer for the next read.
  // (new Uint8Array(view) copies; a Buffer's own slice() would not.)
  const rest =
    pending.length === 0
      ? new Uint8Array(chunk.subarray(pos))
      : joined(pending, chunk.subarray(pos));
  return {
    lines,
    carry: rest,
    state: { at, line, atFileStart: false, skipping: false, skippedLine: 0 },
    brokenLines,
  };
}
