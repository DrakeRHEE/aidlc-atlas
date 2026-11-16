// U13 daily cost line (BR95.3, AC6.2.1, NFR3.41): one Cloudscape LineChart of the /cost/daily
// points (x = the day, y = dollars, the series.value colour), its tooltip with the unpriced
// stage count of the day, the "only the last 366 days" line when the answer was clipped, and
// [표로 보기] - the same values as a table, whose title gets the focus when it opens.
// U41 (BR414.1; SG-30, SG-36): the title and [표로 보기] move to the daily cost container's head
// (DailyCostCard, CostCharts.tsx) - the U38 TableViewToggle, which keeps the focus - and the
// table takes the line's place there, named by the container's title.
import Box from '@cloudscape-design/components/box';
import LineChart from '@cloudscape-design/components/line-chart';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import type { CostDaily, DailyCostPoint } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { NumberCell, NumberHeader, semanticColor } from '../../app-shell/visual/index.ts';
import { usdText } from '../format.ts';

const DAY_MS = 86_400_000;

/** '2026-10-03' as the UTC midnight Date the chart's x axis uses (a calendar day, no zone). */
export const dayOf = (date: string): Date => new Date(Date.parse(`${date}T00:00:00Z`));

/** "10월 3일" / "10/3" of a chart day. */
export const dayText = (t: Translate, day: Date): string =>
  t('u5.charts.date', { month: day.getUTCMonth() + 1, day: day.getUTCDate() });

export function DailyCostLine({ daily }: { daily: CostDaily }) {
  const t = useT();
  const byDay = new Map(daily.points.map((p) => [Math.round(dayOf(p.date).getTime() / DAY_MS), p]));
  const title = t('u5.charts.daily');
  const data = daily.points.map((p) => ({ x: dayOf(p.date), y: Number(p.usd) }));
  return (
    <div data-testid="u5-chart-daily">
      <SpaceBetween size="xs">
        <LineChart<Date>
          // U46 (BR461.1): Cloudscape draws `empty` only for an empty series list, so a line
          // without any day passes no series (before, its empty slot could never show).
          series={
            data.length === 0
              ? []
              : [
                  {
                    type: 'line',
                    title,
                    data,
                    color: semanticColor('series.value').graphic,
                    valueFormatter: (y) => usdText(y.toFixed(2)),
                  },
                ]
          }
          xScaleType="time"
          xTickFormatter={(d) => dayText(t, d)}
          yTickFormatter={(y) => usdText(y.toFixed(2))}
          detailPopoverSeriesContent={({ series, x, y }) => {
            const point = byDay.get(Math.round(x.getTime() / DAY_MS));
            const unknown =
              point && point.unknownCount > 0
                ? ` ${t('u5.charts.unknown', { count: point.unknownCount })}`
                : '';
            return { key: series.title, value: `${usdText(y.toFixed(2))}${unknown}` };
          }}
          height={200}
          hideFilter
          hideLegend
          ariaLabel={title}
          i18nStrings={{
            legendAriaLabel: t('u5.charts.legend'),
            detailPopoverDismissAriaLabel: t('u5.charts.dismiss'),
            chartAriaRoleDescription: title,
            xTickFormatter: (d) => dayText(t, d),
            yTickFormatter: (y) => usdText(y.toFixed(2)),
          }}
          // U46 (BR461.1): the empty-state kit, today's sentence as its title.
          empty={
            <LazyEmptyState
              place="cost.daily"
              fallback={t('u5.empty.noneInPeriod')}
              testId="u5-daily-empty"
            />
          }
        />
        {daily.clipped && (
          <Box variant="small" data-testid="u5-chart-daily-clipped">
            {t('u5.charts.clipped')}
          </Box>
        )}
      </SpaceBetween>
    </div>
  );
}

/** The same values as a table, named by the container's title (U41: the focus stays put). */
export function DailyTable(props: { points: readonly DailyCostPoint[]; title: string }) {
  const t = useT();
  return (
    <div data-testid="u5-chart-daily-table">
      <Table<DailyCostPoint>
        variant="embedded"
        ariaLabels={{ tableLabel: props.title }}
        items={[...props.points]}
        trackBy="date"
        columnDefinitions={[
          {
            id: 'date',
            header: t('u5.charts.col.date'),
            isRowHeader: true,
            cell: (p) => p.date,
          },
          // U38 (BR384.2): amount and unknown count are end-aligned number cells.
          {
            id: 'amount',
            header: <NumberHeader>{t('u5.charts.col.amount')}</NumberHeader>,
            cell: (p) => <NumberCell>{usdText(p.usd)}</NumberCell>,
          },
          {
            id: 'unknown',
            header: <NumberHeader>{t('u5.charts.col.unknown')}</NumberHeader>,
            cell: (p) => <NumberCell>{p.unknownCount}</NumberCell>,
          },
        ]}
      />
    </div>
  );
}
