// Rows one level below the scope, the ranking pages and the period-aware exclusion count
// (BR37.3, BR40.1, BR40.2).
import { describe, expect, it } from 'vitest';
import { createPeriod } from '../../../src/server/u5-cost/ledger/period.ts';
import { buildCostBundle } from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import { summarize, type CostScope } from '../../../src/server/u5-cost/ledger/summary.ts';
import {
  CLONE_A,
  CLONE_B,
  costWorld,
  intentKeyOf,
  readFixture,
  type CostWorld,
  type IntentSpec,
} from '../fixtures/cost-builder.ts';

const ctx = createPeriod({ timeZone: 'UTC', now: Date.parse('2026-11-04T00:00:00Z') });
const ALL = ctx.range(null, null);

function run(world: CostWorld, scope: CostScope, period = ALL, page = 1) {
  return summarize(buildCostBundle(world.snapshot), world.intents, scope, period, page);
}

const shop = { name: 'shop', org: 'demo-retail' };
const api = { name: 'api', org: 'demo-retail' };
const lab = { name: 'lab', org: 'demo-research' };

async function hierarchy(): Promise<CostWorld> {
  return costWorld([
    {
      ...shop,
      spaces: {
        default: [
          {
            dirName: '261005-checkout',
            audit: { [CLONE_A]: readFixture('rounding-4-76.md') },
          },
          {
            dirName: '261008-design',
            audit: {
              [CLONE_A]: readFixture('two-clones-a.md'),
              [CLONE_B]: readFixture('two-clones-b.md'),
            },
          },
        ],
        payments: [{ dirName: '261012-search', audit: { [CLONE_A]: readFixture('cost-1-52.md') } }],
      },
    },
    {
      ...api,
      spaces: {
        default: [
          { dirName: '261020-units', audit: { [CLONE_A]: readFixture('unit-only-differs.md') } },
        ],
      },
    },
    {
      ...lab,
      spaces: {
        default: [{ dirName: '261022-plain', audit: { [CLONE_A]: readFixture('no-by-model.md') } }],
      },
    },
  ]);
}

const rowsOf = (world: CostWorld, scope: CostScope) =>
  run(world, scope)!.summary.rows.map((r) => [r.kind, r.label, r.cents]);

