// U32 deferred-backlog table parse (security-design.md S4; BR325.2, BR329.1, SC-2): only the
// first cell of table lines, only "결정 필요" rows, emphasis and control characters removed,
// titles cut at 120 characters, repeated titles keyed ~2 / ~3, and no note-cell text anywhere
// in the result. Every text here is made up.
import { describe, expect, it } from 'vitest';
import {
  DECISION_ROWS_MAX_BYTES,
  DECISION_TITLE_MAX,
  decisionTitleOf,
  parseDecisionRows,
  UNTITLED,
} from '../../../src/server/record-reader/deferred-backlog.ts';

const REL = 'aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md';
const SOURCE = 'demo:orders';
const NOTE = '메모칸표본-zq81';

const table = (...rows: string[]): string =>
  ['# 미룬 항목', '', '| 항목 | 메모 |', '|------|------|', ...rows, ''].join('\n');

describe('U32 deferred-backlog parse (S4, BR325.2)', () => {
  it('keeps only first cells that start with 결정 필요, with title, key and line', () => {
    const text = table(
      `| **결정 필요** — 내보내기 보관 기간 | ${NOTE} |`,
      `| 보통 항목 | 결정 필요 라는 말이 메모에만 있음 ${NOTE} |`,
      `| 결정 필요: 둘째 질문 | ${NOTE} |`,
    );
    const rows = parseDecisionRows(text, SOURCE, REL);
    expect(rows).toEqual([
      {
        rowKey: `${SOURCE}:${REL}#내보내기 보관 기간`,
        title: '내보내기 보관 기간',
        location: `${REL}#5`,
      },
      { rowKey: `${SOURCE}:${REL}#둘째 질문`, title: '둘째 질문', location: `${REL}#7` },
    ]);
    expect(DECISION_ROWS_MAX_BYTES).toBe(65_536);
  });

  it('removes every emphasis mark and control character and collapses spaces', () => {
    expect(decisionTitleOf(' __결정 필요__ – `코드`  *강조*\t~~취소~~ ')).toBe('코드 강조 취소');
    expect(decisionTitleOf('**결정 필요** -  a\u0007b')).toBe('a b');
    // A cell that does not start with the prefix (after cleaning) is not a row.
    expect(decisionTitleOf('보류 — 결정 필요')).toBeNull();
    // Nothing after the prefix gives the untitled label.
    expect(decisionTitleOf('**결정 필요** — ')).toBe(UNTITLED);
  });

  it('cuts a title over 120 characters to 119 plus an ellipsis', () => {
    const long = '가'.repeat(150);
    const title = decisionTitleOf(`결정 필요 — ${long}`)!;
    expect(Array.from(title)).toHaveLength(DECISION_TITLE_MAX);
    expect(title.endsWith('…')).toBe(true);
    const exact = '나'.repeat(120);
    expect(decisionTitleOf(`결정 필요 — ${exact}`)).toBe(exact);
  });

  it('keys a repeated title ~2 and ~3 and never uses the line number in the key (BR329.1)', () => {
    const rows = parseDecisionRows(
      table('| 결정 필요 — 같음 | a |', '| 결정 필요 — 같음 | b |', '| 결정 필요 — 같음 | c |'),
      SOURCE,
      REL,
    );
    expect(rows.map((r) => r.rowKey)).toEqual([
      `${SOURCE}:${REL}#같음`,
      `${SOURCE}:${REL}#같음~2`,
      `${SOURCE}:${REL}#같음~3`,
    ]);
    // Lines moving down keep the keys and change only the locations.
    const moved = parseDecisionRows(
      `\n\n${table('| 결정 필요 — 같음 | a |', '| 결정 필요 — 같음 | b |')}`,
      SOURCE,
      REL,
    );
    expect(moved.map((r) => r.rowKey)).toEqual(rows.slice(0, 2).map((r) => r.rowKey));
    expect(moved.map((r) => r.location)).toEqual([`${REL}#7`, `${REL}#8`]);
  });

  it('turns no note-cell or out-of-table text into a value (SC-2)', () => {
    const text = [
      `결정 필요 — 표 밖의 줄 ${NOTE}`,
      table(
        `| **결정 필요** — 행 | ${NOTE} | ${NOTE} |`,
        `| 결정 필요 — 이스케이프 \\| 안 | ${NOTE} |`,
      ),
      `> ${NOTE}`,
    ].join('\n');
    const rows = parseDecisionRows(text, SOURCE, REL);
    expect(rows.map((r) => r.title)).toEqual(['행', '이스케이프 \\| 안']);
    expect(JSON.stringify(rows)).not.toContain(NOTE);
  });

  it('gives no rows for a text without a table, a header-only table or an empty text', () => {
    expect(parseDecisionRows('결정 필요 — 표가 아님\n그냥 글', SOURCE, REL)).toEqual([]);
    // A header cell that happens to start with the prefix is still the header.
    expect(parseDecisionRows('| 결정 필요 | 메모 |\n|---|:--:|\n', SOURCE, REL)).toEqual([]);
    expect(parseDecisionRows('', SOURCE, REL)).toEqual([]);
    // A table line of a separator shape is never a row; a bare '|' line is not a separator.
    expect(parseDecisionRows('| a |\n| --- |\n|\n| 결정 필요 — 끝 |', SOURCE, REL)).toEqual([
      { rowKey: `${SOURCE}:${REL}#끝`, title: '끝', location: `${REL}#4` },
    ]);
  });
});
