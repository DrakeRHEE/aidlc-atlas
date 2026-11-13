// U32 deferred-backlog "결정 필요" rows (C60; BR325.2, BR329.1; security-design.md SC-2).
// Pure: no imports, string operations only. extras.ts reads the file (size-limited, SC-1) and
// hands its text here.
//   - Only Markdown table lines (a line whose first non-space character is `|`) are looked at;
//     a header line (the line right above a `|---|` separator) and the separator are skipped.
//   - Only the FIRST cell is read. Its emphasis marks (`**`, `__`, `~~`, `*`, `_`, backticks)
//     are removed, control characters become spaces, runs of spaces become one, and a cell that
//     then starts with "결정 필요" is a row. Every other cell - the note cell included - is never
//     turned into a value, so no note text can reach an answer or a log.
//   - The title is what follows "결정 필요" after the separators (em dash, en dash, -, :,
//     spaces), cut to 120 characters (119 + an ellipsis); an empty one is "(제목 없음)".
//   - rowKey = sourceId:path#title, a repeated title gets ~2, ~3 (BR329.1): no line number, so a
//     row keeps its id when lines above it move. The line is in `location` only (path#line).

/** BR325.1: the most bytes the file may have (64 KiB). */
export const DECISION_ROWS_MAX_BYTES = 65_536;

/** BR325.2: the longest title kept, in characters (code points). */
export const DECISION_TITLE_MAX = 120;

/** The prefix a first cell starts with to be a row. */
export const DECISION_PREFIX = '결정 필요';

/** The title of a row whose item cell holds nothing after the prefix. */
export const UNTITLED = '(제목 없음)';

const ELLIPSIS = '…';

export interface ParsedDecisionRow {
  readonly rowKey: string;
  readonly title: string;
  readonly location: string;
}

const EMPHASIS = ['**', '__', '~~', '`', '*', '_'];
/** Em dash, en dash, hyphen, colon and space. */
const LEADING_SEPARATORS = new Set(['—', '–', '-', ':', ' ']);

const isControl = (code: number): boolean => code <= 0x1f || code === 0x7f;
/** The space, the no-break space and the ideographic space. */
const isSpace = (code: number): boolean => code === 0x20 || code === 0xa0 || code === 0x3000;

/** Control characters to spaces, runs of white space to one space, trimmed. */
function tidy(text: string): string {
  let out = '';
  let space = false;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (isControl(code) || isSpace(code)) {
      space = out !== '';
      continue;
    }
    if (space) out += ' ';
    space = false;
    out += ch;
  }
  return out;
}

function withoutEmphasis(text: string): string {
  let out = text;
  for (const mark of EMPHASIS) out = out.split(mark).join('');
  return out;
}

/** The first cell of a table line (between the leading `|` and the next unescaped `|`). */
function firstCell(line: string): string {
  const start = line.indexOf('|') + 1;
  for (let i = start; i < line.length; i += 1) {
    if (line[i] === '|' && line[i - 1] !== '\\') return line.slice(start, i);
  }
  return line.slice(start);
}

/** A `|---|:--:|` separator line: every cell is dashes with optional colons. */
function isSeparator(line: string): boolean {
  const cells = line.trim().split('|').slice(1);
  if (cells.length > 0 && cells[cells.length - 1]!.trim() === '') cells.pop();
  if (cells.length === 0) return false;
  return cells.every((cell) => {
    const c = cell.trim();
    if (c === '') return false;
    for (const ch of c) if (ch !== '-' && ch !== ':') return false;
    return c.includes('-');
  });
}

const isTableLine = (line: string): boolean => line.trimStart().startsWith('|');

function cut(title: string): string {
  const chars = Array.from(title);
  if (chars.length <= DECISION_TITLE_MAX) return title;
  return `${chars.slice(0, DECISION_TITLE_MAX - 1).join('')}${ELLIPSIS}`;
}

/** The title of a cleaned first cell, or null when the cell is not a "결정 필요" item. */
export function decisionTitleOf(cell: string): string | null {
  const cleaned = tidy(withoutEmphasis(cell));
  if (!cleaned.startsWith(DECISION_PREFIX)) return null;
  const rest = Array.from(cleaned.slice(DECISION_PREFIX.length));
  let i = 0;
  while (i < rest.length && LEADING_SEPARATORS.has(rest[i]!)) i += 1;
  const title = rest.slice(i).join('').trim();
  return title === '' ? UNTITLED : cut(title);
}

/** BR325.2, BR329.1: the "결정 필요" rows of one deferred-backlog text, in file order. */
export function parseDecisionRows(
  text: string,
  sourceId: string,
  rel: string,
): ParsedDecisionRow[] {
  const lines = text.split(/\r?\n/);
  const rows: ParsedDecisionRow[] = [];
  const seen = new Map<string, number>();
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (!isTableLine(line) || isSeparator(line)) continue;
    const next = lines[i + 1];
    // The header line of a table (the line right above its separator).
    if (next !== undefined && isTableLine(next) && isSeparator(next)) continue;
    const title = decisionTitleOf(firstCell(line));
    if (title === null) continue;
    const count = (seen.get(title) ?? 0) + 1;
    seen.set(title, count);
    const suffix = count === 1 ? '' : `~${count}`;
    rows.push({
      rowKey: `${sourceId}:${rel}#${title}${suffix}`,
      title,
      location: `${rel}#${i + 1}`,
    });
  }
  return rows;
}
