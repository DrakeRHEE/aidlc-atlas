// U7 scene list (BR56.1, NFR11.9, NFR2.38): eight scenes in three acts, their routes, what they
// need from /demo/featured and the key encoding. Pure functions, no DOM.
import { describe, expect, it } from 'vitest';
import { SCENES, actNumber, positionInAct, sceneHref } from '../../../src/web/u7-demo/scenes.ts';

const FEATURED = {
  featuredProjectKey: 'github.com/demo-platform/orders',
  featuredIntentKey: 'github.com/demo-platform/orders/default/261015-checkout-redesign',
};

describe('U7 scenes', () => {
  it('has eight scenes in order: trace 1-3, outcome 4-6, governance 7-8', () => {
    expect(SCENES.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(SCENES.map((s) => s.act)).toEqual([
      'trace',
      'trace',
      'trace',
      'outcome',
      'outcome',
      'outcome',
      'governance',
      'governance',
    ]);
    expect(SCENES.map((s) => actNumber(s.act))).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
  });

  it('gives the act position of each scene (e.g. trace 3/3, governance 1/2)', () => {
    expect(positionInAct(2)).toEqual({ act: 'trace', position: 3, total: 3 });
    expect(positionInAct(3)).toEqual({ act: 'outcome', position: 1, total: 3 });
    expect(positionInAct(7)).toEqual({ act: 'governance', position: 2, total: 2 });
  });

  it('encodes keys with "/" into one path segment', () => {
    expect(sceneHref(SCENES[1]!, FEATURED)).toBe('/projects/github.com%2Fdemo-platform%2Forders');
    // U11 (BR87.2, C27): scene 3 opens the decisions tab with focus=first-A.
    expect(sceneHref(SCENES[2]!, FEATURED)).toBe(
      '/intents/github.com%2Fdemo-platform%2Forders%2Fdefault%2F261015-checkout-redesign?tab=decisions&focus=first-A',
    );
    expect(sceneHref(SCENES[2]!, { ...FEATURED, featuredIntentKey: 'a/<b>?c#d' })).toBe(
      '/intents/a%2F%3Cb%3E%3Fc%23d?tab=decisions&focus=first-A',
    );
  });

  it('needs a target only on scenes 2, 3, 4 and 6; without one those give no address', () => {
    expect(SCENES.map((s) => s.needs)).toEqual([
      'none',
      'project',
      'intent',
      'intent',
      'none',
      'intent',
      'none',
      'none',
    ]);
    const empty = { featuredProjectKey: null, featuredIntentKey: null };
    expect(SCENES.map((s) => sceneHref(s, empty))).toEqual([
      '/',
      null,
      null,
      null,
      '/cost',
      null,
      '/plugins?tab=status',
      '/documents',
    ]);
    expect(sceneHref(SCENES[1]!, null)).toBeNull();
  });

  it('highlights only through existing data-testid / data-* attributes and u7 message keys', () => {
    for (const s of SCENES) {
      expect(s.highlight).toMatch(/^\[data-testid="[a-z0-9-]+"\](\[data-[a-z]+="[A-Za-z]+"\])?$/);
      expect(s.titleKey).toBe(`u7.scene.${s.number}.title`);
      expect(s.notesKey).toBe(`u7.scene.${s.number}.notes`);
      expect(s.highlightLabelKey).toBe(`u7.scene.${s.number}.highlight`);
    }
    expect(SCENES[2]!.highlight).toBe('[data-testid="u4-graph-point"][data-letter="A"]');
  });
});
