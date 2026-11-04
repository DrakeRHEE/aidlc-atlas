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

const YIELD_EVERY = 1_000;
const LF = 0x0a;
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

const yieldToLoop = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** Parses the bytes of one audit file chunk. */
export async function parseAuditChunk(bytes: Uint8Array, start: ParseStart): Promise<ParseResult> {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries: AuditEntry[] = [];
  const brokenLines: number[] = [];
  let seq = start.entryCount;
  let lastStage = start.lastStage;
  let consumed = 0;
  let lineAfter = start.firstLine;
  let committedStage = lastStage;
  let open: OpenEntry | null = null;
  let pos = 0;
  let line = start.firstLine;
  if (start.atFileStart && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) pos = 3;

  const close = (o: OpenEntry, broken: boolean): void => {
    seq += 1;
    if (broken) {
      brokenLines.push(o.line);
      return;
    }
    const outcome = judge(o, seq, start, lastStage);
    if (outcome.kind === 'broken') brokenLines.push(o.line);
    else if (outcome.kind === 'entry') {
      entries.push(outcome.entry);
      if (outcome.stageStarted) lastStage = outcome.stageStarted;
    }
  };

  while (pos < buffer.length) {
    const lf = buffer.indexOf(LF, pos);
    if (lf === -1) break; // unterminated last line: next read
    let end = lf;
    if (end > pos && buffer[end - 1] === 0x0d) end -= 1;
    const text = buffer.toString('utf8', pos, end);
    const next = lf + 1;
    if (text.startsWith('## ')) {
      if (open) {
        close(open, true); // BR9.7: interrupted entry
        consumed = pos;
        lineAfter = line;
        committedStage = lastStage;
      }
      open = { line, fields: new Map() };
    } else if (open && text === '---') {
      close(open, false);
      open = null;
      consumed = next;
      lineAfter = line + 1;
      committedStage = lastStage;
      if ((seq - start.entryCount) % YIELD_EVERY === 0) await yieldToLoop();
    } else if (open) {
      const field = FIELD.exec(text);
      if (field?.[1] && !open.fields.has(field[1])) open.fields.set(field[1], field[2] ?? '');
    }
    pos = next;
    line += 1;
  }
  // Without any complete entry, keep the position where this chunk started.
  return {
    entries: entries,
    brokenLines,
    consumed,
    lineAfter,
    entryCount: seq,
    lastStage: committedStage,
  };
}
