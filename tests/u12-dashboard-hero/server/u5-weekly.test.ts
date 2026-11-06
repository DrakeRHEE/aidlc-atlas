// U12 U5 door (C20, BR88.5, performance-design.md section 2): CostLedger.weekly over the real
// U5 ledger and U3 hierarchy (made-up stage costs; server time zone Asia/Seoul).
import { afterEach, describe, expect, it } from 'vitest';
import { costWorld, CLONE_A, CLONE_B } from '../../u5-cost/fixtures/cost-builder.ts';
import { u5App, type U5App } from '../../u5-cost/fixtures/u5-setup.ts';
import { costAudit, noCostAudit } from '../fixtures/cost-audit.ts';

const WEEK_STARTS = [
  '2026-09-14',
  '2026-09-21',
  '2026-09-28',
  '2026-10-05',
  '2026-10-12',
  '2026-10-19',
  '2026-10-26',
  '2026-11-02',
];
const LAST_DAY = '2026-11-04';
const TZ = 'Asia/Seoul';

const apps: U5App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function setup(withCost = true) {
  const done = withCost
    ? costAudit([
        // 2026-10-06 00:30 in Seoul: week of 2026-10-05.
        { at: '2026-10-05T15:30:00Z', stage: 'intent-capture', usd: '1.25' },
        // 2026-10-05 00:30 in Seoul (a Sunday in UTC): still the week of 2026-10-05.
        { at: '2026-10-04T15:30:00Z', stage: 'requirements-analysis', usd: '2.00' },
        { at: '2026-10-20T01:00:00Z', stage: 'user-stories', usd: null },
        { at: '2026-11-03T01:00:00Z', stage: 'application-design', usd: '0.50' },
        // 2026-11-05 in Seoul: after lastDay.
        { at: '2026-11-05T01:00:00Z', stage: 'units-generation', usd: '9.99' },
      ])
    : noCostAudit('2026-10-20T01:00:00Z');
  const world = await costWorld([
    {
      name: 'shop',
      spaces: {
        default: [
          { dirName: '261005-done', audit: { [CLONE_A]: done } },
          {
            dirName: '261019-running',
            status: 'in-flight',
            audit: {
              [CLONE_B]: withCost
                ? costAudit([{ at: '2026-10-21T02:00:00Z', stage: 'intent-capture', usd: '3.10' }])
                : noCostAudit('2026-10-21T02:00:00Z'),
            },
          },
        ],
      },
    },
  ]);
  const a = await u5App(world.snapshot, {
    timeZone: TZ,
    now: () => Date.parse('2026-11-04T03:00:00Z'),
  });
  apps.push(a);
  return { ...a, world };
}

const sunday = (monday: string): string =>
  new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);

describe('U12 U5 door: CostLedger.weekly (C20, BR88.5)', () => {
  it("gives each week the same sum as that week's org summary total", async () => {
    const { u5 } = await setup();
    const answer = await u5.ledger.weekly(WEEK_STARTS, LAST_DAY);
    expect(answer.weeks.map((w) => w.weekStart)).toEqual(WEEK_STARTS);
    for (const [i, week] of answer.weeks.entries()) {
      const to = i === 7 ? LAST_DAY : sunday(week.weekStart);
      const summary = await u5.ledger.summary({ level: 'org', from: week.weekStart, to });
      expect(week.usdCents).toBe(summary!.summary.totalCents);
    }
    expect(answer.weeks.map((w) => w.usdCents)).toEqual([0, 0, 0, 325, 0, 310, 0, 50]);
  });

  it('counts an unpriced stage in unknownCount and adds nothing for it', async () => {
    const { u5 } = await setup();
    const week = (await u5.ledger.weekly(WEEK_STARTS, LAST_DAY)).weeks[5]!;
    expect(week).toEqual({
      weekStart: '2026-10-19',
      usdCents: 310,
      knownCount: 1,
      unknownCount: 1,
    });
  });

  it('leaves out stages completed after lastDay', async () => {
    const { u5 } = await setup();
    const today = (await u5.ledger.weekly(WEEK_STARTS, LAST_DAY)).weeks[7]!;
    expect(today.usdCents).toBe(50);
    expect(today.knownCount).toBe(1);
    const later = (await u5.ledger.weekly(WEEK_STARTS, '2026-11-05')).weeks[7]!;
    expect(later.usdCents).toBe(1049);
  });

  it('gives the same value for one range (the text pre-filter) as for eight', async () => {
    const { u5 } = await setup();
    const all = await u5.ledger.weekly(WEEK_STARTS, LAST_DAY);
    const last = await u5.ledger.weekly(['2026-11-02'], LAST_DAY);
    expect(last.weeks).toEqual([all.weeks[7]]);
    // The UTC-Sunday completion that is a Monday in Seoul survives the pre-filter.
    const early = await u5.ledger.weekly(['2026-10-05'], '2026-10-11');
    expect(early.weeks).toEqual([all.weeks[3]]);
    expect(early.weeks[0]!.knownCount).toBe(2);
  });

  it('includes the costs of an intent still in progress', async () => {
    const { u5, world } = await setup();
    const running = world.intents.find((i) => i.intentKey.endsWith('261019-running'))!;
    expect(running.status).toBe('in-flight');
    const week = (await u5.ledger.weekly(WEEK_STARTS, LAST_DAY)).weeks[5]!;
    expect(week.usdCents).toBe(310);
  });

  it('says hasCostEver false and gives zero weeks when no stage has a cost record', async () => {
    const { u5 } = await setup(false);
    const answer = await u5.ledger.weekly(WEEK_STARTS, LAST_DAY);
    expect(answer.hasCostEver).toBe(false);
    expect(answer.weeks.every((w) => w.usdCents === 0 && w.knownCount === 0)).toBe(true);
    const summary = await u5.ledger.summary({ level: 'org' });
    expect(summary!.summary.hasCostEver).toBe(false);
  });

  it("answers with the snapshot's id and hasCostEver true when costs exist", async () => {
    const { u5, store } = await setup();
    const answer = await u5.ledger.weekly(WEEK_STARTS, LAST_DAY);
    expect(answer.snapshotId).toBe(store.get().snapshotId);
    expect(answer.hasCostEver).toBe(true);
    // A weekStart that is not a real date sums nothing.
    expect((await u5.ledger.weekly(['2026-02-30'], LAST_DAY)).weeks[0]!.usdCents).toBe(0);
  });
});
