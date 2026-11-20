import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 the Markdown export's org briefing section (BR451.3, BR452.1, BR454.1; NFR2.451, NFR2.452;
// security-design.md SD-1): every text of the handed section rendered with the U8 GFM processor
// leaves no link, image, extra heading, table, line outside the list or script; evidence ids keep
// only the f-<n> shape (and the tail goes without one); the most lines are 24 and the largest
// section (20 lines) keeps its last line; undefined, null and a section are the three ways; the
// section comes after the organization table. Made-up section texts only.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { describe, expect, it } from 'vitest';
import type { ReportExportSection } from '../../../src/shared/contracts/index.ts';
import {
  SECTION_LINES_MAX,
  summaryMarkdown,
} from '../../../src/web/u8-reports-analytics/export/markdown.ts';
import { pageSlices } from '../../../src/web/u8-reports-analytics/export/pages.ts';
import { orgRow, summaryOf, translator } from '../../u8-reports-analytics/web/export-helpers.ts';

const t = translator('ko');
const html = (markdown: string): string =>
  renderToStaticMarkup(createElement(Markdown, { remarkPlugins: [remarkGfm] }, markdown));
const summary = summaryOf([orgRow('alpha')]);
const md = (briefing: ReportExportSection | null | undefined) =>
  summaryMarkdown(t, summary, {
    selfIncluded: false,
    ...(briefing === undefined ? {} : { briefing }),
  });
/** The part after the organization table. */
const tail = (markdown: string): string =>
  markdown.split('## 조직별')[1]!.split('\n\n').slice(2).join('\n\n');

const section = (lines: ReportExportSection['lines'], more: Partial<ReportExportSection> = {}) => ({
  title: '조직 브리핑',
  evidenceWord: '근거',
  lines,
  ...more,
});

const DANGEROUS = [
  '# 제목 * _ [ ] ( ) | < > ! ~ `code`',
  'two\nlines\r\nhere',
  '[a](https://evil.example.com)',
  '![a](https://evil.example.com/x.png)',
  '<https://evil.example.com>',
  'www.example.com',
  '<script>alert(1)</script>',
  '| a | b |\n| --- | --- |',
];

describe('U45 Markdown section escape (NFR2.451, AC13.1.3)', () => {
  it('renders no link, image, extra heading, table, loose line or script', () => {
    const lines = DANGEROUS.map((text, i) => ({
      label: DANGEROUS[(i + 1) % 8]!,
      text,
      evidenceIds: ['f-1'],
    }));
    const markdown = md(section(lines, { title: DANGEROUS[0]!, evidenceWord: DANGEROUS[2]! }));
    const out = html(tail(markdown));
    expect(out.match(/<a\s/g) ?? []).toEqual([]);
    expect(out.match(/<img/g) ?? []).toEqual([]);
    expect(out.match(/<script/g) ?? []).toEqual([]);
    expect(out.match(/<table/g) ?? []).toEqual([]);
    expect(out.match(/<h\d/g)).toHaveLength(1);
    expect(out.match(/<li>/g)).toHaveLength(8);
    expect(out.match(/<p>/g) ?? []).toEqual([]);
    // The whole file keeps one table (the organization table) and its own headings.
    const whole = html(markdown);
    expect(whole.match(/<table/g)).toHaveLength(1);
    expect(whole.match(/<h2/g)).toHaveLength(3);
  });

  it('keeps only f-<n> evidence ids and drops the tail without one (NFR2.452)', () => {
    const markdown = md(
      section([
        {
          label: '요약',
          text: '두 건',
          evidenceIds: ['f-3', 'f-0', 'f-007', 'f-x', '[f-1](u)', '', 'f-12', 'f-12345'],
        },
        { label: '안건 1', text: '세 건', evidenceIds: ['f-x'] },
      ]),
    );
    expect(markdown).toContain('- 요약: 두 건 (근거: f-3, f-12)\n');
    expect(markdown).toContain('- 안건 1: 세 건\n');
  });
});

describe('U45 Markdown section shape (BR451.3, BR452.1, SD-1)', () => {
  it('keeps the last line of the largest section (20 lines) and cuts at 24', () => {
    const many = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ label: `줄 ${i + 1}`, text: '글', evidenceIds: [] }));
    expect(SECTION_LINES_MAX).toBe(24);
    expect(md(section(many(20)))).toContain('- 줄 20: 글\n');
    const cut = md(section(many(25)));
    expect(cut).toContain('- 줄 24: 글\n');
    expect(cut).not.toContain('줄 25');
    expect(cut.match(/^- 줄 /gm)).toHaveLength(24);
  });

  it('appends nothing for undefined, the one line for null and the section after the table', () => {
    const plain = summaryMarkdown(t, summary, { selfIncluded: false });
    expect(md(undefined)).toBe(plain);
    expect(md(null)).toBe(`${plain}\n## 조직 브리핑을 불러오지 못했습니다\n`);
    const shown = md(
      section([
        {
          label: '',
          text: '조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다',
          evidenceIds: [],
        },
      ]),
    );
    expect(shown.startsWith(plain)).toBe(true);
    expect(shown.slice(plain.length)).toBe(
      '\n## 조직 브리핑\n\n- 조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다\n',
    );
    expect(shown.indexOf('## 조직 브리핑')).toBeGreaterThan(shown.indexOf('## 조직별'));
  });

  it('keeps the measured report area with the largest section one PNG (PD-4, NFR1.453)', () => {
    // Measured in the U45 e2e (sample report, the largest section by page.route): 1440 px - area
    // 1,239 px (section 784, without it 455); 900 px - area 1,915 px (section 1,344, without 571).
    const wide = pageSlices(1_239, 1_440, 2);
    const narrow = pageSlices(1_915, 900, 2);
    expect([wide.pngPossible, wide.pages.length, wide.pageHeight]).toEqual([true, 2, 1_018]);
    expect([narrow.pngPossible, narrow.pages.length, narrow.pageHeight]).toEqual([true, 4, 636]);
  });

  it('writes the English null line in English', () => {
    const en = translator('en');
    const out = summaryMarkdown(en, summary, { selfIncluded: false, briefing: null });
    expect(out.endsWith('## Could not load the organization briefing\n')).toBe(true);
  });
});
