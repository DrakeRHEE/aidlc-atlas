// Summaries (W23; AC3.3.1-AC3.3.3, BR37.1-BR37.3, BR38.3, BR39.2, BR39.3, BR40.1).
import { describe, expect, it } from 'vitest';
import { createPeriod } from '../../../src/server/u5-cost/ledger/period.ts';
import { buildCostBundle } from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import {
  intentCosts,
  summarize,
  type CostScope,
} from '../../../src/server/u5-cost/ledger/summary.ts';
import { formatUsd } from '../../../src/server/u5-cost/ledger/money.ts';
import {
  ac331World,
  CLONE_A,
  costWorld,
  intentKeyOf,
  readFixture,
  type CostWorld,
} from '../fixtures/cost-builder.ts';

const ctx = createPeriod({ timeZone: 'UTC', now: Date.parse('2026-11-04T00:00:00Z') });
const ALL = ctx.range(null, null);
const OCTOBER = ctx.range('2026-10-01', '2026-10-31');

function run(world: CostWorld, scope: CostScope, period = ALL, page = 1) {
  const result = summarize(buildCostBundle(world.snapshot), world.intents, scope, period, page);
  if (!result) throw new Error('scope not found');
  return result;
}

describe('U5 summaries', () => {
  it('sums the two Claude Code intents to $6.28 and excludes the Kiro one (AC3.3.1)', async () => {
    const world = await ac331World();
    const { summary } = run(world, { level: 'org' });
    expect(formatUsd(summary.totalCents)).toBe('6.28');
    expect(summary.isEstimate).toBe(true);
    expect(summary.includedIntentCount).toBe(2);
    expect(summary.excludedIntentCount).toBe(1);
    expect(summary.excludedByReason).toEqual({
      'unknown-harness': 0,
      'other-harness': 1,
      'no-completed-stage': 0,
      'no-cost-record': 0,
    });
    expect(summary.ranking.map((r) => [r.rank, r.label, r.cents])).toEqual([
      [1, 'checkout', 476],
      [2, 'search', 152],
    ]);
  });

  it('shows the Kiro intent as no information, not $0.00 (AC3.3.2)', async () => {
    const world = await ac331World();
    const { summary } = run(world, {
      level: 'space',
      key: 'github.com/demo-sample/mobile/default',
    });
    expect(summary.rows).toEqual([
      expect.objectContaining({
        key: world.keys.kiro,
        kind: 'intent',
        cents: null,
        excludedIntentCount: 1,
      }),
    ]);
    expect(summary.totalCents).toBe(0);
    expect(summary.hasCostEver).toBe(false);
    const { items } = intentCosts(buildCostBundle(world.snapshot), world.intents, [
      world.keys.kiro,
      world.keys.checkout,
      'no/such/intent',
    ]);
    expect(items).toEqual([
      expect.objectContaining({ status: 'no-info', noInfoReason: 'other-harness', cents: null }),
      expect.objectContaining({ status: 'has-cost', noInfoReason: null, cents: 476 }),
    ]);
  });

  it('shows the one-cent rounding difference of 4.33 + 0.42 against 4.76 (AC3.3.3)', async () => {
    const world = await ac331World();
    const one = run(world, { level: 'intent', key: world.keys.checkout }).summary;
    expect(one.byModel.map((s) => [s.name, s.cents, s.percent])).toEqual([
      ['opus-5-5', 433, 91.2],
      ['sonnet-5-5', 42, 8.8],
    ]);
    expect(one.modelRoundingDiffCents).toBe(1);
    expect(one.agentRoundingDiffCents).toBe(1);
    const all = run(world, { level: 'org' }).summary;
    expect(all.modelRoundingDiffCents).toBe(1);
    expect(all.byAgent.map((s) => s.name)).toEqual(['main', 'aidlc-product-lead-agent']);
  });

  it('tells has-cost, no cost in the period ($0.00) and no information apart (BR37.1)', async () => {
    const shop = { name: 'shop' };
    const world = await costWorld([
      {
        ...shop,
        spaces: {
          default: [
            { dirName: '261005-in', audit: { [CLONE_A]: readFixture('rounding-4-76.md') } },
            { dirName: '260510-out', audit: { [CLONE_A]: readFixture('out-of-period.md') } },
            { dirName: '261014-none', audit: { [CLONE_A]: readFixture('kiro-no-cost.md') } },
          ],
        },
      },
    ]);
    const { summary } = run(
      world,
      { level: 'space', key: 'github.com/demo-sample/shop/default' },
      OCTOBER,
    );
    const byKey = Object.fromEntries(summary.rows.map((r) => [r.label, r.cents]));
    expect(byKey).toEqual({ in: 476, out: 0, none: null });
    expect(summary.includedIntentCount).toBe(1);
    expect(summary.ranking.map((r) => r.label)).toEqual(['in']);
    expect(summary.excludedIntentCount).toBe(1);
    // Without a period, the out-of-period intent has its cost again.
    expect(run(world, { level: 'org' }).summary.totalCents).toBe(476 + 240);
    // A 23:59 UTC month-end completion is in October in UTC and in November in Seoul (BR38.1).
    const edge = await costWorld([
      {
        ...shop,
        spaces: {
          default: [{ dirName: '261031-edge', audit: { [CLONE_A]: readFixture('month-edge.md') } }],
        },
      },
    ]);
    const seoul = createPeriod({ timeZone: 'Asia/Seoul', now: 0 });
    expect(run(edge, { level: 'org' }, OCTOBER).summary.totalCents).toBe(700);
    const inSeoul = run(edge, { level: 'org' }, seoul.range('2026-10-01', '2026-10-31')).summary;
    expect([inSeoul.totalCents, inSeoul.rows[0]!.cents, inSeoul.hasCostEver]).toEqual([0, 0, true]);
    expect(
      run(edge, { level: 'org' }, seoul.range('2026-11-01', '2026-11-30')).summary.totalCents,
    ).toBe(700);
  });

  it('gives the four no-information reasons (BR37.2)', async () => {
    const world = await costWorld([
      { name: 'nofolder', harnessDirs: [], spaces: { default: [{ dirName: '261001-a' }] } },
      { name: 'kiro', harnessDirs: ['.kiro'], spaces: { default: [{ dirName: '261001-b' }] } },
      {
        name: 'claude',
        spaces: {
          default: [
            { dirName: '261001-c', audit: { [CLONE_A]: readFixture('init-only.md') } },
            { dirName: '261001-d', audit: { [CLONE_A]: readFixture('kiro-no-cost.md') } },
          ],
        },
      },
    ]);
    const { summary } = run(world, { level: 'org' });
    expect(summary.excludedByReason).toEqual({
      'unknown-harness': 1,
      'other-harness': 1,
      'no-completed-stage': 1,
      'no-cost-record': 1,
    });
    expect(summary.excludedIntentCount).toBe(4);
    expect(summary.hasCostEver).toBe(false);
    expect(summary.rows.every((r) => r.cents === null)).toBe(true);
  });

  it('includes in-progress intents and counts them (BR38.3)', async () => {
    const world = await costWorld([
      {
        name: 'shop',
        spaces: {
          default: [
            {
              dirName: '261005-running',
              status: 'in-flight',
              audit: { [CLONE_A]: readFixture('rounding-4-76.md') },
            },
            { dirName: '261012-done', audit: { [CLONE_A]: readFixture('cost-1-52.md') } },
          ],
        },
      },
    ]);
    const { summary } = run(world, { level: 'org' });
    expect(summary.inProgressIntentCount).toBe(1);
    expect(summary.totalCents).toBe(628);
    expect(summary.ranking.map((r) => [r.label, r.inProgress])).toEqual([
      ['running', true],
      ['done', false],
    ]);
  });

  it('keeps unpriced models apart: priced sums, partly-unpriced marks, unpriced rows last (BR36.4, BR39.3)', async () => {
    const world = await costWorld([
      {
        name: 'shop',
        spaces: {
          default: [
            { dirName: '261016-models', audit: { [CLONE_A]: readFixture('null-cost.md') } },
          ],
        },
      },
    ]);
    const { summary } = run(world, { level: 'org' });
    expect(summary.totalCents).toBe(375);
    expect(summary.hasUnpriced).toBe(true);
    expect(summary.byModel).toEqual([
      { name: 'opus-5-5', cents: 350, percent: 93.3, partlyUnpriced: false },
      { name: 'mystery-model', cents: 25, percent: 6.7, partlyUnpriced: true },
      { name: 'future-model-9', cents: null, percent: null, partlyUnpriced: true },
    ]);
    expect(summary.modelRoundingDiffCents).toBe(0);
    expect(summary.ranking[0]!.hasUnpriced).toBe(true);
  });

  it('shows an empty team as a $0.00 row with nothing excluded (BR40.1)', async () => {
    const shop = { name: 'shop' };
    const world = await costWorld([
      {
        ...shop,
        spaces: {
          default: [
            { dirName: '261012-search', audit: { [CLONE_A]: readFixture('cost-1-52.md') } },
          ],
          empty: [],
        },
      },
    ]);
    const { summary } = run(world, { level: 'project', key: 'github.com/demo-sample/shop' });
    expect(summary.rows.map((r) => [r.label, r.cents, r.excludedIntentCount])).toEqual([
      ['default', 152, 0],
      ['empty', 0, 0],
    ]);
    expect(
      summarize(
        buildCostBundle(world.snapshot),
        world.intents,
        { level: 'space', key: `${'github.com/demo-sample/shop'}/empty` },
        ALL,
      )!.summary.rows,
    ).toEqual([]);
    expect(intentKeyOf(shop, 'default', '261012-search')).toBe(summary.ranking[0]!.intentKey);
  });

  it('rounds a percent tie half up from integer cents: 201/400 is 50.3 (BR39.3)', async () => {
    // (201 / 400) * 1000 is 502.49999… in floating point; 201 * 1000 / 400 is exactly 502.5.
    const tie = [
      '## Stage Completion',
      '**Timestamp**: 2026-10-10T00:00:00Z',
      '**Event**: STAGE_COMPLETED',
      '**Stage**: requirements-analysis',
      '**Cost USD**: 4.00',
      '**By Model**: model-a=2.01; model-b=1.99',
      '**By Agent**: main=2.01; aidlc-quality-agent=1.99',
      '',
      '---',
      '',
    ].join('\n');
    const world = await costWorld([
      { name: 'shop', spaces: { default: [{ dirName: '261010-tie', audit: { [CLONE_A]: tie } }] } },
    ]);
    const { summary } = run(world, { level: 'org' });
    expect(summary.byModel.map((s) => [s.name, s.percent])).toEqual([
      ['model-a', 50.3],
      ['model-b', 49.8],
    ]);
    expect(summary.byAgent.map((s) => s.percent)).toEqual([50.3, 49.8]);
  });
});
