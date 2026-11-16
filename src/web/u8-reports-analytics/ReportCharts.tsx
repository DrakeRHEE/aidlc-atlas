// U13 report charts (BR96.3, BR97.2, BR98.1; the lazy `report-charts` chunk): one
// /reports/trend request of the summary's period - a change line and an eight-week sparkline
// under each of the six numbers - and the activity heatmap below. A failed trend leaves every
// line at "—" with [다시 시도]; the heatmap has its own request and states. Loaded by
// LazyReportCharts with React.lazy; the summary table above is unchanged.
// U25 (BR233.1-BR233.3): each card shows the current value with a delta chip (or the earlier
// words) under it; the chips' period label ("전주" / "직전 n일") is computed here once.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useState } from 'react';
import {
  dateInZone,
  mondayOf,
  TREND_METRICS,
  type DateRange,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { fetchReportTrend } from './api.ts';
import { ChartMessages } from './chart-messages.ts';
import { useChartRequest } from './chart-request.ts';
import { ActivityHeatmap } from './heatmap/ActivityHeatmap.tsx';
import { TrendLine } from './TrendLine.tsx';
import { isTrendMetric } from './trend-format.ts';
import { trendPeriodLabel } from './trend-view.ts';

export interface ReportChartsProps {
  readonly period: DateRange;
  /** The server's time zone (meta.timeZone of the summary). */
  readonly timeZone: string;
}

/** The lazy chunk's root: the chart words join the catalog, then the charts draw. */
export default function ReportChartsRoot(props: ReportChartsProps) {
  return (
    <ChartMessages>
      <ReportCharts {...props} />
    </ChartMessages>
  );
}

export function ReportCharts({ period, timeZone }: ReportChartsProps) {
  const t = useT();
  const { from, to } = period;
  const load = useCallback(
    (signal: AbortSignal) => fetchReportTrend({ from, to }, signal),
    [from, to],
  );
  const trend = useChartRequest(`u8:trend:${from}:${to}`, load);
  const data = trend.value?.data ?? null;
  // The instant the charts opened (as the cost screen's presets do).
  const [openedAt] = useState(() => Date.now());
  const thisWeekStart = mondayOf(dateInZone(openedAt, timeZone));
  // U25 (BR233.3): the chips' period label, computed once for the six cards.
  const periodLabel = data ? trendPeriodLabel(t, data.period, data.previousPeriod) : '';
  const deltas = new Map(
    (data?.deltas ?? []).filter((d) => isTrendMetric(d.metric)).map((d) => [d.metric, d]),
  );
  // U41 (BR412.3): 20 px between the containers; the heatmap draws its own container (BR413.4).
  return (
    <SpaceBetween size="l">
      <div data-testid="u8-trend">
        <Container header={<Header variant="h2">{t('u8.trend.title')}</Header>}>
          <SpaceBetween size="s">
            {trend.value === null && !trend.failed && (
              <Box aria-live="polite" data-testid="u8-trend-loading">
                {t('u8.loading')}
              </Box>
            )}
            {trend.failed && (
              <SpaceBetween size="xs" direction="horizontal">
                <Box data-testid="u8-trend-failed">{t('u8.heat.failed')}</Box>
                <Button onClick={trend.reload}>{t('u8.retry')}</Button>
              </SpaceBetween>
            )}
            <ColumnLayout columns={3} variant="text-grid">
              {TREND_METRICS.map((metric) => (
                <TrendLine
                  key={metric}
                  metric={metric}
                  delta={deltas.get(metric) ?? null}
                  weekly={data?.weekly ?? []}
                  periodLabel={periodLabel}
                  facts={{
                    previousHasData: data?.previousHasData ?? false,
                    costHasUnpriced: data?.costHasUnpriced ?? false,
                  }}
                  thisWeekStart={thisWeekStart}
                />
              ))}
            </ColumnLayout>
          </SpaceBetween>
        </Container>
      </div>
      <ActivityHeatmap period={period} />
    </SpaceBetween>
  );
}
