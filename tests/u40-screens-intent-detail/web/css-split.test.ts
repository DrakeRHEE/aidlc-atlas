// U40 CSS split (NFR8.406, NFR2.403): the entry's u4.css keeps the tooltip shared with the graph
// and the feed group rules but holds no gantt-only rule or variable, and every gantt rule moved
// to the lazy chunk's gantt.css uses tokens or U4 size variables only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCss } from '../../../src/web/app-shell/visual/style-rules.ts';

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const ENTRY = read('src/web/u4-decisions-time/u4.css');
const GANTT_FILE = 'src/web/u4-decisions-time/timeline/gantt.css';
const GANTT = read(GANTT_FILE);
const selectors = (css: string) => [...css.matchAll(/^(\.[\w-]+)[^{]*\{/gm)].map((m) => m[1]!);

describe('gantt CSS split (NFR8.406)', () => {
  it('keeps the shared tooltip and the feed rules in the entry CSS, and no gantt-only rule', () => {
    const entry = selectors(ENTRY);
    expect(entry).toContain('.u4-gantt-tooltip');
    expect(entry).toContain('.u4-gantt-tooltip-end');
    expect(entry).toContain('.u4-feed-group');
    expect(entry).toContain('.u4-feed-group-toggle');
    expect(
      entry.filter((s) => s.startsWith('.u4-gantt') && !s.startsWith('.u4-gantt-tooltip')),
    ).toEqual([]);
    expect(ENTRY).not.toContain('--u4-gantt-');
  });

  it('moves the gantt rules and their two size variables to gantt.css, tokens only', () => {
    const gantt = selectors(GANTT);
    for (const s of ['.u4-gantt', '.u4-gantt-legend', '.u4-gantt-group-toggle', '.u4-gantt-bar']) {
      expect(gantt).toContain(s);
    }
    expect(gantt.some((s) => s.startsWith('.u4-gantt-tooltip'))).toBe(false);
    expect(GANTT).toContain('--u4-gantt-end-label-width');
    expect(GANTT).toContain('--u4-gantt-tooltip-room');
    expect(checkCss(GANTT_FILE, GANTT)).toEqual([]);
  });
});

// Review Minor 1 (NFR3.402): the KPI cell's [다시 시도] sits inside the clipped two-line place,
// so its focus ring is drawn inside the button and never cut.
describe('inline retry focus ring (NFR3.402)', () => {
  const KIT = read('src/web/app-shell/visual/visual-kit.css');
  const rule = (selector: string) => {
    const at = KIT.indexOf(`${selector} {`);
    return at < 0 ? '' : KIT.slice(at, KIT.indexOf('}', at));
  };

  it('draws the ring inside the button while the lines place clips its overflow', () => {
    expect(rule('.atlas-metric__lines')).toContain('overflow: hidden');
    const ring = rule('.atlas-inline-action:focus-visible');
    expect(ring).toContain('outline: 2px solid var(--atlas-focus-ring)');
    expect(ring).toContain('outline-offset: -2px');
  });
});
