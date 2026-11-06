// C8 requests of the report screen: /reports/summary (with or without a period) and
// /analytics/{kind}. Each request takes the caller's AbortSignal, so a period change drops the
// request it replaces (NFR1.65). The screen never sends a time zone: it learns the server's
// from meta.timeZone (BR61.3).
import type {
  AnalyticsData,
  AnalyticsKind,
  HeroMetricsData,
  PeriodSummary,
  ReportMeta,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';

export interface ReportEnvelope<T> {
  readonly data: T;
  readonly meta: ReportMeta;
}

export interface PeriodDates {
  readonly from: string;
  readonly to: string;
}

const query = (period: PeriodDates | null): string =>
  period === null ? '' : `?${new URLSearchParams({ from: period.from, to: period.to }).toString()}`;

export const fetchSummary = (period: PeriodDates | null, signal?: AbortSignal) =>
  apiGet<PeriodSummary>(`/reports/summary${query(period)}`, signal ? { signal } : {}) as Promise<
    ReportEnvelope<PeriodSummary>
  >;

/** U12 (C19): the dashboard hero numbers (no query: the server's time zone is used). */
export const fetchHeroMetrics = (signal?: AbortSignal) =>
  apiGet<HeroMetricsData>('/metrics/hero', signal ? { signal } : {}) as Promise<
    ReportEnvelope<HeroMetricsData>
  >;

export const fetchAnalytics = <K extends AnalyticsKind>(
  kind: K,
  period: PeriodDates | null,
  signal?: AbortSignal,
) =>
  apiGet<AnalyticsData[K]>(
    `/analytics/${kind}${query(period)}`,
    signal ? { signal } : {},
  ) as Promise<ReportEnvelope<AnalyticsData[K]>>;
