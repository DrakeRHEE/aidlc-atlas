// U12 screen-test answers: C19 data in the exact shared shape (typed against the contract),
// made-up values.
import type {
  HeroMetric,
  HeroMetricsData,
  HeroWeek,
  ReportMeta,
} from '../../../src/shared/contracts/index.ts';

export const HERO_WEEKS: readonly HeroWeek[] = [
  '2026-09-14',
  '2026-09-21',
  '2026-09-28',
  '2026-10-05',
  '2026-10-12',
  '2026-10-19',
  '2026-10-26',
  '2026-11-02',
].map((weekStart, i) => ({ weekStart, partial: i === 7 }));

export const HERO_META: ReportMeta = {
  dataMode: 'demo',
  snapshotId: 'snap-hero-web',
  readAt: '2026-11-04T00:00:00.000Z',
  partial: false,
  failedSources: [],
  timeZone: 'Asia/Seoul',
};

export const humanShare = (extra: Partial<HeroMetric> = {}): HeroMetric => ({
  kind: 'human-share',
  value: 0.25,
  numerator: 2.5,
  denominator: 10,
  points: [null, 0.1, 0.2, 0.3, null, 0.25, 0.4, 0.15],
  emptyReason: null,
  ...extra,
});

export const cost = (extra: Partial<HeroMetric> = {}): HeroMetric => ({
  kind: 'cost',
  value: '141.74',
  numerator: null,
  denominator: null,
  points: ['10.00', '20.00', '0.00', '31.74', '20.00', '20.00', '20.00', '20.00'],
  emptyReason: null,
  isEstimate: true,
  ...extra,
});

export const traceRate = (extra: Partial<HeroMetric> = {}): HeroMetric => ({
  kind: 'trace-rate',
  value: 0.75,
  numerator: 6,
  denominator: 8,
  points: [1, 1, 0.5, 0.75, 1, 0.5, 0.75, 1],
  emptyReason: null,
  ...extra,
});

export const automationRate = (extra: Partial<HeroMetric> = {}): HeroMetric => ({
  kind: 'automation-rate',
  value: 0.375,
  numerator: 3,
  denominator: 8,
  points: [0, 0.5, null, 0.25, 0.5, 0.5, 0.25, 0.5],
  emptyReason: null,
  ...extra,
});

/** A full answer; `metrics` replaces the four metrics when given. */
export function heroData(metrics?: readonly HeroMetric[]): HeroMetricsData {
  return {
    weeks: HERO_WEEKS,
    metrics: metrics ?? [humanShare(), cost(), traceRate(), automationRate()],
  };
}

/** Eight empty weeks: every metric null with its reason. */
export function emptyHeroData(): HeroMetricsData {
  const none = Array<null>(8).fill(null);
  return heroData([
    humanShare({ value: null, numerator: 0, denominator: 0, points: none, emptyReason: 'no-runs' }),
    cost({ value: null, points: none, emptyReason: 'no-cost-ever' }),
    traceRate({
      value: null,
      numerator: 0,
      denominator: 0,
      points: none,
      emptyReason: 'no-human-decisions',
    }),
    automationRate({
      value: null,
      numerator: 0,
      denominator: 0,
      points: none,
      emptyReason: 'no-approvals',
    }),
  ]);
}
