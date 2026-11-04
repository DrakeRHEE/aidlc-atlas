// Page plan of the picture exports (NFR1.70): one page, many pages for 200 organizations, the
// canvas limit that makes a PNG impossible, and the last page's height.
import { describe, expect, it } from 'vitest';
import {
  A4_LANDSCAPE_RATIO,
  MAX_CANVAS_PX,
  pageSlices,
} from '../../../src/web/u8-reports-analytics/export/pages.ts';

/** The report area of the summary tab: header + cards about 360 px, then 41 px per table row. */
const areaHeight = (orgs: number): number => 360 + 41 * (orgs + 1);

describe('export page plan', () => {
  it('fits the sample summary on one page and in one PNG', () => {
    const plan = pageSlices(areaHeight(3), 1200, 2);
    expect(plan.pageHeight).toBe(Math.floor(1200 * A4_LANDSCAPE_RATIO));
    expect(plan.pages).toEqual([{ top: 0, height: areaHeight(3) }]);
    expect(plan.pngPossible).toBe(true);
  });

  it('cuts 200 organizations into A4-landscape slices that cover the area exactly', () => {
    const height = areaHeight(200);
    const plan = pageSlices(height, 1200, 2);
    expect(plan.pages.length).toBe(Math.ceil(height / plan.pageHeight));
    expect(plan.pages.length).toBeGreaterThan(5);
    expect(plan.pages.reduce((n, p) => n + p.height, 0)).toBe(height);
    plan.pages.forEach((p, i) => expect(p.top).toBe(i * plan.pageHeight));
    // Each slice stays within the canvas limit at the pixel ratio.
    for (const p of plan.pages) expect(p.height * 2).toBeLessThanOrEqual(MAX_CANVAS_PX);
  });

  it('refuses a PNG above 16,000 device pixels but still plans the PDF', () => {
    const tall = pageSlices(8_001, 1200, 2);
    expect(tall.pngPossible).toBe(false);
    expect(tall.pages.length).toBeGreaterThan(0);
    expect(pageSlices(8_000, 1200, 2).pngPossible).toBe(true);
    expect(pageSlices(500, 9_000, 2).pngPossible).toBe(false);
    expect(pageSlices(0, 1200, 2)).toEqual({ pages: [], pageHeight: 0, pngPossible: false });
    expect(pageSlices(Number.NaN, 1200, 2).pages).toEqual([]);
  });

  it('gives the last page the remaining height and keeps slices under the canvas limit for wide areas', () => {
    const plan = pageSlices(2_000, 1_000, 2);
    const last = plan.pages.at(-1)!;
    expect(plan.pageHeight).toBe(707);
    expect(last).toEqual({ top: 1_414, height: 586 });
    // A very wide area: the slice height is capped by the canvas limit, not the A4 shape.
    const wide = pageSlices(40_000, 30_000, 2);
    expect(wide.pageHeight).toBe(MAX_CANVAS_PX / 2);
  });
});
