// U11 intent detail address (C27, BR84.1, NFR2.11): parseDetailQuery picks the tab from the
// five names, falls back by ?event= / ?output= / summary, drops the trace tab while no unit
// fills its slot, keeps only the 'first-A' focus, and intentDetailHref writes tab and focus in a
// fixed order with every value encoded. Pure functions, no DOM.
import { describe, expect, it } from 'vitest';
import {
  DETAIL_TABS,
  parseDetailQuery,
  visibleTabs,
} from '../../../src/web/u4-decisions-time/detail-query.ts';
import { intentDetailHref } from '../../../src/web/u4-decisions-time/paths.ts';

const q = (text: string) => new URLSearchParams(text);

describe('parseDetailQuery (BR84.1)', () => {
  it('opens each of the five tabs it is asked for (trace only with its slot)', () => {
    for (const tab of DETAIL_TABS) {
      expect(parseDetailQuery(q(`tab=${tab}`), true).tab).toBe(tab);
    }
    expect(visibleTabs(true)).toEqual(['summary', 'timeline', 'decisions', 'outputs', 'trace']);
  });

  it('opens the summary for a missing or unknown tab value', () => {
    expect(parseDetailQuery(q(''), true)).toEqual({ tab: 'summary', focus: null });
    expect(parseDetailQuery(q('tab=gantt'), true).tab).toBe('summary');
    expect(parseDetailQuery(q('tab=SUMMARY'), true).tab).toBe('summary');
  });

  it('opens the decisions tab for ?event= without a tab (dashboard and search links)', () => {
    expect(parseDetailQuery(q('event=e1'), false).tab).toBe('decisions');
    expect(parseDetailQuery(q('tab=nope&event=e1'), false).tab).toBe('decisions');
    // An asked tab wins over the event.
    expect(parseDetailQuery(q('tab=timeline&event=e1'), false).tab).toBe('timeline');
  });

  it('opens the outputs tab for ?output= without a tab', () => {
    expect(parseDetailQuery(q('output=a%2Fb.md'), false).tab).toBe('outputs');
    expect(parseDetailQuery(q('event=e1&output=a.md'), false).tab).toBe('decisions');
  });

  it('drops the trace tab while no unit fills intent.detail.trace and falls back', () => {
    expect(visibleTabs(false)).toEqual(['summary', 'timeline', 'decisions', 'outputs']);
    expect(parseDetailQuery(q('tab=trace'), false).tab).toBe('summary');
    expect(parseDetailQuery(q('tab=trace&event=e1'), false).tab).toBe('decisions');
  });

  it("keeps only the 'first-A' focus and ignores any other value", () => {
    expect(parseDetailQuery(q('tab=decisions&focus=first-A'), false).focus).toBe('first-A');
    expect(parseDetailQuery(q('tab=decisions&focus=first-a'), false).focus).toBeNull();
    expect(parseDetailQuery(q('tab=decisions&focus=last-A'), false).focus).toBeNull();
  });

  it('treats a <script> tab or focus value as an unknown value (NFR2.11)', () => {
    const parsed = parseDetailQuery(
      q(`tab=${encodeURIComponent('<script>alert(1)</script>')}&focus=%3Cimg%3E`),
      true,
    );
    expect(parsed).toEqual({ tab: 'summary', focus: null });
  });
});

describe('intentDetailHref with tab and focus (C27)', () => {
  it('writes tab, stage, unit, event, output and focus in a fixed order, encoded', () => {
    expect(
      intentDetailHref('a/b', {
        focus: 'first-A',
        event: 'e#1',
        tab: 'decisions',
        stage: 'code-generation',
        unit: 'u1',
      }),
    ).toBe('/intents/a%2Fb?tab=decisions&stage=code-generation&unit=u1&event=e%231&focus=first-A');
    expect(intentDetailHref('a/b', { tab: null, focus: null })).toBe('/intents/a%2Fb');
    expect(intentDetailHref('k', { tab: 'outputs', output: 'x/y.md' })).toBe(
      '/intents/k?tab=outputs&output=x%2Fy.md',
    );
  });
});
