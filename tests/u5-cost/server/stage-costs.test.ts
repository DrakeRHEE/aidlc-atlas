// Stage costs per (clone, stage) (BR36.1, BR36.2, BR36.6, NFR6.41, NFR6.44) on the real-shape
// fragments parsed with the real U2 parser.
import { describe, expect, it } from 'vitest';
import type { AuditEntry } from '../../../src/shared/contracts/index.ts';
import {
  buildCostBundle,
  buildIntentCost,
} from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import { parseAudit, sortEntries } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { CLONE_A, CLONE_B, costWorld, intentKeyOf, readFixture } from '../fixtures/cost-builder.ts';

const KEY = 'github.com/demo-sample/shop/default/261001-sample';

async function entriesOf(files: Readonly<Record<string, string>>): Promise<AuditEntry[]> {
  const all: AuditEntry[] = [];
  for (const [clone, file] of Object.entries(files)) {
    all.push(...(await parseAudit(readFixture(file), clone)));
  }
  return sortEntries(all);
}

const costOf = async (files: Readonly<Record<string, string>>) =>
  buildIntentCost(KEY, await entriesOf(files));

describe('U5 stage costs', () => {
  it('keeps only the last completion of a clone and stage: 4.00 then 5.50 is 5.50 (BR36.2)', async () => {
    const cost = await costOf({ [CLONE_A]: 'same-clone-same-stage.md' });
    expect(cost.stageCosts.map((c) => [c.stage, c.costCents])).toEqual([
      ['requirements-analysis', 550],
    ]);
    expect(cost.totalCents).toBe(550);
    expect(cost.nonMonotonicCostStages).toBe(0);
    expect(cost.stageCosts[0]!.completedAt).toBe('2026-10-03T01:00:00.000Z');
  });

  it('treats two completions that differ only in Unit as one stage bucket', async () => {
    const cost = await costOf({ [CLONE_A]: 'unit-only-differs.md' });
    expect(cost.stageCosts.map((c) => [c.stage, c.costCents])).toEqual([['code-generation', 425]]);
    expect(cost.stageCosts[0]!.byAgent).toEqual([{ name: 'aidlc-developer-agent', cents: 425 }]);
  });

  it('adds the values of two clones of the same stage', async () => {
    const cost = await costOf({ [CLONE_A]: 'two-clones-a.md', [CLONE_B]: 'two-clones-b.md' });
    expect(cost.stageCosts.map((c) => [c.cloneId, c.costCents])).toEqual([
      [CLONE_A, 200],
      [CLONE_B, 310],
    ]);
    expect(cost.totalCents).toBe(510);
  });

  it('takes the later entry in the file when two completions share a time', async () => {
    const cost = await costOf({ [CLONE_A]: 'same-second.md' });
    expect(cost.stageCosts.map((c) => c.costCents)).toEqual([200]);
    expect(cost.stageCosts[0]!.recordId.endsWith('#2')).toBe(true);
  });

  it('uses a shrinking last value and counts it: 5.50 then 3.00 is 3.00 + 1', async () => {
    const cost = await costOf({ [CLONE_A]: 'non-monotonic.md' });
    expect(cost.totalCents).toBe(300);
    expect(cost.nonMonotonicCostStages).toBe(1);
  });

  it('counts a completion without Cost USD as a finished stage only (BR36.1)', async () => {
    const cost = await costOf({ [CLONE_A]: 'kiro-no-cost.md' });
    expect(cost.stageCosts).toEqual([]);
    expect(cost.hasCompletedStage).toBe(true);
    expect(cost.auditTimes).toHaveLength(2);
    const unsplit = await costOf({ [CLONE_A]: 'no-by-model.md' });
    expect(unsplit.stageCosts[0]!.byModel).toEqual([{ name: '(구분 없음)', cents: 300 }]);
    expect(unsplit.stageCosts[0]!.byAgent).toEqual([{ name: '(구분 없음)', cents: 300 }]);
    expect(unsplit.stageCosts[0]!.tokens).toEqual({
      in: 40,
      out: 12000,
      cacheRead: 1000000,
      cacheWrite: 50000,
    });
  });

  it('finds no finished stage when only the initialization stages completed', async () => {
    const cost = await costOf({ [CLONE_A]: 'init-only.md' });
    expect(cost.hasCompletedStage).toBe(false);
    expect(cost.stageCosts).toEqual([]);
  });

  it('keeps broken fields out of the sum, counts them and goes on (BR36.3, NFR6.41)', async () => {
    const cost = await costOf({ [CLONE_A]: 'broken-values.md' });
    // Four broken Cost USD values; on the readable stage two By Model and one By Agent pieces.
    expect(cost.stageCosts.map((c) => [c.stage, c.costCents])).toEqual([['code-generation', 100]]);
    expect(cost.brokenCostFields).toBe(4 + 2 + 1);
    expect(cost.hasCompletedStage).toBe(true);
    const unpriced = await costOf({ [CLONE_A]: 'null-cost.md' });
    expect(unpriced.stageCosts.map((c) => c.priceKnown)).toEqual([
      'unknown',
      'partial',
      'known',
      'partial',
    ]);
    expect(unpriced.totalCents).toBe(375);
    expect(unpriced.hasUnpriced).toBe(true);
    // A stage that would overflow the sum is dropped as broken (injected limit, NFR6.47).
    const capped = buildIntentCost(
      KEY,
      await entriesOf({ [CLONE_A]: 'two-clones-a.md', [CLONE_B]: 'two-clones-b.md' }),
      {
        sumLimit: 250,
      },
    );
    expect(capped.totalCents).toBe(200);
    expect(capped.brokenCostFields).toBe(1);
    // A record the parser could never give still only breaks its own intent.
    const shop = { name: 'shop' };
    const world = await costWorld([
      {
        ...shop,
        spaces: {
          default: [
            { dirName: '261001-good', audit: { [CLONE_A]: readFixture('cost-1-52.md') } },
            { dirName: '261002-bad', entries: [null as unknown as AuditEntry] },
          ],
        },
      },
    ]);
    const bundle = buildCostBundle(world.snapshot);
    expect(bundle.failedIntents).toBe(1);
    expect(bundle.byIntent.get(intentKeyOf(shop, 'default', '261001-good'))!.totalCents).toBe(152);
    expect(bundle.byIntent.get(intentKeyOf(shop, 'default', '261002-bad'))!.brokenCostFields).toBe(
      1,
    );
    expect(bundle.brokenCostFields).toBe(1);
    expect(Object.isFrozen(bundle)).toBe(true);
  });
});
