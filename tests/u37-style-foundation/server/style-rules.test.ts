// U37 style rule judge samples (BR372.1, BR373.1, BR374.1, BR375.2, BR375.3, BR376.1, NFR9.372,
// AC5.4.1-AC5.4.3; logical-components.md LC4): every failing sample gives exactly one finding of
// its kind, every passing sample gives none. The samples are made-up text in this file; no
// repository file is read or changed.
import { describe, expect, it } from 'vitest';
import {
  checkCss,
  checkFile,
  checkSource,
  type Finding,
} from '../../../src/web/app-shell/visual/style-rules.ts';

const OTHER_CSS = 'src/web/u9-sample/sample.css';
const OTHER_TSX = 'src/web/u9-sample/Sample.tsx';
const VISUAL_KIT = 'src/web/app-shell/visual/visual-kit.css';
const COLOUR_CSS = 'src/web/app-shell/visual/semantic-colors.css';
const COLOUR_TS = 'src/web/app-shell/visual/theme-values.ts';

const css = (body: string, file = OTHER_CSS) => checkCss(file, `.x {\n  ${body};\n}\n`);
const one = (found: readonly Finding[], kind: Finding['kind']) => {
  expect(found, JSON.stringify(found)).toHaveLength(1);
  expect(found[0]!.kind).toBe(kind);
  return found[0]!;
};

describe('U37 style rules: failing samples give exactly one finding', () => {
  it('flags a 3-, 6- and 8-digit hex outside the two colour files, with its line', () => {
    one(css('color: #fff'), 'colour');
    expect(one(css('border-color: #0F141A'), 'colour')).toMatchObject({
      file: OTHER_CSS,
      line: 2,
      value: '#0f141a',
    });
    one(css('background: #0f141a80'), 'colour');
    one(css('background: rgba(127, 127, 127, 0.2)'), 'colour');
    one(checkSource(OTHER_TSX, "const C = { bar: '#0972d3' };\n"), 'colour');
  });

  it('flags a raw font size: font-size: 13px and 0.6em, and a raw size in the font shorthand', () => {
    expect(one(css('font-size: 13px'), 'font-size').value).toBe('font-size: 13px');
    one(css('font-size: 0.6em'), 'font-size');
    one(css('font: bold 18px/24px sans-serif'), 'font-size');
  });

  it('flags raw spacing lengths: margin: 6px, padding-left: 1.25em, gap: 10%, a negative length', () => {
    expect(one(css('margin: 6px'), 'spacing').value).toBe('margin: 6px');
    one(css('padding-left: 1.25em'), 'spacing');
    one(css('gap: 10%'), 'spacing');
    one(css('margin-left: -5px'), 'spacing');
    one(css('row-gap: 2px'), 'spacing');
    one(css('margin: calc(100% - var(--atlas-space-xs))'), 'spacing');
  });

  it('flags a var() with a raw fallback and an unknown token name', () => {
    one(css('margin: var(--u4-x, 7px)'), 'spacing');
    one(css('padding: var(--atlas-space-huge)'), 'spacing');
    one(css('gap: var(--some-other)'), 'spacing');
  });

  it('flags box-shadow, gradients, @keyframes, transitions and animation: none', () => {
    one(css('box-shadow: 0 0 1px currentColor'), 'motion');
    one(css('background-image: linear-gradient(var(--a), var(--b))'), 'motion');
    one(css('transition: opacity 0.1s'), 'motion');
    one(css('animation: none'), 'motion');
    one(checkCss(OTHER_CSS, '@keyframes pulse {\n  50% {\n    opacity: 0.5;\n  }\n}\n'), 'motion');
  });

  it('flags an emoji outside comments in CSS and TS (⚠)', () => {
    one(css("content: '⚠'"), 'emoji');
    expect(
      one(checkSource(OTHER_TSX, "const w = 'x';\nconst s = '⚠ 읽기 문제';\n"), 'emoji'),
    ).toMatchObject({
      line: 2,
      value: '⚠',
    });
  });

  it('flags "0 6px" outside visual-kit.css (and outside padding)', () => {
    one(css('padding: 0 6px'), 'spacing');
    one(css('margin: 0 6px', VISUAL_KIT), 'spacing');
  });

  it('flags inline style objects: a string, a CSSProperties constant, a number, a template object', () => {
    expect(
      one(checkSource(OTHER_TSX, "<div style={{ marginBottom: '8px' }} />\n"), 'spacing').value,
    ).toBe("marginBottom: '8px'");
    one(
      checkSource(
        OTHER_TSX,
        "import type { CSSProperties } from 'react';\nconst HEAD: CSSProperties = {\n  fontSize: '12px',\n};\n",
      ),
      'font-size',
    );
    one(checkSource(OTHER_TSX, '<ul style={{ display: "flex", gap: 8 }} />\n'), 'spacing');
    one(
      checkSource(OTHER_TSX, "<b style={{ left: `${x}%`, padding: '4px', top: 0 }} />\n"),
      'spacing',
    );
    // A style object passed by name.
    one(
      checkSource(OTHER_TSX, "const BOX = { padding: '2px 4px' };\n<i style={BOX} />\n"),
      'spacing',
    );
    // Each object of a conditional style expression.
    one(
      checkSource(OTHER_TSX, "<i style={on ? { margin: 0 } : { margin: '3px' }} />\n"),
      'spacing',
    );
    one(checkSource(OTHER_TSX, '<i style={{ paddingInlineStart: `${n * 20}px` }} />\n'), 'spacing');
  });
});

