// Screen-test data for U5 (unit-test-instructions.md: the API client is swapped for test
// answers; Cloudscape renders for real). The C6 answers are made by the real U5 ledger and
// route converters from the real-shape fixtures, so the screens see exactly the shapes the
// server sends. Other paths fall through to the U4 (and U3, U1) fakes. U13 adds the /cost/daily
// answer (the real ledger's dailyCents and route converter), recorded apart in dailyGets.
import type {
  CostDaily,
  CostMeta,
  CostSummary,
  Envelope,
  IntentCostItem,
} from '../../../src/shared/contracts/index.ts';
import { dailyCents } from '../../../src/server/u5-cost/ledger/daily.ts';
import { createPeriod } from '../../../src/server/u5-cost/ledger/period.ts';
import { buildCostBundle } from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import {
  inScope,
  intentCosts,
  scopeExists,
  summarize,
  type CostScope,
} from '../../../src/server/u5-cost/ledger/summary.ts';
import {
  toCostDaily,
  toCostSummary,
  toIntentCostItem,
} from '../../../src/server/u5-cost/routes.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { makeU4Fake, u4Handlers } from '../../u4-decisions-time/web/helpers.ts';
import type { CostWorld } from '../fixtures/cost-builder.ts';

export const TIME_ZONE = 'Asia/Seoul';

const META = {
  dataMode: 'demo',
  snapshotId: 'snap-u5-web',
  readAt: '2026-11-04T00:00:00.000Z',
  partial: false,
  failedSources: [],
  timeZone: TIME_ZONE,
  brokenCostFields: 0,
  nonMonotonicCostStages: 0,
} as const satisfies CostMeta;

export interface FakeU5 {
  /** Answers /cost/summary (search params of the request); null = 404. */
  summary: (q: URLSearchParams) => Envelope<CostSummary> | null;
  /** Answers /cost/intents for the asked keys. */
  intents: (keys: string[]) => IntentCostItem[];
  /** Hold every /cost answer until released (NFR1.48 tests). */
  hold: boolean;
  held: Array<() => void>;
  /** Fail every /cost answer with this error. */
  fail: ApiClientError | null;
  readonly gets: string[];
  /** U13: answers /cost/daily (search params of the request); null = 404. */
  daily: (q: URLSearchParams) => Envelope<CostDaily> | null;
  /** U13: fail every /cost/daily answer with this error (the other /cost paths are not held). */
  dailyFail: ApiClientError | null;
  /** U13: the /cost/daily paths asked (kept apart from `gets`, whose order tests read). */
  readonly dailyGets: string[];
}

/** U13: /cost/daily answered by the real ledger and route converter over a world. */
export function ledgerDaily(world: CostWorld) {
  const bundle = buildCostBundle(world.snapshot);
  const ctx = createPeriod({ timeZone: TIME_ZONE, now: Date.parse('2026-11-04T00:00:00Z') });
  return (q: URLSearchParams): Envelope<CostDaily> | null => {
    const scope: CostScope = {
      level: (q.get('level') ?? 'org') as CostScope['level'],
      ...(q.get('key') !== null ? { key: q.get('key')! } : {}),
    };
    const view = { bundle, intents: world.intents };
    const inside = world.intents.filter((s) => inScope(scope, s)).length;
    if (!scopeExists(scope, bundle, inside)) return null;
    const result = dailyCents(view, scope, {
      from: q.get('from'),
      to: q.get('to'),
      today: '2026-11-04',
      dates: ctx.range(null, null),
    });
    if (!result.ok) throw new ApiClientError('INVALID_INPUT', 400, 'req-400');
    return { data: toCostDaily(scope, result.value), meta: META } as Envelope<CostDaily>;
  };
}

/** /cost/summary answered by the real ledger over a world. */
export function ledgerSummary(world: CostWorld, extraMeta: Partial<CostMeta> = {}) {
  const bundle = buildCostBundle(world.snapshot);
  const ctx = createPeriod({ timeZone: TIME_ZONE, now: Date.parse('2026-11-04T00:00:00Z') });
  return (q: URLSearchParams): Envelope<CostSummary> | null => {
    const scope: CostScope = {
      level: (q.get('level') ?? 'org') as CostScope['level'],
      ...(q.get('key') !== null ? { key: q.get('key')! } : {}),
    };
    const period = ctx.range(q.get('from'), q.get('to'));
    const result = summarize(bundle, world.intents, scope, period, Number(q.get('page') ?? '1'));
    if (!result) return null;
    return {
      data: toCostSummary(result.summary),
      meta: {
        ...META,
        page: result.page,
        brokenCostFields: result.brokenCostFields,
        nonMonotonicCostStages: result.nonMonotonicCostStages,
        ...extraMeta,
      },
    } as Envelope<CostSummary>;
  };
}

/** /cost/intents answered by the real ledger over a world. */
export function ledgerIntents(world: CostWorld) {
  const bundle = buildCostBundle(world.snapshot);
  return (keys: string[]): IntentCostItem[] =>
    intentCosts(bundle, world.intents, keys).items.map(toIntentCostItem);
}

export function makeU5Fake(world?: CostWorld): FakeU5 {
  return {
    summary: world ? ledgerSummary(world) : () => null,
    intents: world ? ledgerIntents(world) : () => [],
    hold: false,
    held: [],
    fail: null,
    gets: [],
    daily: world ? ledgerDaily(world) : () => null,
    dailyFail: null,
    dailyGets: [],
  };
}

/** apiGet over the U5 fake, falling back to the U4 / U3 / U1 fakes. */
export function u5Handlers(fake: FakeU5, u3Fake = makeFake(), u4Fake = makeU4Fake()) {
  const lower = u4Handlers(u4Fake, u3Fake);
  const answer = (make: () => Envelope<unknown>): Promise<Envelope<unknown>> => {
    if (fake.fail) return Promise.reject(fake.fail);
    if (!fake.hold) {
      try {
        return Promise.resolve(make());
      } catch (err) {
        return Promise.reject(err);
      }
    }
    return new Promise((resolve, reject) => {
      fake.held.push(() => {
        try {
          resolve(make());
        } catch (err) {
          reject(err);
        }
      });
    });
  };
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const url = new URL(path, 'http://test');
    if (url.pathname === '/cost/summary') {
      fake.gets.push(path);
      return answer(() => {
        const found = fake.summary(url.searchParams);
        if (!found) throw new ApiClientError('NOT_FOUND', 404, 'req-404');
        return found;
      });
    }
    if (url.pathname === '/cost/daily') {
      fake.dailyGets.push(path);
      if (fake.dailyFail) return Promise.reject(fake.dailyFail);
      const found = fake.daily(url.searchParams);
      if (!found) return Promise.reject(new ApiClientError('NOT_FOUND', 404, 'req-404'));
      return Promise.resolve(found as Envelope<unknown>);
    }
    if (url.pathname === '/cost/intents') {
      fake.gets.push(path);
      const keys = (url.searchParams.get('keys') ?? '').split(',');
      return answer(() => ({ data: fake.intents(keys), meta: META }) as Envelope<unknown>);
    }
    return lower.apiGet(path);
  };
  return { apiGet, apiSend: lower.apiSend };
}
