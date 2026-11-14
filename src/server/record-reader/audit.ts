// Audit log parsing (BR9.1-BR9.9, C14, NFR6.11, NFR8.2).
// Works on raw bytes so positions (readOffset) are byte offsets of the original file:
// - lines are split at LF; a trailing CR is dropped; a UTF-8 BOM at file start is ignored;
// - only LF-terminated lines are processed: an unterminated last line belongs to an entry
//   still being written and is left for the next read;
// - an entry starts at a '## ' line and ends at a line that is exactly '---';
// - a new '## ' before '---' closes the previous entry as broken (BR9.7);
// - an unclosed entry at the end is incomplete: neither a record nor a broken line (BR9.5);
// - every complete entry (closed or broken) gets the next number, ignored ones included
//   (BR9.9), so numbers never depend on how a file was read.
// U31 (BR313.1): lines come from audit-chunks.ts (4 MiB line limit, pieces of a file); the
// entry rules are unchanged and now run one line at a time (AuditEntryParser).
import { splitChunk, startState, type LineSpan } from './audit-chunks.ts';
import { MAX_AUDIT_LINE_BYTES } from './limits.ts';
import { toUtcIso } from './state.ts';
import type { AuditEntry } from './types.ts';

/** Events that must carry Stage (C14). Exact names: no prefix wildcards (BR9.3). */
export const STAGED_EVENTS: ReadonlySet<string> = new Set([
  'STAGE_STARTED',
  'STAGE_AWAITING_APPROVAL',
  'STAGE_REVISING',
  'STAGE_COMPLETED',
  'GATE_APPROVED',
  'GATE_REJECTED',
  'DECISION_RECORDED',
  'QUESTION_ANSWERED',
  'SUMMARY_CONFIRMATION_RECORDED',
  'REVIEW_REQUESTED',
  'REVIEW_COMPLETED',
  // U4 (BR34.1, C14 u4-additions): unit runs and plan approvals of Construction.
  'UNIT_STARTED',
  'UNIT_COMPLETED',
  'PLAN_APPROVAL_RECORDED',
]);

/** U4 (BR34.1): events that must also carry Unit; without it they are broken lines. */
export const UNIT_EVENTS: ReadonlySet<string> = new Set(['UNIT_STARTED', 'UNIT_COMPLETED']);

/** Events read without a Stage of their own (BR9.4). Everything else is ignored. */
export const UNSTAGED_EVENTS: ReadonlySet<string> = new Set([
  'QUESTION_REPLIED',
  'SUBAGENT_DISPATCHED',
  'SUBAGENT_COMPLETED',
  'WORKFLOW_STARTED',
]);

export const YIELD_EVERY = 1_000;
const FIELD = /^\*\*(.+?)\*\*:[ \t]?(.*)$/;

export interface ParseStart {
  /** sourceId:fileRel prefix of recordIds. */
  readonly recordPrefix: string;
  readonly cloneId: string;
  /** Number of complete entries before this chunk. */
  readonly entryCount: number;
  /** Line number (1-based) of the chunk's first line. */
  readonly firstLine: number;
  /** Stage of the last STAGE_STARTED before this chunk. */
  readonly lastStage: string | null;
  /** True when the chunk starts at byte 0 (BOM check). */
  readonly atFileStart: boolean;
}

export interface ParseResult {
  readonly entries: AuditEntry[];
  /** Heading line numbers of broken entries. */
  readonly brokenLines: number[];
  /** Bytes of the chunk up to the end of the last complete entry. */
  readonly consumed: number;
  /** Line number of the first line after `consumed`. */
  readonly lineAfter: number;
  readonly entryCount: number;
  readonly lastStage: string | null;
}

interface OpenEntry {
  readonly line: number;
  readonly fields: Map<string, string>;
}

type Outcome =
  | { kind: 'entry'; entry: AuditEntry; stageStarted: string | null }
  | { kind: 'broken' }
  | { kind: 'ignored' };

/** Validates one closed entry (BR9.3, BR9.4). */
function judge(open: OpenEntry, seq: number, start: ParseStart, lastStage: string | null): Outcome {
  const event = open.fields.get('Event')?.trim() ?? '';
  const rawTime = open.fields.get('Timestamp');
  const timestamp = rawTime === undefined ? null : toUtcIso(rawTime);
  if (event === '' || timestamp === null) return { kind: 'broken' };
  const staged = STAGED_EVENTS.has(event);
  if (!staged && !UNSTAGED_EVENTS.has(event)) return { kind: 'ignored' };
  const ownStage = open.fields.get('Stage')?.trim();
  if (staged && !ownStage) return { kind: 'broken' };
  if (UNIT_EVENTS.has(event) && !open.fields.get('Unit')?.trim()) return { kind: 'broken' };
  const entry: AuditEntry = {
    recordId: `${start.recordPrefix}#${seq}`,
    cloneId: start.cloneId,
    stage: ownStage || lastStage,
    timestamp,
    event,
    fields: Object.fromEntries(open.fields),
    line: open.line,
  };
  return {
    kind: 'entry',
    entry,
    stageStarted: event === 'STAGE_STARTED' ? (ownStage ?? null) : null,
  };
}