describe('U5 summary levels', () => {
  it('lists every organization for level org without a key', async () => {
    const world = await hierarchy();
    expect(rowsOf(world, { level: 'org' })).toEqual([
      ['org', 'demo-retail', 476 + 510 + 152 + 425],
      ['org', 'demo-research', 300],
    ]);
    expect(rowsOf(world, { level: 'org', key: 'github.com/demo-retail' })).toEqual([
      ['project', 'shop', 476 + 510 + 152],
      ['project', 'api', 425],
    ]);
  });

  it('lists the teams of a project', async () => {
    const world = await hierarchy();
    expect(rowsOf(world, { level: 'project', key: 'github.com/demo-retail/shop' })).toEqual([
      ['space', 'default', 986],
      ['space', 'payments', 152],
    ]);
    expect(rowsOf(world, { level: 'project' }).map((r) => r[1])).toEqual(['shop', 'api', 'lab']);
  });

  it('lists the intents of a team', async () => {
    const world = await hierarchy();
    const { summary } = run(world, { level: 'space', key: 'github.com/demo-retail/shop/default' })!;
    expect(summary.rows.map((r) => [r.kind, r.label, r.cents, r.inProgress])).toEqual([
      ['intent', 'design', 510, false],
      ['intent', 'checkout', 476, false],
    ]);
    expect(rowsOf(world, { level: 'space' })).toHaveLength(4);
  });

  it('lists the stages of an intent, clones summed, first completion first (BR36.6)', async () => {
    const world = await hierarchy();
    const key = intentKeyOf(shop, 'default', '261008-design');
    expect(rowsOf(world, { level: 'intent', key })).toEqual([['stage', 'application-design', 510]]);
    const many = await costWorld([
      {
        ...shop,
        spaces: {
          default: [
            {
              dirName: '261001-many',
              audit: {
                [CLONE_A]: readFixture('same-clone-same-stage.md'),
                [CLONE_B]: readFixture('rounding-4-76.md'),
              },
            },
          ],
        },
      },
    ]);
    expect(
      rowsOf(many, { level: 'intent', key: intentKeyOf(shop, 'default', '261001-many') }),
    ).toEqual([
      ['stage', 'requirements-analysis', 550],
      ['stage', 'intent-capture', 476],
    ]);
  });

  it('gives no rows but the ranking for level intent without a key, and null for an unknown key', async () => {
    const world = await hierarchy();
    const result = run(world, { level: 'intent' })!;
    expect(result.summary.rows).toEqual([]);
    expect(result.summary.ranking.map((r) => r.cents)).toEqual([510, 476, 425, 300, 152]);
    expect(result.summary.ranking[0]!.context).toBe('shop · default');
    for (const scope of [
      { level: 'org', key: 'github.com/nobody' },
      { level: 'project', key: 'github.com/nobody/x' },
      { level: 'space', key: 'github.com/demo-retail/shop/nothing' },
      { level: 'intent', key: 'no/such/intent' },
    ] as const) {
      expect(run(world, scope), scope.level).toBeNull();
    }
  });

  it('pages the ranking by 20, ties by intentKey, and gives an empty page past the end (BR40.2)', async () => {
    const specs: IntentSpec[] = Array.from({ length: 45 }, (_, i) => ({
      dirName: `2610${String(i).padStart(2, '0')}-same-${String(44 - i).padStart(2, '0')}`,
      audit: { [CLONE_A]: readFixture('cost-1-52.md') },
    }));
    const world = await costWorld([{ ...shop, spaces: { default: specs } }]);
    const first = run(world, { level: 'org' }, ALL, 1)!;
    expect(first.page).toEqual({ page: 1, pageSize: 20, total: 45 });
    expect(first.summary.ranking).toHaveLength(20);
    const keys = first.summary.ranking.map((r) => r.intentKey);
    expect([...keys].sort()).toEqual(keys);
    const third = run(world, { level: 'org' }, ALL, 3)!;
    expect(third.summary.ranking.map((r) => r.rank)).toEqual([41, 42, 43, 44, 45]);
    expect(run(world, { level: 'org' }, ALL, 4)!.summary.ranking).toEqual([]);
    expect(first.summary.totalCents).toBe(45 * 152);
  });

  it('counts a no-info intent in a period by its audit times, else its start date (BR37.3)', async () => {
    const may = [
      '## Stage Start',
      '**Timestamp**: 2026-05-02T00:00:00Z',
      '**Event**: STAGE_STARTED',
      '**Stage**: intent-capture',
      '',
      '---',
      '',
    ].join('\n');
    const world = await costWorld([
      {
        ...shop,
        harnessDirs: ['.kiro'],
        spaces: {
          default: [
            { dirName: '261014-audited', audit: { [CLONE_A]: readFixture('kiro-no-cost.md') } },
            {
              dirName: '260502-may',
              audit: { [CLONE_A]: may },
              startedAt: '2026-10-03T00:00:00.000Z',
            },
            { dirName: '261005-started', startedAt: '2026-10-05T00:00:00.000Z' },
            { dirName: '261006-undated', startedAt: null },
          ],
        },
      },
    ]);
    const october = run(world, { level: 'org' }, ctx.range('2026-10-01', '2026-10-31'))!.summary;
    // audited (Oct 14 entries) and started (no audit, Oct 5 start); not may (audit only in
    // May, its start date is not used) and not undated.
    expect(october.excludedIntentCount).toBe(2);
    expect(october.excludedByReason['other-harness']).toBe(2);
    expect(october.rows.map((r) => r.excludedIntentCount)).toEqual([2]);
    expect(run(world, { level: 'org' })!.summary.excludedIntentCount).toBe(4);
    expect(
      run(world, { level: 'org' }, ctx.range('2026-05-01', '2026-05-31'))!.summary
        .excludedIntentCount,
    ).toBe(1);
  });
});
