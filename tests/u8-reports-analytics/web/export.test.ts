// Export text formats without a DOM (BR63.2-BR63.5, NFR2.42, NFR2.43, NFR7.19): the CSV
// formula guard and quoting, BOM / CRLF / columns / total row, the English total, a property
// check that number cells are never negative, the Markdown escape rendered by the same
// Markdown processor U4 uses (react-markdown + GFM) with no link, image or HTML left, and the
// file names. Dangerous values are made-up organization names inside the test only.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { describe, expect, it } from 'vitest';
import {
  CSV_COLUMNS,
  csvCell,
  summaryCsv,
} from '../../../src/web/u8-reports-analytics/export/csv.ts';
import { escapeMarkdownText } from '../../../src/web/u8-reports-analytics/export/escape.ts';
import { exportFileName } from '../../../src/web/u8-reports-analytics/export/filename.ts';
import { summaryMarkdown } from '../../../src/web/u8-reports-analytics/export/markdown.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import { metrics, orgRow, summaryOf, translator } from './export-helpers.ts';

const t = translator('ko');
const html = (markdown: string): string =>
  renderToStaticMarkup(createElement(Markdown, { remarkPlugins: [remarkGfm] }, markdown));

describe('CSV export', () => {
  it('guards every cell starting with = + - @ tab CR or LF, then quotes it (BR63.4, AC5.3.3)', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('-2')).toBe("'-2");
    expect(csvCell('@x')).toBe("'@x");
    expect(csvCell('\tTab')).toBe("'\tTab");
    expect(csvCell('\rcr')).toBe(`"'\rcr"`);
    expect(csvCell('\nlf')).toBe(`"'\nlf"`);
    expect(csvCell('safe=name')).toBe('safe=name');
  });

  it('quotes commas, quotes and line breaks, after the guard (BR63.3)', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    // Guard first, then quotes: the leading ' stays inside the quotes.
    expect(csvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`);
  });

  it('writes BOM, CRLF, the nine columns, organization rows and the total row (BR63.3, AC5.3.2)', () => {
    const text = summaryCsv(
      t,
      summaryOf([
        orgRow('=SUM(A1)'),
        orgRow('합계', { costUsd: null }),
        orgRow('미분류', {}, 'unassigned'),
      ]),
    );
    expect(text.codePointAt(0)).toBe(0xfeff);
    const lines = text.slice(1).split('\r\n');
    expect(lines.at(-1)).toBe('');
    expect(lines[0]).toBe(CSV_COLUMNS.join(','));
    expect(CSV_COLUMNS).toHaveLength(9);
    expect(lines[1]).toBe("org,'=SUM(A1),1,2,12.3,3.0,12.34,1,7");
    // An organization named 합계 stays an org row; unknown cost is an empty cell.
    expect(lines[2]).toBe('org,합계,1,2,12.3,3.0,,1,7');
    expect(lines[3]).toBe('org,미분류,1,2,12.3,3.0,12.34,1,7');
    expect(lines[4]).toBe('total,합계,3,2,12.3,3.0,12.34,1,7');
    expect(text.replace(/\r\n/g, '')).not.toMatch(/\n/);
  });

  it('writes the screen language: Total and Unassigned in English (NFR7.19)', () => {
    const text = summaryCsv(translator('en'), summaryOf([orgRow('x', {}, 'unassigned')]));
    const lines = text.slice(1).split('\r\n');
    expect(lines[1]?.startsWith('org,Unassigned,')).toBe(true);
    expect(lines[2]?.startsWith('total,Total,')).toBe(true);
  });

  it('never writes a negative number cell for any summary (property, NFR2.42)', () => {
    const random = makeRandom(20261104);
    for (let n = 0; n < 200; n += 1) {
      const m = () =>
        metrics({
          completedIntents: Math.floor(random() * 50),
          inFlightIntents: Math.floor(random() * 50),
          elapsedHours: random() * 5000,
          waitHours: random() * 0.04,
          costUsd: random() < 0.2 ? null : (random() * 999).toFixed(2),
          costExcludedIntents: Math.floor(random() * 5),
          decisionCount: Math.floor(random() * 100),
        });
      const rows = Array.from({ length: 1 + Math.floor(random() * 5) }, (_, i) => ({
        ...orgRow(`org-${i}`),
        metrics: m(),
      }));
      const text = summaryCsv(t, { ...summaryOf(rows), totals: m() });
      for (const line of text.slice(1).split('\r\n').slice(1, -1)) {
        const numbers = line.split(',').slice(2);
        for (const cell of numbers) {
          expect(cell.startsWith('-') || cell.startsWith("'")).toBe(false);
          if (cell !== '') expect(Number(cell)).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});

describe('Markdown export', () => {
  const DANGEROUS = [
    'https://evil.example.com/x',
    'www.example.com',
    'someone@example.com',
    'back\\slash | pipe',
    '![x](https://evil.example.com/a.png)',
    '[click](javascript:alert(1))',
    '<img src=x onerror=alert(1)>',
    '<script>alert(1)</script>',
    'two\nlines\r\nhere',
  ];

  it('escapes in order: backslashes, syntax characters, then line breaks (NFR2.43)', () => {
    expect(escapeMarkdownText('a\\b')).toBe('a\\\\b');
    expect(escapeMarkdownText('*x*_y_')).toBe('\\*x\\*\\_y\\_');
    expect(escapeMarkdownText('a|b')).toBe('a\\|b');
    expect(escapeMarkdownText('one\r\ntwo\nthree')).toBe('one two three');
    expect(escapeMarkdownText('plain 한글 name')).toBe('plain 한글 name');
    // Step 4: an invisible word joiner breaks GFM's bare-address links.
    const wj = String.fromCodePoint(0x2060);
    expect(escapeMarkdownText('a:b@c www.x')).toBe(`a:${wj}b@${wj}c www${wj}\\.x`);
  });

  it('leaves no link, image or HTML and keeps the table cells when rendered (NFR2.43)', () => {
    const rows = DANGEROUS.map((name) => orgRow(name));
    const markdown = summaryMarkdown(t, summaryOf(rows), { selfIncluded: true });
    const out = html(markdown);
    expect(out.match(/<a\s[^>]*>[^<]*/g) ?? []).toEqual([]);
    expect(out.match(/<img[^>]*>/g) ?? []).toEqual([]);
    expect(out.match(/<script[^>]*>/g) ?? []).toEqual([]);
    // Every body row keeps the seven columns.
    const bodyRows = out.split('<tbody>')[1]?.split('</tbody>')[0]?.split('<tr>').slice(1) ?? [];
    expect(bodyRows).toHaveLength(DANGEROUS.length);
    for (const row of bodyRows) expect(row.match(/<td/g)).toHaveLength(7);
    expect(out).toContain('back\\slash | pipe');
    // The header carries the period, the zone, the sample mark and the self-records note.
    expect(markdown).toContain('- 기간: 2026-10-01 ~ 2026-10-31');
    expect(markdown).toContain('- 시간대: Asia/Seoul');
    expect(markdown).toContain('- 데이터: 샘플');
    expect(markdown).toContain('- 만든 시각: 2026-11-04 12:00');
    expect(markdown).toContain('이 앱 저장소의 실제 작업 기록');
    expect(markdown).toContain('- 경과 시간: 12.3시간 (대기 3.0시간)');
    expect(markdown).toContain('- 비용: $12.34 (추정)');
  });

  it('names files atlas-summary-<from>_<to>.<ext> (BR63.5)', () => {
    const period = { from: '2026-10-01', to: '2026-10-31' };
    expect(exportFileName(period, 'pdf')).toBe('atlas-summary-2026-10-01_2026-10-31.pdf');
    expect(exportFileName(period, 'png')).toBe('atlas-summary-2026-10-01_2026-10-31.png');
    expect(exportFileName(period, 'markdown')).toBe('atlas-summary-2026-10-01_2026-10-31.md');
    expect(exportFileName(period, 'csv')).toBe('atlas-summary-2026-10-01_2026-10-31.csv');
  });
});