export const yieldToLoop = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const textOf = (bytes: Uint8Array): string =>
  Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8');

/**
 * U31 (BR313.1): the entry parser fed one complete line at a time, so an audit file read in
 * 4 MiB pieces keeps one open entry across the pieces. Offsets are file offsets; `consumed` is
 * the end of the last complete entry (an unclosed entry is read again next time).
 */
export class AuditEntryParser {
  private readonly start: ParseStart;
  private readonly entries: AuditEntry[] = [];
  private readonly brokenLines: number[] = [];
  private seq: number;
  private lastStage: string | null;
  private committedStage: string | null;
  private consumed: number;
  private lineAfter: number;
  private open: OpenEntry | null = null;

  /** `offset` is the file offset of the first line fed. */
  constructor(start: ParseStart, offset: number) {
    this.start = start;
    this.seq = start.entryCount;
    this.lastStage = start.lastStage;
    this.committedStage = start.lastStage;
    this.consumed = offset;
    this.lineAfter = start.firstLine;
  }

  /** Entries closed so far (complete or broken), counted from this parser's start. */
  get closedCount(): number {
    return this.seq - this.start.entryCount;
  }

  /** Feeds one complete line; true when it closed an entry. */
  feed(line: LineSpan): boolean {
    const text = textOf(line.bytes);
    if (text.startsWith('## ')) {
      if (this.open) {
        this.close(this.open, true); // BR9.7: interrupted entry
        this.commit(line.start, line.line);
      }
      this.open = { line: line.line, fields: new Map() };
      return false;
    }
    if (!this.open) return false;
    if (text === '---') {
      this.close(this.open, false);
      this.open = null;
      this.commit(line.end, line.line + 1);
      return true;
    }
    const field = FIELD.exec(text);
    if (field?.[1] && !this.open.fields.has(field[1]))
      this.open.fields.set(field[1], field[2] ?? '');
    return false;
  }

  /** U31: a line over the line limit, reported as a broken line (it is not parsed). */
  overLong(line: number): void {
    this.brokenLines.push(line);
  }

  result(): ParseResult {
    return {
      entries: [...this.entries],
      brokenLines: [...this.brokenLines],
      consumed: this.consumed,
      lineAfter: this.lineAfter,
      entryCount: this.seq,
      lastStage: this.committedStage,
    };
  }

  private commit(offset: number, lineAfter: number): void {
    this.consumed = offset;
    this.lineAfter = lineAfter;
    this.committedStage = this.lastStage;
  }

  private close(o: OpenEntry, broken: boolean): void {
    this.seq += 1;
    if (broken) {
      this.brokenLines.push(o.line);
      return;
    }
    const outcome = judge(o, this.seq, this.start, this.lastStage);
    if (outcome.kind === 'broken') this.brokenLines.push(o.line);
    else if (outcome.kind === 'entry') {
      this.entries.push(outcome.entry);
      if (outcome.stageStarted) this.lastStage = outcome.stageStarted;
    }
  }
}

/** Parses the bytes of one audit file chunk (offsets in the result are relative to `bytes`). */
export async function parseAuditChunk(bytes: Uint8Array, start: ParseStart): Promise<ParseResult> {
  const parser = new AuditEntryParser(start, 0);
  const split = splitChunk(
    new Uint8Array(0),
    bytes,
    { ...startState(0, start.firstLine), atFileStart: start.atFileStart },
    MAX_AUDIT_LINE_BYTES,
  );
  await feedSplit(parser, split);
  // Without any complete entry, the position where this chunk started (0) is kept.
  return parser.result();
}

/**
 * Feeds one piece's lines and over-long lines to the parser in line order, yielding to the
 * event loop every YIELD_EVERY closed entries.
 */
export async function feedSplit(
  parser: AuditEntryParser,
  split: { readonly lines: readonly LineSpan[]; readonly brokenLines: readonly number[] },
): Promise<void> {
  let next = 0;
  let closedAtYield = parser.closedCount;
  for (const line of split.lines) {
    while (next < split.brokenLines.length && split.brokenLines[next]! < line.line) {
      parser.overLong(split.brokenLines[next]!);
      next += 1;
    }
    if (parser.feed(line) && parser.closedCount - closedAtYield >= YIELD_EVERY) {
      closedAtYield = parser.closedCount;
      await yieldToLoop();
    }
  }
  for (; next < split.brokenLines.length; next += 1) parser.overLong(split.brokenLines[next]!);
}
