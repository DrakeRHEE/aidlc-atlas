// U13 donut slices (BR95.2, entities.md ShareSlice): the named colours and one "other" slice, the
// other slice's share in cents, unpriced rows left out and counted, the cents between the
// slices and the total, and the edges (the named count or fewer, no rows).
// U41 (BR414.2, SG-30): six named slices on both sides (models were nine, agents eight); the
// expectations move from 9 / 8 to 6 and the category counts 5, 6, 7 and 12 are added.
import { describe, expect, it } from 'vitest';
import type { ShareRow } from '../../../src/shared/contracts/index.ts';
import {
  agentColor,
  modelAgentColor,
  semanticColor,
} from '../../../src/web/app-shell/visual/index.ts';
import {
  centsOf,
  donutSlices,
  NAMED_SLICE_COUNT,
  usdOfCents,
} from '../../../src/web/u5-cost/charts/donut-slices.ts';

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
/** The priced rows 1..n of TWELVE and their sum (12 + 11 + ...). */
const first = (n: number) => TWELVE.slice(0, n);
const sumOf = (rows: readonly ShareRow[]) =>
  rows.reduce((n, r) => n + (centsOf(r.usd) ?? 0), 0) / 100;

describe('U13 donutSlices (BR95.2)', () => {
  it('colours the first six slices with the model/agent colours and makes one neutral other slice', () => {
    const model = donutSlices(TWELVE, '78.00');
    expect(NAMED_SLICE_COUNT).toBe(6);
    expect(model.slices).toHaveLength(7);
    expect(model.slices.slice(0, 6).map((s) => s.color)).toEqual(
      Array.from({ length: 6 }, (_, i) => modelAgentColor(i)),
    );
    const other = model.slices[6]!;
    // Rows 7-12 are 6.00 + 5.00 + 4.00 + 3.00 + 2.00 + 1.00 = 21.00.
    expect(other).toMatchObject({ name: '', isOther: true, cents: 2100 });
    expect(other.color).toBe(semanticColor('neutral').graphic);
    expect(model.slices[0]).toMatchObject({ name: 'model-1', cents: 1200, percent: 15.4 });
  });

  it('gives the other slice the share of its cent sum over the priced sum, not a sum of rounded shares', () => {
    // Three rows of $0.15 after six of $10.00 (6,045 cents): each row's U5 share rounds to
    // 0.2% (0.6% together), but their 45 cents are 0.744...% -> 0.7% of the priced sum.
    const rows = [
      ...Array.from({ length: 6 }, (_, i) => row(`m-${i}`, '10.00', 16.5)),
      ...Array.from({ length: 3 }, (_, i) => row(`x-${i}`, '0.15', 0.2)),
    ];
    const model = donutSlices(rows, '60.45');
    expect(model.slices.at(-1)).toMatchObject({ isOther: true, cents: 45, percent: 0.7 });
    // 21.00 of 78.00 -> 26.9%.
    expect(donutSlices(TWELVE, '78.00').slices.at(-1)!.percent).toBe(26.9);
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

  it('has no other slice with six priced rows or fewer', () => {
    const six = first(6);
    const model = donutSlices(six, '57.00');
    expect(model.slices).toHaveLength(6);
    expect(model.slices.every((s) => !s.isOther)).toBe(true);
  });

  it('makes 5, 6, 7 and 12 categories into 5, 6, 6 + other and 6 + other slices (U41 BR414.2)', () => {
    const shape = (n: number) =>
      donutSlices(first(n), sumOf(first(n)).toFixed(2)).slices.map((s) => (s.isOther ? 'o' : 'n'));
    expect(shape(5)).toEqual(['n', 'n', 'n', 'n', 'n']);
    expect(shape(6)).toEqual(['n', 'n', 'n', 'n', 'n', 'n']);
    expect(shape(7)).toEqual(['n', 'n', 'n', 'n', 'n', 'n', 'o']);
    expect(shape(12)).toEqual(['n', 'n', 'n', 'n', 'n', 'n', 'o']);
    // The other slice is the cent sum of the rest, and every slice adds up to the priced sum.
    const seven = donutSlices(first(7), '63.00');
    expect(seven.slices.at(-1)).toMatchObject({ isOther: true, cents: 600 });
    const all = donutSlices(TWELVE, '78.00');
    expect(all.slices.reduce((n, s) => n + s.cents, 0)).toBe(7800);
    expect(all.diffCents).toBe(0);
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
// its owner's folder). The agent side names its slices with the agent colours (six since U41);
// the model side is unchanged.
describe('U28 donutSlices agent side (BR262.1, BR262.2)', () => {
  it('colours the first six agent slices with the agent colours, all different from the model side', () => {
    const agent = donutSlices(TWELVE, '78.00', 'agent');
    expect(agent.slices.slice(0, 6).map((s) => s.color)).toEqual(
      Array.from({ length: 6 }, (_, i) => agentColor(i)),
    );
    const modelColours = new Set(donutSlices(TWELVE, '78.00', 'model').slices.map((s) => s.color));
    const agentNamed = agent.slices.filter((s) => !s.isOther).map((s) => s.color);
    expect(agentNamed.filter((c) => modelColours.has(c))).toEqual([]);
  });

  it('makes the seventh agent row and later one neutral other slice', () => {
    const agent = donutSlices(TWELVE, '78.00', 'agent');
    expect(agent.slices).toHaveLength(7);
    // Rows 7-12 are 6.00 + 5.00 + 4.00 + 3.00 + 2.00 + 1.00 = 21.00 of 78.00 -> 26.9%.
    expect(agent.slices[6]).toMatchObject({ name: '', isOther: true, cents: 2100, percent: 26.9 });
    expect(agent.slices[6]!.color).toBe(semanticColor('neutral').graphic);
    expect(agent.unknownRows).toBe(1);
    expect(donutSlices(first(6), '57.00', 'agent').slices.some((s) => s.isOther)).toBe(false);
  });

  it('keeps the model side exactly as without a side', () => {
    expect(donutSlices(TWELVE, '78.00', 'model')).toEqual(donutSlices(TWELVE, '78.00'));
    expect(donutSlices(TWELVE, '78.00', 'model').slices).toHaveLength(7);
  });
});
