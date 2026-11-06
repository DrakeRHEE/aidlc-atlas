// U13 test helper: a small made-up cost world for the daily cost tests (real U2 parser, real
// U3 hierarchy and U5 ledger through u5App). Two projects; the server time zone is Seoul and
// "now" is 2026-11-04 12:00 there. Nothing is written to the repository.
import { costWorld, CLONE_A, CLONE_B, intentKeyOf } from '../../u5-cost/fixtures/cost-builder.ts';
import { u5App, type U5App } from '../../u5-cost/fixtures/u5-setup.ts';
import {
  costAudit,
  noCostAudit,
  type Completion,
} from '../../u12-dashboard-hero/fixtures/cost-audit.ts';

export const TZ = 'Asia/Seoul';
/** 2026-11-04 (Wednesday) 12:00 in Seoul. */
export const NOW = Date.parse('2026-11-04T03:00:00Z');
export const TODAY = '2026-11-04';

export const SHOP = { name: 'shop' } as const;
export const LAB = { name: 'lab' } as const;
export const SHOP_KEY = 'github.com/demo-sample/shop';
export const DONE_KEY = intentKeyOf(SHOP, 'default', '261005-done');

/** The shop project's stage costs (two clones) and one lab completion. */
export const SHOP_DONE: readonly Completion[] = [
  // 2026-10-05 00:30 in Seoul (still 10-04 in UTC): the earliest local date.
  { at: '2026-10-04T15:30:00Z', stage: 'intent-capture', usd: '2.00' },
  { at: '2026-10-05T15:30:00Z', stage: 'requirements-analysis', usd: '1.25' },
  { at: '2026-10-20T01:00:00Z', stage: 'user-stories', usd: null },
  { at: '2026-11-03T01:00:00Z', stage: 'application-design', usd: '0.50' },
];
export const SHOP_RUNNING: readonly Completion[] = [
  { at: '2026-10-21T02:00:00Z', stage: 'intent-capture', usd: '3.10' },
];
export const LAB_DONE: readonly Completion[] = [
  { at: '2026-10-06T03:00:00Z', stage: 'intent-capture', usd: '9.99' },
];

const apps: U5App[] = [];

export async function cleanupApps(): Promise<void> {
  for (const a of apps.splice(0)) await a.cleanup();
}

/** The real U3 + U5 app over the world (or a world without any stage cost). */
export async function dailyApp(
  options: { withCost?: boolean; extra?: readonly Completion[] } = {},
) {
  const withCost = options.withCost ?? true;
  const world = await costWorld([
    {
      ...SHOP,
      spaces: {
        default: [
          {
            dirName: '261005-done',
            audit: {
              [CLONE_A]: withCost
                ? costAudit([...SHOP_DONE, ...(options.extra ?? [])])
                : noCostAudit('2026-10-20T01:00:00Z'),
            },
          },
          {
            dirName: '261019-running',
            status: 'in-flight',
            audit: {
              [CLONE_B]: withCost ? costAudit(SHOP_RUNNING) : noCostAudit('2026-10-21T02:00:00Z'),
            },
          },
        ],
      },
    },
    {
      ...LAB,
      spaces: {
        default: [
          {
            dirName: '261006-lab',
            audit: {
              [CLONE_A]: withCost ? costAudit(LAB_DONE) : noCostAudit('2026-10-06T03:00:00Z'),
            },
          },
        ],
      },
    },
  ]);
  const a = await u5App(world.snapshot, { timeZone: TZ, now: () => NOW });
  apps.push(a);
  return { ...a, world };
}
