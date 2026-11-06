// U13 shared stage-cost walk (ledger/scope.ts, performance-design.md section 1): the callback
// visits exactly the stage costs summarize() counts for a scope, and the U12 weekly sums built
// on it are the same as the earlier loop's (the U12 weekly tests also pass unchanged).
import { afterEach, describe, expect, it } from 'vitest';
import { createPeriod } from '../../../src/server/u5-cost/ledger/period.ts';
import { forEachStageCostInScope } from '../../../src/server/u5-cost/ledger/scope.ts';
import type { StageCost } from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import { inScope, type CostScope } from '../../../src/server/u5-cost/ledger/summary.ts';
import {
  weekRanges,
  weeklyCents,
  type WeekRange,
} from '../../../src/server/u5-cost/ledger/weekly.ts';
import { cleanupApps, dailyApp, DONE_KEY, NOW, SHOP_KEY, TZ } from '../fixtures/daily-world.ts';

afterEach(cleanupApps);

describe('U13 forEachStageCostInScope', () => {
  it('visits the stage costs of the in-scope intents only (org, project, intent)', async () => {
    const { u5 } = await dailyApp();
    const view = await u5.ledger.view();
    for (const scope of [
      { level: 'org' } as CostScope,
      { level: 'project', key: SHOP_KEY } as CostScope,
      { level: 'intent', key: DONE_KEY } as CostScope,
    ]) {
      const expected = view.intents
        .filter((s) => inScope(scope, s))
        .reduce((n, s) => n + (view.bundle.byIntent.get(s.intentKey)?.stageCosts.length ?? 0), 0);
      let seen = 0;
      const hasCostEver = forEachStageCostInScope(view, scope, () => {
        seen += 1;
      });
      expect(seen).toBe(expected);
      expect(hasCostEver).toBe(true);
    }
    // org = 4 + 1 + 1, project shop = 4 + 1, intent done = 4.
    let project = 0;
    forEachStageCostInScope(view, { level: 'project', key: SHOP_KEY }, () => (project += 1));
    expect(project).toBe(5);
  });

  it('walks every listed intent without a scope, and reports no cost for a scope without any', async () => {
    const { u5 } = await dailyApp();
    const view = await u5.ledger.view();
    const visited: string[] = [];
    forEachStageCostInScope(view, null, (c) => visited.push(c.stage));
    expect(visited).toHaveLength(6);
    const empty = await dailyApp({ withCost: false });
    const emptyView = await empty.u5.ledger.view();
    expect(forEachStageCostInScope(emptyView, null, () => undefined)).toBe(false);
  });

  it('leaves the U12 weekly sums as the earlier loop gave them', async () => {
    const { u5 } = await dailyApp();
    const view = await u5.ledger.view();
    const dates = createPeriod({ timeZone: TZ, now: NOW }).range(null, null);
    const starts = ['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-11-02'];
    for (const ranges of [
      weekRanges(starts, '2026-11-04'),
      weekRanges(['2026-11-02'], '2026-11-04'),
    ]) {
      // The earlier body of weeklyCents (before the shared walk), kept here as the reference.
      const reference = ranges.map(() => ({ cents: 0, known: 0, unknown: 0 }));
      let hasCostEver = false;
      for (const intent of view.intents) {
        const base = view.bundle.byIntent.get(intent.intentKey);
        if (!base || base.stageCosts.length === 0) continue;
        hasCostEver = true;
        for (const cost of base.stageCosts as readonly StageCost[]) {
          const date = dates.localDate(cost.completedAt);
          const i = ranges.findIndex((r: WeekRange) => date >= r.weekStart && date <= r.lastDate);
          if (i < 0) continue;
          const week = reference[i]!;
          if (cost.costCents === null) week.unknown += 1;
          else {
            week.cents += cost.costCents;
            week.known += 1;
          }
        }
      }
      const result = weeklyCents(view, ranges, dates);
      expect(result.hasCostEver).toBe(hasCostEver);
      expect(result.weeks.map((w) => [w.usdCents, w.knownCount, w.unknownCount])).toEqual(
        reference.map((w) => [w.cents, w.known, w.unknown]),
      );
    }
  });
});