describe('U37 style rules: passing samples give no finding', () => {
  it('passes token var()s, unit size variables, their calc(), 0, auto and inherit', () => {
    expect(css('margin: var(--atlas-space-xs) 0 var(--atlas-space-l) auto')).toEqual([]);
    expect(css('padding-left: var(--u4-list-indent)')).toEqual([]);
    expect(css('margin-left: calc(var(--u4-minimap-handle-width) / -2)')).toEqual([]);
    expect(css('margin: calc(var(--atlas-space-xs) * -1)')).toEqual([]);
    expect(css('gap: 0px; padding: 0; margin: inherit')).toEqual([]);
    expect(css('font-size: var(--atlas-font-small-size)')).toEqual([]);
    expect(css('font-size: inherit')).toEqual([]);
  });

  it('passes "0 6px" padding in visual-kit.css and font: inherit', () => {
    expect(css('padding: 0 6px', VISUAL_KIT)).toEqual([]);
    expect(css('font: inherit')).toEqual([]);
    expect(css('font: bold var(--atlas-font-body-size) / 20px var(--app-font)')).toEqual([]);
  });

  it('passes "#0" key suffixes, "#${...}" and #region; hex only counts inside TS literals', () => {
    const source = [
      '// #region a comment: #ffffff and ⚠ are only a comment',
      'const key = `${dataVersion}#0`;',
      'const id = `#${anchor}`;',
      "const label = 'see #region';",
      'const n = value#1;',
      '/* box-shadow: #000; */',
    ].join('\n');
    expect(checkSource(OTHER_TSX, source)).toEqual([]);
  });

  it('keeps // inside strings and templates (a URL) as text, not a comment', () => {
    const source = "const url = 'https://example.com/#abc';\nconst t = `//#fff`;\n";
    // Both hex-like values are inside literals, so they are read: two colour findings.
    expect(checkSource(OTHER_TSX, source).map((f) => [f.kind, f.line])).toEqual([
      ['colour', 1],
      ['colour', 2],
    ]);
    expect(
      checkSource(OTHER_TSX, "const url = 'https://example.com/a';\nconst b = '⚙';\n"),
    ).toEqual([expect.objectContaining({ kind: 'emoji', line: 2 })]);
  });

  it('skips colour in the two colour files only', () => {
    expect(checkCss(COLOUR_CSS, ':root {\n  --atlas-g-x: #ffffff;\n}\n')).toEqual([]);
    expect(checkSource(COLOUR_TS, "const T = { a: ['#688ae8', '#486de8'] };\n")).toEqual([]);
    one(checkCss('src/web/other/semantic-colors.css', ':root {\n  --x: #ffffff;\n}\n'), 'colour');
  });

  it('does not read keys outside the spacing / font group, SVG attributes or Cloudscape props', () => {
    const source = [
      "<b style={{ left: `${x}%`, inlineSize: '2px', fontWeight: 700, fontFamily: 'inherit' }} />",
      '<text fontSize={10} x={8} />',
      '<Box fontSize="body-s" margin="n" padding={{ top: "s" }} />',
      "<i style={{ ...BASE, gap: 0, fontSize: 'var(--atlas-font-body-size)' }} />",
      'const re = /[\'"]{2}/g; const half = a / 2; const r2 = (x) => /#fff/.test(x);',
      '<Shape point={p} />',
    ].join('\n');
    expect(checkSource(OTHER_TSX, source)).toEqual([]);
  });

  it('blanks CSS comments but keeps their lines, and reads calc() and var() strictly', () => {
    const found = checkCss(
      OTHER_CSS,
      '/* margin: 6px; color: #fff; ⚠\n   two lines */\n.a {\n  margin: 7px;\n}\n',
    );
    expect(found.map((f) => [f.kind, f.line])).toEqual([['spacing', 4]]);
    one(css('margin: calc(var(--u4-x, 2px) / 2)'), 'spacing');
    one(css('margin: calc(var(--atlas-space-xs)'), 'spacing');
  });

  it('scans escapes, regular expressions, JSX and nested values in TS without losing its place', () => {
    const source = [
      '/^a/.test(s);',
      "const s = 'it\\'s #fff';",
      'const t = `a\\`b ${x}`;',
      'const r = /\\/#abc/.test(u); const half = (a + b) / 2;',
      '<p>a</p>',
      "const shade = 'rgba(0, 0, 0, 0.2)';",
      "<i style={kind === 'a' ? { margin: fn('1px', [2]), gap: 0 } : undefined} />",
      "<i style={{ margin: on ? '1px' : '0' }} />",
      'const doc = "style={{ margin: \'1px\' }}";',
    ].join('\n');
    expect(checkSource(OTHER_TSX, source).map((f) => [f.kind, f.line])).toEqual([
      ['colour', 2],
      ['colour', 6],
      ['spacing', 7],
      ['spacing', 8],
    ]);
  });

  it('gives up quietly on an unbalanced style object or CSSProperties constant', () => {
    expect(checkSource(OTHER_TSX, "<i style={{ margin: '1px' ) }} />")).toEqual([]);
    expect(checkSource(OTHER_TSX, "<i style={{ margin: '1px'")).toEqual([]);
    expect(checkSource(OTHER_TSX, "const A: CSSProperties = { margin: '1px'")).toEqual([]);
  });

  it('dispatches by extension and returns findings in line order', () => {
    expect(checkFile('a.json', '{ "x": "⚠" }')).toEqual([]);
    expect(
      checkFile(OTHER_CSS, '.a { margin: 1px; }\n.b { color: #fff; }\n').map((f) => f.line),
    ).toEqual([1, 2]);
    expect(checkFile(OTHER_TSX, "const a = '#fff';").map((f) => f.kind)).toEqual(['colour']);
    expect(checkFile('src/web/x.ts', "const a = '';\n")).toEqual([]);
  });
});
