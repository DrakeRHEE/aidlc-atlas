// U13 model / agent share donut (BR95.2, AC6.1.1, NFR3.41): a Cloudscape PieChart (donut) of
// the priced rows of one share table with the period total in the middle, an accessible name
// and description in words, ko / en chart strings, and one line under it for what only the
// table below holds (unpriced rows, rounding differences). Names are text only.
import Box from '@cloudscape-design/components/box';
import PieChart, { type PieChartProps } from '@cloudscape-design/components/pie-chart';
import type { ShareRow } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { shareName, usdText } from '../format.ts';
import type { ShareSide } from '../share-colors.ts';
import { donutSlices, usdOfCents as formatUsd, type DonutModel } from './donut-slices.ts';

export interface CostShareDonutProps {
  readonly titleKey: string;
  /** U28 (BR262.1, BR262.2): models use the model colours, agents the agent colours. */
  readonly side: ShareSide;
  readonly rows: readonly ShareRow[];
  readonly totalUsd: string;
  readonly testId: string;
}

interface Segment extends PieChartProps.Datum {
  readonly cents: number;
  readonly percent: number;
}

/** BR95.2: the line under the donut, or null when the slices add up to the total. */
export function donutDiffText(t: Translate, model: DonutModel): string | null {
  const amount = usdText(formatUsd(model.diffCents));
  const hasDiff = model.diffCents !== 0;
  if (model.unknownRows > 0 && hasDiff) {
    return t('u5.charts.diffBoth', { count: model.unknownRows, amount });
  }
  if (model.unknownRows > 0) return t('u5.charts.diffUnknown', { count: model.unknownRows });
  if (hasDiff) return t('u5.charts.diffRounding', { amount });
  return null;
}

export function CostShareDonut(props: CostShareDonutProps) {
  const t = useT();
  const model = donutSlices(props.rows, props.totalUsd, props.side);
  const title = t(props.titleKey);
  const total = usdText(props.totalUsd);
  const data: Segment[] = model.slices.map((s) => ({
    title: s.isOther ? t('u5.charts.other') : shareName(t, s.name),
    value: s.cents / 100,
    color: s.color,
    cents: s.cents,
    percent: s.percent,
  }));
  const segmentText = (s: Segment): string =>
    t('u5.charts.segment', {
      name: s.title,
      amount: usdText(formatUsd(s.cents)),
      percent: s.percent.toFixed(1),
    });
  const diff = donutDiffText(t, model);
  return (
    <div data-testid={props.testId}>
      {/* U41 (BR414.1, NFR3.416): no title of its own - the share container's h2 names it. */}
      <PieChart<Segment>
        variant="donut"
        size="medium"
        data={data}
        hideFilter
        // The legend names every slice; titles around the ring would crowd up to ten slices.
        hideTitles
        hideDescriptions
        innerMetricValue={total}
        innerMetricDescription={t('u5.charts.center')}
        ariaLabel={t('u5.charts.label', { title, total })}
        ariaDescription={data.map(segmentText).join('; ')}
        segmentDescription={(s) => `${usdText(formatUsd(s.cents))}, ${s.percent.toFixed(1)}%`}
        detailPopoverContent={(s) => [
          { key: t('u5.charts.col.amount'), value: usdText(formatUsd(s.cents)) },
          { key: t('u5.charts.col.share'), value: `${s.percent.toFixed(1)}%` },
        ]}
        legendTitle={title}
        i18nStrings={{
          detailsValue: t('u5.charts.col.amount'),
          detailsPercentage: t('u5.charts.col.share'),
          legendAriaLabel: t('u5.charts.legend'),
          detailPopoverDismissAriaLabel: t('u5.charts.dismiss'),
          chartAriaRoleDescription: title,
          segmentAriaRoleDescription: t('u5.charts.col.share'),
        }}
        // U46 (BR461.1, BR463.2): one place drawn by both donuts, told apart by the donut id.
        empty={
          <LazyEmptyState
            place="cost.share"
            fallback={t('u5.share.empty')}
            testId={`${props.testId}-empty`}
          />
        }
      />
      {diff !== null && (
        <Box variant="small" data-testid={`${props.testId}-diff`}>
          {diff}
        </Box>
      )}
    </div>
  );
}
