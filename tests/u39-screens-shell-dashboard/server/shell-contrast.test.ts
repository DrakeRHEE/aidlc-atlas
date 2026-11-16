// U39 top-bar contrast (A-3, NFR3.393, SC-4): the focus ring of the new info button is the bar's
// focus colour, 3:1 or more against the bar background (the same fixed value in both themes), and
// the new top-bar CSS draws only through the bar variables - the button text and ring in u7.css,
// the result texts and the settings count in u2.css. The bar text, warning text and border pairs
// stay asserted where U37 put them (tests/u37-style-foundation/server/new-colors.test.ts).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHELL_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const shell = (name: string) => SHELL_COLORS.find((v) => v.cssVar === `--atlas-shell-${name}`)!;
const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');
/** The declarations of one CSS rule (selector followed by its block). */
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  return start === -1 ? '' : css.slice(start, css.indexOf('}', start));
};

describe('U39 top-bar contrast (A-3)', () => {
  it('keeps the focus ring 3:1 or more on the bar, the same in both themes', () => {
    const focus = shell('focus');
    const bg = shell('bg');
    expect(focus.light).toBe(focus.dark);
    expect(bg.light).toBe(bg.dark);
    expect(contrastRatio(focus.light, bg.light)).toBeGreaterThanOrEqual(3);
  });

  it('draws the info button and the new top-bar parts through the bar variables only', () => {
    const u7 = read('src/web/u7-demo/u7.css');
    expect(rule(u7, '.u7-info__button')).toContain('color: var(--atlas-shell-text)');
    expect(rule(u7, '.u7-info__button:focus-visible')).toContain(
      'outline: 2px solid var(--atlas-shell-focus)',
    );
    const u2 = read('src/web/u2-ingestion/u2.css');
    expect(rule(u2, '.u2-top__text')).toContain('color: var(--atlas-shell-text)');
    // The count sits inside the Cloudscape button and follows its text colour.
    expect(rule(u2, '.u2-top__badge')).toContain('border: 1px solid currentColor');
    expect(`${rule(u7, '.u7-info__button')}${rule(u2, '.u2-top__badge')}`).not.toMatch(
      /#[0-9a-f]/i,
    );
  });

  it('draws no ring on the content block when it takes the fallback focus (review Minor 5)', () => {
    const bar = read('src/web/app-shell/top-bar.css');
    expect(rule(bar, '.atlas-shell-content:focus')).toContain('outline: none');
  });
});
