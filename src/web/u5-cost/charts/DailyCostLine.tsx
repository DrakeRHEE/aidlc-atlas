// U13 daily cost line (BR95.3, AC6.2.1, NFR3.41): one Cloudscape LineChart of the /cost/daily
// points (x = the day, y = dollars, the series.value colour), its tooltip with the unpriced
// stage count of the day, the "only the last 366 days" line when the answer was clipped, and
// [표로 보기] - the same values as a table, whose title gets the focus when it opens.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import LineChart from '@cloudscape-design/components/line-chart';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useEffect, useRef, useState } from 'react';
import type { CostDaily, DailyCostPoint } from '../../../shared/contracts/index.ts';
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
  const [open, setOpen] = useState(false);
  const byDay = new Map(daily.points.map((p) => [Math.round(dayOf(p.date).getTime() / DAY_MS), p]));
  const title = t('u5.charts.daily');
  const data = daily.points.map((p) => ({ x: dayOf(p.date), y: Number(p.usd) }));
  return (
    <div data-testid="u5-chart-daily">
      <SpaceBetween size="xs">
        <Box variant="h3">{title}</Box>
        <LineChart<Date>
          series={[
            {
              type: 'line',
              title,
              data,
              color: semanticColor('series.value').graphic,
              valueFormatter: (y) => usdText(y.toFixed(2)),
            },
          ]}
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
          empty={<Box>{t('u5.empty.noneInPeriod')}</Box>}
        />
        {daily.clipped && (
          <Box variant="small" data-testid="u5-chart-daily-clipped">
            {t('u5.charts.clipped')}
          </Box>
        )}
        <Button
          data-testid="u5-chart-daily-toggle"
          ariaExpanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {t(open ? 'u5.charts.hide' : 'u5.charts.show')}
        </Button>
        {open && <DailyTable points={daily.points} title={title} />}
      </SpaceBetween>
    </div>
  );
}

/** The same values as a table; its title takes the focus when it opens. */
function DailyTable(props: { points: readonly DailyCostPoint[]; title: string }) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div data-testid="u5-chart-daily-table">
      <Table<DailyCostPoint>
        variant="embedded"
        header={
          <h4 ref={heading} tabIndex={-1}>
            {props.title}
          </h4>
        }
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
