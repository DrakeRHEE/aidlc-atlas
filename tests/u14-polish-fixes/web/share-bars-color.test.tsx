// U14 share bar colours (BR105.1, AC7.2.1): each bar has the model/agent colour the U13 donut
// gives the same row (priced rows in order 1-6 since U41, the seventh and later and unpriced rows
// neutral),
// and the names, amounts, percents and test ids stay as before. Made-up rows.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ShareRow } from '../../../src/shared/contracts/index.ts';
import { donutSlices } from '../../../src/web/u5-cost/charts/donut-slices.ts';
import { shareColorIndex } from '../../../src/web/u5-cost/share-colors.ts';
import { ShareBars } from '../../../src/web/u5-cost/ShareBars.tsx';
import { renderInShell } from './helpers.tsx';

const row = (name: string, usd: string | null, percent: number | null): ShareRow => ({
  name,
  usd,
  percent,
  partlyUnpriced: false,
});

const ROWS = [
  ...Array.from({ length: 11 }, (_, i) => row(`model-${i + 1}`, `${20 - i}.00`, 8)),
  row('unpriced-model', null, null),
];

const bars = () =>
  screen.getAllByTestId('u5-share-bar').map((b) => (b as HTMLElement).style.backgroundColor);

// U28 (BR262.1, BR262.2): ShareBars takes its side; the model-side expectations are unchanged,
// and the agent table's bars take the agent colours (--atlas-g-agent-*), not the model ones.
describe('U14 share bar colours (AC7.2.1)', () => {
  it('gives each priced bar the colour of the same row in the donut', () => {
    renderInShell(
      <ShareBars
        titleKey="u5.share.model"
        side="model"
        rows={ROWS}
        diffUsd="0.00"
        testId="u5-share-model"
      />,
    );
    // U41 (BR414.2): six named colours (were nine).
    const slices = donutSlices(ROWS, '200.00').slices.filter((s) => !s.isOther);
    expect(bars().slice(0, 6)).toEqual(slices.map((s) => s.color));
    expect(bars()[0]).toBe('var(--atlas-g-model-1)');
  });

  it('draws the seventh priced row and later, and unpriced rows, in the neutral colour', () => {
    renderInShell(
      <ShareBars
        titleKey="u5.share.model"
        side="model"
        rows={ROWS}
        diffUsd="0.00"
        testId="u5-share-model"
      />,
    );
    expect(bars().slice(6)).toEqual(Array.from({ length: 6 }, () => 'var(--atlas-g-neutral)'));
    expect(shareColorIndex([row('a', null, null), row('b', '1.00', 100)])).toEqual([null, 0]);
  });

  it('keeps the names, amounts, percents and test ids', () => {
    renderInShell(
      <ShareBars
        titleKey="u5.share.agent"
        side="agent"
        rows={ROWS.slice(0, 2)}
        diffUsd="0.00"
        testId="u5-share-agent"
      />,
    );
    expect(screen.getByTestId('u5-share-agent')).toBeTruthy();
    expect(bars()).toEqual(['var(--atlas-g-agent-1)', 'var(--atlas-g-agent-2)']);
    expect(screen.getAllByTestId('u5-share-name').map((n) => n.textContent)).toEqual([
      'model-1',
      'model-2',
    ]);
    expect(screen.getAllByTestId('u5-share-amount')[0]!.textContent).toContain('$20.00');
    expect(screen.getAllByTestId('u5-share-percent')[0]!.textContent).toContain('8.0');
  });
});
