// U13 donut slices (BR95.2, entities.md ShareSlice): nine colours and one "other" slice, the
// other slice's share in cents, unpriced rows left out and counted, the cents between the
// slices and the total, and the edges (nine rows or fewer, no rows).
import { describe, expect, it } from 'vitest';
import type { ShareRow } from '../../../src/shared/contracts/index.ts';
import {
  agentColor,
  modelAgentColor,
  semanticColor,
} from '../../../src/web/app-shell/visual/index.ts';
import { centsOf, donutSlices, usdOfCents } from '../../../src/web/u5-cost/charts/donut-slices.ts';

const row = (name: string, usd: string | null, percent: number | null): ShareRow => ({
  name,
  usd,
  percent,
  partlyUnpriced: false,
});

/** Twelve priced rows of 12.00 down to 1.00 (sum 78.00) and one unpriced row. */
const TWELVE = [
  ...Array.from({ length: 12 }, (_, i) =>
    row(`model-${i + 1}`, `${12 - i}.00`, Math.round(((12 - i) * 1000) / 78) / 10),
  ),
  row('future-model', null, null),
];

describe('U13 donutSlices (BR95.2)', () => {
  it('colours the first nine slices with the model/agent colours and makes one neutral other slice', () => {
    const model = donutSlices(TWELVE, '78.00');
    expect(model.slices).toHaveLength(10);
    expect(model.slices.slice(0, 9).map((s) => s.color)).toEqual(
      Array.from({ length: 9 }, (_, i) => modelAgentColor(i)),
    );
    const other = model.slices[9]!;
    expect(other).toMatchObject({ name: '', isOther: true, cents: 600 });
    expect(other.color).toBe(semanticColor('neutral').graphic);
    expect(model.slices[0]).toMatchObject({ name: 'model-1', cents: 1200, percent: 15.4 });
  });

  it('gives the other slice the share of its cent sum over the priced sum, not a sum of rounded shares', () => {
    // Three rows of $0.15 after nine of $10.00 (9,045 cents): each row's U5 share rounds to
    // 0.2% (0.6% together), but their 45 cents are 0.497...% -> 0.5% of the priced sum.
    const rows = [
      ...Array.from({ length: 9 }, (_, i) => row(`m-${i}`, '10.00', 11.1)),
      ...Array.from({ length: 3 }, (_, i) => row(`x-${i}`, '0.15', 0.2)),
    ];
    const model = donutSlices(rows, '90.45');
    expect(model.slices.at(-1)).toMatchObject({ isOther: true, cents: 45, percent: 0.5 });
    expect(donutSlices(TWELVE, '78.00').slices.at(-1)!.percent).toBe(7.7);
  });

  it('leaves unpriced rows out of the slices and counts them', () => {
    const model = donutSlices(TWELVE, '78.00');
    expect(model.unknownRows).toBe(1);
    expect(model.slices.some((s) => s.name === 'future-model')).toBe(false);
  });

  it('keeps the cents between the slices and the total (rounding and partly unpriced stages)', () => {
    const model = donutSlices([row('opus', '4.75', 100)], '4.76');
    expect(model.diffCents).toBe(1);
    expect(donutSlices([row('opus', '4.76', 100)], '4.76').diffCents).toBe(0);
    expect(usdOfCents(model.diffCents)).toBe('0.01');
    expect(usdOfCents(-1)).toBe('-0.01');
  });

  it('has no other slice with nine priced rows or fewer', () => {
    const nine = TWELVE.slice(0, 9);
    const model = donutSlices(nine, '68.00');
    expect(model.slices).toHaveLength(9);
    expect(model.slices.every((s) => !s.isOther)).toBe(true);
  });

  it('gives no slices for no rows, and reads money texts as cents', () => {
    expect(donutSlices([], '0.00')).toEqual({
      slices: [],
      totalCents: 0,
      unknownRows: 0,
      diffCents: 0,
    });
    expect([centsOf('12.3'), centsOf('-0.05'), centsOf(null), centsOf('x.y')]).toEqual([
      1230,
      -5,
      null,
      null,
    ]);
    // A priced sum of 0 gives the other slice a 0 share.
    const zeros = Array.from({ length: 10 }, (_, i) => row(`z-${i}`, '0.00', 0));
    expect(donutSlices(zeros, '0.00').slices.at(-1)!.percent).toBe(0);
  });
});

// U28 (BR262.1, BR262.2; NFR9.281 owner rule: the code added to donut-slices.ts is tested in
// its owner's folder). The agent side names eight slices with the agent colours; the model
// side is unchanged.
describe('U28 donutSlices agent side (BR262.1, BR262.2)', () => {
  it('colours the first eight agent slices with the agent colours, all different from the model side', () => {
    const agent = donutSlices(TWELVE, '78.00', 'agent');
    expect(agent.slices.slice(0, 8).map((s) => s.color)).toEqual(
      Array.from({ length: 8 }, (_, i) => agentColor(i)),
    );
    const modelColours = new Set(donutSlices(TWELVE, '78.00', 'model').slices.map((s) => s.color));
    const agentNamed = agent.slices.filter((s) => !s.isOther).map((s) => s.color);
    expect(agentNamed.filter((c) => modelColours.has(c))).toEqual([]);
  });

  it('makes the ninth agent row and later one neutral other slice', () => {
    const agent = donutSlices(TWELVE, '78.00', 'agent');
    expect(agent.slices).toHaveLength(9);
    // Rows 9-12 are 4.00 + 3.00 + 2.00 + 1.00 = 10.00 of 78.00 -> 12.8%.
    expect(agent.slices[8]).toMatchObject({ name: '', isOther: true, cents: 1000, percent: 12.8 });
    expect(agent.slices[8]!.color).toBe(semanticColor('neutral').graphic);
    expect(agent.unknownRows).toBe(1);
    expect(donutSlices(TWELVE.slice(0, 8), '68.00', 'agent').slices.some((s) => s.isOther)).toBe(
      false,
    );
  });

  it('keeps the model side exactly as without a side', () => {
    expect(donutSlices(TWELVE, '78.00', 'model')).toEqual(donutSlices(TWELVE, '78.00'));
    expect(donutSlices(TWELVE, '78.00', 'model').slices).toHaveLength(10);
  });
});
