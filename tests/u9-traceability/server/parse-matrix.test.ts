// U9 Target Verification Matrix reading (BR90.4, AC1.1.6): a row with another cell count is left
// out alone with one matrix-row-shape (its line), a header that is not seven cells drops the
// table, an escaped '|' stays in its cell, the table ends at the first line that is not a table
// line and no second table is read, no heading means no rows, and the previous intent's real
// matrix reads 274 rows (Met 272, N/A 2).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseMatrix } from '../../../src/server/record-reader/trace.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  MATRIX_HEADER,
  readTrace,
  summaryMd,
  tempRecords,
  type TempRecords,
} from '../fixtures/records.ts';

let temp: TempRecords | null = null;
afterEach(() => {
  temp?.cleanup();
  temp = null;
});

const PAST_SUMMARY = join(
  APP_ROOT,
  'aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/build-and-test/build-and-test-summary.md',
);

describe('U9 matrix reading (BR90.4)', () => {
  it('leaves out only the row with another cell count, with its line number (AC1.1.6)', async () => {
    const text = summaryMd([
      ['NFR1.1', 'Met'],
      ['NFR1.2', 'Met'],
    ]).replace('| NFR1.2 | src | exp |', '| NFR1.2 | src |');
    const parsed = parseMatrix(text);
    expect(parsed.rows.map((r) => r.targetId)).toEqual(['NFR1.1']);
    expect(parsed.problemLines).toEqual([8]);
    expect(parsed.rows[0]).toEqual({
      lineNumber: 7,
      targetId: 'NFR1.1',
      source: 'src',
      expected: 'exp',
      actual: 'act',
      evidence: 'ev',
      owningStage: 'build-and-test',
      verdict: 'Met',
    });
    const t = (temp = tempRecords());
    t.write('construction/build-and-test/build-and-test-summary.md', text);
    const records = await readTrace(t.root);
    expect(records.matrix.rows).toHaveLength(1);
    expect(records.issues.map((i) => [i.reason, i.line])).toEqual([['matrix-row-shape', 8]]);
  });

  it('drops the whole table when the header is not seven cells', () => {
    const text = '## Target Verification Matrix\n\n| A | B | C |\n|---|---|---|\n| 1 | 2 | 3 |\n';
    expect(parseMatrix(text)).toEqual({ rows: [], problemLines: [3] });
  });

  it("keeps an escaped '|' inside its cell", () => {
    const parsed = parseMatrix(
      `## Target Verification Matrix\n${MATRIX_HEADER}\n| NFR2.1 | s | a \\| b | act | ev | st | Not Met |\n`,
    );
    expect(parsed.problemLines).toEqual([]);
    expect(parsed.rows[0]?.expected).toBe('a | b');
    expect(parsed.rows[0]?.verdict).toBe('Not Met');
  });

  it('ends the table at a blank line or a heading and reads no second table', () => {
    const blank = summaryMd([['NFR1.1', 'Met']], '\n| NFR9.9 | s | e | a | v | st | Met |\n');
    expect(parseMatrix(blank).rows.map((r) => r.targetId)).toEqual(['NFR1.1']);
    const heading = `${summaryMd([['NFR1.1', 'Met']])}## Next\n${MATRIX_HEADER}\n| NFR9.9 | s | e | a | v | st | Met |\n`;
    expect(parseMatrix(heading).rows.map((r) => r.targetId)).toEqual(['NFR1.1']);
  });

  it('gives no rows and no problem without the heading or without a table under it', () => {
    expect(parseMatrix(`# Summary\n${MATRIX_HEADER}\n| a | b | c | d | e | f | g |\n`)).toEqual({
      rows: [],
      problemLines: [],
    });
    expect(
      parseMatrix(`## Target Verification Matrix\n\ntext only\n\n## Other\n${MATRIX_HEADER}\n`),
    ).toEqual({ rows: [], problemLines: [] });
    expect(parseMatrix('## Target Verification Matrix (old)\n' + MATRIX_HEADER)).toEqual({
      rows: [],
      problemLines: [],
    });
  });

  it("reads the previous intent's matrix: 274 rows, Met 272 and N/A 2 (AC1.1.1)", () => {
    const parsed = parseMatrix(readFileSync(PAST_SUMMARY, 'utf8'));
    expect(parsed.problemLines).toEqual([]);
    expect(parsed.rows).toHaveLength(274);
    const verdicts = new Map<string, number>();
    for (const row of parsed.rows) verdicts.set(row.verdict, (verdicts.get(row.verdict) ?? 0) + 1);
    expect(Object.fromEntries(verdicts)).toEqual({ Met: 272, 'N/A': 2 });
  });
});
