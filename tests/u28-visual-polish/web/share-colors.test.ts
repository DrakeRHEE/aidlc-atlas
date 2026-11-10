// U28 cost share colour rule (US9.2 AC9.2.1; BR262.1, BR262.2; NFR6.281): one rule with a side
// argument for the bars and the donut - models keep the nine model colours, agents take the
// eight agent colours, then the neutral colour; unpriced rows are neutral and do not use up a
// colour. Made-up rows.
import { describe, expect, it } from 'vitest';
import type { ShareRow } from '../../../src/shared/contracts/index.ts';
import {
  NAMED_COLORS_BY_SIDE,
  NAMED_SHARE_COLORS,
  shareColorIndex,
  shareColors,
  sideColor,
} from '../../../src/web/u5-cost/share-colors.ts';

const NEUTRAL = 'var(--atlas-g-neutral)';
const priced = (n: number): Pick<ShareRow, 'usd'>[] =>
  Array.from({ length: n }, (_, i) => ({ usd: `${n - i}.00` }));

describe('U28 shareColors by side (BR262.1, BR262.2)', () => {
  it('names nine model colours and eight agent colours, the rest neutral', () => {
    expect(NAMED_COLORS_BY_SIDE).toEqual({ model: 9, agent: 8 });
    expect(NAMED_SHARE_COLORS).toBe(9);
    const agent = shareColors(priced(10), 'agent');
    expect(agent.slice(0, 8)).toEqual(
      Array.from({ length: 8 }, (_, i) => `var(--atlas-g-agent-${i + 1})`),
    );
    expect(agent.slice(8)).toEqual([NEUTRAL, NEUTRAL]);
    const model = shareColors(priced(10), 'model');
    expect(model[8]).toBe('var(--atlas-g-model-9)');
    expect(model[9]).toBe(NEUTRAL);
  });

  it('starts the two sides with different colours (AC9.2.1: first three differ)', () => {
    const model = shareColors(priced(3), 'model');
    const agent = shareColors(priced(3), 'agent');
    expect(model.filter((c) => agent.includes(c))).toEqual([]);
  });

  it('keeps unpriced rows neutral without using up a colour', () => {
    const rows = [{ usd: null }, { usd: '2.00' }, { usd: null }, { usd: '1.00' }];
    expect(shareColorIndex(rows, 'agent')).toEqual([null, 0, null, 1]);
    expect(shareColors(rows, 'agent')).toEqual([
      NEUTRAL,
      'var(--atlas-g-agent-1)',
      NEUTRAL,
      'var(--atlas-g-agent-2)',
    ]);
    expect(shareColors([], 'agent')).toEqual([]);
  });

  it('gives the model side the same result as before (no side argument)', () => {
    const rows = [...priced(11), { usd: null }];
    expect(shareColors(rows, 'model')).toEqual(shareColors(rows));
    expect(shareColorIndex(rows, 'model')).toEqual(shareColorIndex(rows));
    expect(sideColor('agent', 8)).toBe(NEUTRAL);
    expect(sideColor('model', 8)).toBe('var(--atlas-g-model-9)');
  });
});
