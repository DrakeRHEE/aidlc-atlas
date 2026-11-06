// U11 lane clustering (BR86.1; AC4.2.2, AC4.2.3): the 8-unit chain, a 9-unit gap breaking the
// chain, the 24-unit merges one after another, the right end 756, one point, the mark midway
// between first and last, 2,000 points kept to at most 32 marks, and an empty lane.
import { describe, expect, it } from 'vitest';
import {
  clusterLane,
  DRAW_WIDTH,
  MAX_MARKS_PER_LANE,
  MERGE_GAP,
} from '../../../src/web/u4-decisions-time/graph/cluster.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const items = (xs: readonly number[]) => xs.map((x, i) => ({ x, item: `p${i}` }));
const shape = (xs: readonly number[]) =>
  clusterLane(items(xs)).map((m) => [m.kind, m.x, m.members.length]);

describe('clusterLane (BR86.1)', () => {
  it('chains points at most 8 apart into one cluster, however long the chain', () => {
    expect(shape([0, 8, 16, 24, 32, 40])).toEqual([['cluster', 20, 6]]);
  });

  it('breaks the chain at 9 (the 24 merge then joins only the marks closer than 24)', () => {
    // Six single marks 9 apart: merges join 0..36 (each new mark < 24 from the merged one),
    // 45 is 27 from the merged mark at 18 and stays a point.
    expect(shape([0, 9, 18, 27, 36, 45])).toEqual([
      ['cluster', 18, 5],
      ['point', 45, 1],
    ]);
    expect(shape([0, 30])).toEqual([
      ['point', 0, 1],
      ['point', 30, 1],
    ]);
  });

  it('merges marks closer than 24 one after another and leaves every neighbour 24 apart', () => {
    expect(shape([0, 30, 50])).toEqual([
      ['point', 0, 1],
      ['cluster', 40, 2],
    ]);
    const marks = clusterLane(items([0, 20, 40, 60, 61, 100, 123, 147]));
    expect(marks.map((m) => [m.x, m.members])).toEqual([
      [10, ['p0', 'p1']],
      [50.5, ['p2', 'p3', 'p4']],
      [111.5, ['p5', 'p6']],
      [147, ['p7']],
    ]);
    expect(marks.slice(1).every((m, i) => m.x - marks[i]!.x >= MERGE_GAP)).toBe(true);
  });

  it('keeps marks at the right end inside the drawing (x <= 756)', () => {
    expect(shape([740, 750, DRAW_WIDTH])).toEqual([['cluster', 748, 3]]);
    expect(shape([700, DRAW_WIDTH])).toEqual([
      ['point', 700, 1],
      ['point', DRAW_WIDTH, 1],
    ]);
  });

  it('gives one point its own mark at its own x', () => {
    const [mark] = clusterLane(items([123.25]));
    expect(mark).toEqual({
      kind: 'point',
      x: 123.25,
      firstX: 123.25,
      lastX: 123.25,
      members: ['p0'],
      attached: false,
    });
  });

  it('puts a cluster mark midway between its first and last point, not at their mean', () => {
    const [mark] = clusterLane(items([100, 101, 102, 110]));
    expect(mark!.x).toBe(105);
    expect([mark!.firstX, mark!.lastX]).toEqual([100, 110]);
  });

  it('keeps 2,000 points of one lane to at most 32 marks with every point in one (AC4.2.3)', () => {
    const random = makeRandom(20261106);
    const xs = Array.from({ length: 2_000 }, () => random() * DRAW_WIDTH).sort((a, b) => a - b);
    const marks = clusterLane(items(xs));
    expect(MAX_MARKS_PER_LANE).toBe(32);
    expect(marks.length).toBeLessThanOrEqual(MAX_MARKS_PER_LANE);
    expect(marks.length).toBeLessThanOrEqual(1000 / 8);
    expect(marks.reduce((n, m) => n + m.members.length, 0)).toBe(2_000);
    expect(marks.every((m) => m.x >= 0 && m.x <= DRAW_WIDTH)).toBe(true);
  });

  it('gives an empty lane no marks', () => {
    expect(clusterLane([])).toEqual([]);
  });
});

/** An approval A and its own D at the same x (D id = '<A id>:D'). */
const pair = (x: number, id: string) => [
  { x, item: id, id },
  { x, item: `${id}:D`, id: `${id}:D`, partner: id },
];
const marksOf = (list: Parameters<typeof clusterLane<string>>[0]) =>
  clusterLane(list).map((m) => [m.kind, m.x, m.members, m.attached]);

describe('clusterLane step 0: a D with its own A (BR86.1)', () => {
  it('gives an A point and its D its own point at the same x, drawn under it', () => {
    expect(marksOf([{ x: 100, item: 'a0', id: 'a0' }, ...pair(300, 'A1')])).toEqual([
      ['point', 100, ['a0'], false],
      ['point', 300, ['A1'], false],
      ['point', 300, ['A1:D'], true],
    ]);
  });

  it('puts the D into the cluster its A belongs to, right after the A', () => {
    expect(marksOf([{ x: 296, item: 'a0', id: 'a0' }, ...pair(300, 'A1')])).toEqual([
      ['cluster', 298, ['a0', 'A1', 'A1:D'], false],
    ]);
  });

  it('treats a D whose A is not in the lane input as an ordinary point', () => {
    expect(
      marksOf([
        { x: 100, item: 'B:D', id: 'B:D', partner: 'B' },
        { x: 200, item: 'c', id: 'c' },
      ]),
    ).toEqual([
      ['point', 100, ['B:D'], false],
      ['point', 200, ['c'], false],
    ]);
  });
});
