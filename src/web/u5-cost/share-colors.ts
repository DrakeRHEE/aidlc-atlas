// U14 model / agent colour numbers of the cost shares (BR105.1, AC7.2.1): the rule the U13
// donut uses (charts/donut-slices.ts) - the rows with a known amount, in the given order, take
// the C25 model/agent colours 1-9; the tenth priced row and later, and every row without an
// amount, take the neutral colour. Outside charts/ so the share bars (first-screen bundle)
// and the lazy cost-charts chunk share one rule without the bars loading that chunk.
import type { ShareRow } from '../../shared/contracts/index.ts';
import { modelAgentColor, semanticColor } from '../app-shell/visual/index.ts';

/** The named colours; the rest is neutral. */
export const NAMED_SHARE_COLORS = 9;

/** The colour number (0-8) of each row, or null for the neutral colour. */
export function shareColorIndex(rows: readonly Pick<ShareRow, 'usd'>[]): (number | null)[] {
  let priced = 0;
  return rows.map((row) => {
    if (row.usd === null) return null;
    const index = priced;
    priced += 1;
    return index < NAMED_SHARE_COLORS ? index : null;
  });
}

/** The var() colour reference of each row. */
export function shareColors(rows: readonly Pick<ShareRow, 'usd'>[]): string[] {
  return shareColorIndex(rows).map((index) =>
    index === null ? semanticColor('neutral').graphic : modelAgentColor(index),
  );
}
