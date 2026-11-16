// U14 model / agent colour numbers of the cost shares (BR105.1, AC7.2.1): the rule the U13
// donut uses (charts/donut-slices.ts) - the rows with a known amount, in the given order, take
// the named colours of their side; the priced rows after those, and every row without an
// amount, take the neutral colour. Outside charts/ so the share bars (first-screen bundle)
// and the lazy cost-charts chunk share one rule without the bars loading that chunk.
// U28 (BR262.1, BR262.2): the side picks the palette - models keep the C25 model colours 1-9,
// agents use the eight agent colours - so no colour means a model in one donut and an agent in
// the other, and a row has one colour in its donut and in its bars.
import type { ShareRow } from '../../shared/contracts/index.ts';
import { agentColor, modelAgentColor, semanticColor } from '../app-shell/visual/index.ts';

/** Which share table a row belongs to. */
export type ShareSide = 'model' | 'agent';

/** The named colours; the rest is neutral. U41 (BR414.2, SG-30): six (was nine since U14). */
export const NAMED_SHARE_COLORS = 6;

/** U28: the named colours per side; U41: six on both sides (were 9 and 8). */
export const NAMED_COLORS_BY_SIDE: Readonly<Record<ShareSide, number>> = {
  model: NAMED_SHARE_COLORS,
  agent: NAMED_SHARE_COLORS,
};

const COLOR_OF: Readonly<Record<ShareSide, (index: number) => string>> = {
  model: modelAgentColor,
  agent: agentColor,
};

/** The var() reference of named colour `index` of a side (beyond the named count: neutral). */
export function sideColor(side: ShareSide, index: number): string {
  return COLOR_OF[side](index);
}

/** The colour number of each row (0-5 since U41), or null for the neutral colour. */
export function shareColorIndex(
  rows: readonly Pick<ShareRow, 'usd'>[],
  side: ShareSide = 'model',
): (number | null)[] {
  const named = NAMED_COLORS_BY_SIDE[side];
  let priced = 0;
  return rows.map((row) => {
    if (row.usd === null) return null;
    const index = priced;
    priced += 1;
    return index < named ? index : null;
  });
}

/** The var() colour reference of each row on its side (default: the model side, as before). */
export function shareColors(
  rows: readonly Pick<ShareRow, 'usd'>[],
  side: ShareSide = 'model',
): string[] {
  return shareColorIndex(rows, side).map((index) =>
    index === null ? semanticColor('neutral').graphic : sideColor(side, index),
  );
}
