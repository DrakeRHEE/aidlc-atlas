// Screen-test data for U8 (unit-test-instructions.md: the API client is swapped for test answers
// and the app is drawn with loadRegistrations(); Cloudscape renders for real). /reports/summary
// and /analytics/{kind} are answered here, typed with the C8 contract; every other path falls
// through to the U1 fake (status, settings, sources, demo/featured, the hierarchy). U13 adds
// /reports/trend and /reports/activity (made-up C22 / C23 answers), recorded apart in chartCalls.
import {
  TREND_METRICS,
  type ActivityHeatmap,
  type AnalyticsData,
  type Envelope,
  type Meta,
  type PeriodSummary,
  type ReportMeta,
  type ReportTrend,
  type TrendMetric,
} from '../../../src/shared/contracts/index.ts';
import {
  ApiClientError as ApiClientErrorClass,
  type ApiClientError,
  type FetchOptions,
} from '../../../src/web/api/client.ts';
import { demoData, fakeApi } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import { orgRow, summaryOf } from './export-helpers.ts';

export const SAMPLE = { from: '2026-10-01', to: '2026-10-31' } as const;

export interface U8Call {
  readonly path: string;
  readonly signal: AbortSignal | undefined;
}

export interface FakeU8 {
  /** Summary answer by "from:to" ('first' = no period). */
  summary: (period: { from: string; to: string } | null) => PeriodSummary;
  analytics: Partial<{ [K in keyof AnalyticsData]: AnalyticsData[K] }>;
  /** Paths that never answer (until aborted). */
  hang: Set<string>;
  /** The next summary request fails with this error. */
  fail: ApiClientError | null;
  calls: U8Call[];
  /** U13: the /reports/trend answer of a period. */
  trend: (period: { from: string; to: string }) => ReportTrend;
  /** U13: the /reports/activity answer of a period. */
  activity: (period: { from: string; to: string }, humanOnly: boolean) => ActivityHeatmap;
  /** U13: these chart paths fail (pathname, e.g. '/reports/trend'). */
  chartFail: Set<string>;
  /** U13: the chart paths asked (kept apart from `calls`, whose order tests read). */
  chartCalls: string[];
}

/** U13: a made-up trend: every number up against a previous week, eight whole weeks. */
export function trendOf(period: { from: string; to: string }): ReportTrend {
  const values: Record<TrendMetric, number | string | null> = {
    completedIntents: 12,
    inFlightIntents: 3,
    elapsedHours: 40.5,
    waitHours: 6.25,
    costUsd: '12.34',
    decisionCount: 9,
  };
  const before: Record<TrendMetric, number | string | null> = {
    completedIntents: 10,
    inFlightIntents: 0,
    elapsedHours: 45,
    waitHours: 6.25,
    costUsd: '10.00',
    decisionCount: 9,
  };
  return {
    period,
    previousPeriod: { from: '2026-09-24', to: '2026-09-30' },
    previousHasData: true,
    costHasUnpriced: false,
    deltas: TREND_METRICS.map((metric) => {
      const c = values[metric];
      const p = before[metric];
      const cn = typeof c === 'string' ? Number(c) : (c ?? 0);
      const pn = typeof p === 'string' ? Number(p) : (p ?? 0);
      return {
        metric,
        current: c,
        previous: p,
        change: pn === 0 ? null : (cn - pn) / pn,
        isNew: pn === 0 && cn > 0,
      };
    }),
    weekly: Array.from({ length: 8 }, (_, i) => ({
      weekStart: new Date(Date.parse('2026-09-07T00:00:00Z') + i * 7 * 86_400_000)
        .toISOString()
        .slice(0, 10),
      partial: false,
      metrics: Object.fromEntries(
        TREND_METRICS.map((m) => [m, m === 'costUsd' ? `${i}.00` : i]),
      ) as Record<TrendMetric, number | string | null>,
    })),
  };
}

/** U13: a made-up heatmap: Tuesday 10:00 holds 34 (8 of them human), Monday 0:00 one. */
export function activityOf(
  period: { from: string; to: string },
  humanOnly: boolean,
): ActivityHeatmap {
  const cells = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  cells[1]![10] = humanOnly ? 8 : 34;
  cells[0]![0] = 1;
  const total = cells.flat().reduce((n, c) => n + c, 0);
  return { period, humanOnly, cells, max: Math.max(...cells.flat()), total };
}

