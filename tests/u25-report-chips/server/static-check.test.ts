// U25 static checks (BR235.3, NFR2.251, NFR11.251; security-design.md sections 1 and 8): the
// screen files this unit added or rewrote carry no colour value and no colour variable of their
// own (the chip's colours stay inside DeltaChip, through colors.ts), the U25 rules of
// visual-kit.css set no colour, and no file renders markup from a string. No existing check
// covered "no new colour reference" for these files, so this one does (security-design.md 8).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

const SCREEN_FILES = [
  'src/web/u8-reports-analytics/hero-chips.ts',
  'src/web/u8-reports-analytics/trend-view.ts',
  'src/web/u8-reports-analytics/HeroDeltaChip.tsx',
  'src/web/u8-reports-analytics/ChangeWords.tsx',
  'src/web/u8-reports-analytics/HeroSlot.tsx',
  'src/web/u8-reports-analytics/TrendLine.tsx',
  'src/web/u8-reports-analytics/ReportCharts.tsx',
  'src/web/app-shell/visual/MetricCard.tsx',
  'src/web/app-shell/visual/HeroMetricCard.tsx',
] as const;

/**
 * Colour literals and colour variables: #rgb / #rrggbb(aa), rgb()/hsl(), var(--...). U37
 * (BR371.1): the spacing and type token variables (--atlas-space-*, --atlas-font-*) are not
 * colours, so they do not count.
 */
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|var\(--(?!atlas-space-|atlas-font-)/;

/** The U25 block of visual-kit.css: from its comment to the next U-number comment or the end. */
function u25Css(): string {
  const css = read('src/web/app-shell/visual/visual-kit.css');
  const start = css.indexOf('/* U25 (BR235.1');
  const next = css.indexOf('/* U', start + 4);
  return css.slice(start, next < 0 ? undefined : next);
}

describe('U25 static checks', () => {
  it('adds no colour value or colour variable in the screen files it touched (BR235.3)', () => {
    const hits = SCREEN_FILES.filter((f) => COLOUR.test(read(f)));
    expect(hits).toEqual([]);
  });

  it('sets no colour in its visual-kit.css rules (BR235.3)', () => {
    const block = u25Css();
    expect(block).toContain('.atlas-metric__aside');
    expect(block).not.toMatch(/\bcolor\s*:|background|border-color|fill\s*:|stroke\s*:/);
    expect(COLOUR.test(block)).toBe(false);
  });

  it('renders no markup from a string anywhere it touched (NFR2.251)', () => {
    const hits = SCREEN_FILES.filter((f) => read(f).includes('dangerouslySetInnerHTML'));
    expect(hits).toEqual([]);
    // The chip itself keeps its colours as the three delta variables through colors.ts.
    expect(read('src/web/app-shell/visual/DeltaChip.tsx')).not.toMatch(COLOUR);
  });
});