export function makeU8Fake(): FakeU8 {
  return {
    summary: (period) =>
      summaryOf(
        [orgRow('demo-data'), orgRow('demo-platform'), orgRow('미분류', {}, 'unassigned')],
        {
          period: { ...(period ?? SAMPLE), timeZone: 'UTC' },
        },
      ),
    analytics: {
      bottleneck: {
        byStage: [
          {
            group: 'stage',
            key: 'requirements-analysis',
            label: 'requirements-analysis',
            closedWaits: 2,
            avgWaitHours: 1.5,
            openWaits: 0,
            otherClosedWaits: 0,
            changeRequests: 0,
          },
          {
            group: 'stage',
            key: 'user-stories',
            label: 'user-stories',
            closedWaits: 1,
            avgWaitHours: 0.5,
            openWaits: 1,
            otherClosedWaits: 0,
            changeRequests: 2,
          },
        ],
        byOrg: [],
      },
      'org-comparison': {
        rows: [
          {
            orgKey: 'github.com/demo-data',
            orgName: 'demo-data',
            intentCount: 3,
            completedCount: 2,
            completionRate: 66.7,
            avgElapsedHours: 12.25,
            pluginAdoptionRate: null,
            pluginLinesCounted: 0,
            pluginLinesUnknown: 2,
          },
        ],
      },
      'rule-spread': {
        groups: [
          {
            text: 'ALWAYS 화면 문구는 한국어와 영어를 함께 채운다.',
            spaces: [
              'github.com/demo-data/insights/default',
              'github.com/demo-platform/orders/default',
            ],
            spaceCount: 2,
            firstLearnedAt: '2026-10-08',
            files: ['project'],
          },
        ],
        bySpace: [
          {
            spaceKey: 'github.com/demo-data/insights/default',
            label: 'insights / default',
            learnedCount: 2,
          },
          {
            spaceKey: 'github.com/demo-platform/orders/default',
            label: 'orders / default',
            learnedCount: 2,
          },
        ],
      },
      quality: {
        granularity: 'week',
        buckets: [
          {
            bucketStart: '2026-10-01',
            bucketEnd: '2026-10-04',
            granularity: 'week',
            reviews: 3,
            notReady: 1,
            findingsCritical: 0,
            findingsMajor: 1,
            findingsMinor: 2,
            findingsOther: 0,
            coverage: 'none',
          },
        ],
        coverage: 'none',
      },
    },
    hang: new Set(),
    fail: null,
    calls: [],
    trend: trendOf,
    activity: activityOf,
    chartFail: new Set(),
    chartCalls: [],
  };
}

const metaOf = (meta: Meta, defaultPeriod = true): ReportMeta => ({
  ...meta,
  timeZone: 'UTC',
  ...(defaultPeriod
    ? { defaultPeriod: { preset: 'custom', ...SAMPLE, basis: 'sample' } as const }
    : {}),
});

export function u8Handlers(fake: FakeU8) {
  const base = fakeApi(demoData());
  const meta: Meta = {
    dataMode: 'demo',
    snapshotId: 'snap-test',
    readAt: '2026-11-01T00:00:01.000Z',
    partial: false,
    failedSources: [],
  };
  async function apiGet(path: string, options: FetchOptions = {}): Promise<Envelope<unknown>> {
    const url = new URL(path, 'http://test');
    if (url.pathname === '/reports/trend' || url.pathname === '/reports/activity') {
      fake.chartCalls.push(path);
      if (fake.chartFail.has(url.pathname)) {
        throw new ApiClientErrorClass('INTERNAL', 500, 'req-500');
      }
      const period = {
        from: url.searchParams.get('from') ?? SAMPLE.from,
        to: url.searchParams.get('to') ?? SAMPLE.to,
      };
      const data =
        url.pathname === '/reports/trend'
          ? fake.trend(period)
          : fake.activity(period, url.searchParams.get('humanOnly') === 'true');
      return { data, meta: metaOf(meta, false) };
    }
    if (url.pathname !== '/reports/summary' && !url.pathname.startsWith('/analytics/')) {
      return base.apiGet(path);
    }
    fake.calls.push({ path, signal: options.signal });
    if (fake.hang.has(path)) {
      await new Promise((_, reject) => {
        options.signal?.addEventListener('abort', () => reject(new Error('aborted')), {
          once: true,
        });
      });
    }
    if (url.pathname === '/reports/summary') {
      if (fake.fail) {
        const err = fake.fail;
        fake.fail = null;
        throw err;
      }
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const period = from && to ? { from, to } : null;
      return { data: fake.summary(period), meta: metaOf(meta) };
    }
    const kind = url.pathname.split('/')[2] as keyof AnalyticsData;
    return { data: fake.analytics[kind], meta: metaOf(meta, false) };
  }
  return { apiGet };
}
