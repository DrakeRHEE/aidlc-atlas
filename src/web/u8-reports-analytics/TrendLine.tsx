// U13 change line of one report number (BR96.3, AC6.3.1-AC6.3.3; the lazy `report-charts`
// chunk): the lead ("전주 대비") and the change text with its arrow and sign, then the U10
// Sparkline of the eight weeks inside one image whose name reads every week's name and value
// (a partial last week is a hollow dot and says why it is cut). Text only (NFR2.43).
// U18 (BR118.3): the hand-drawn key-label card shape renders through the shared MetricCard
// frame - the change text is the value row, the sparkline and the partial-week note sit below;
// the change values, arrow meaning and every test id are unchanged.
import Box from '@cloudscape-design/components/box';
import type { PeriodDelta, TrendMetric, TrendWeek } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { MetricCard, Sparkline } from '../app-shell/visual/index.ts';
import {
  deltaText,
  sparkLabel,
  sparkPoints,
  TREND_LABEL_KEYS,
  weekName,
  type DeltaFacts,
} from './trend-format.ts';

export interface TrendLineProps {
  readonly metric: TrendMetric;
  /** null while the trend is missing (failed): the line says "—". */
  readonly delta: PeriodDelta | null;
  readonly weekly: readonly TrendWeek[];
  readonly prefix: string;
  readonly facts: DeltaFacts;
  /** This week's Monday in the server time zone (tells "this week" from "cut by the period"). */
  readonly thisWeekStart: string;
}

export function TrendLine(props: TrendLineProps) {
  const t = useT();
  const { metric, delta, weekly } = props;
  const last = weekly.at(-1);
  return (
    <div data-testid="u8-trend-line" data-metric={metric}>
      <MetricCard
        label={t(TREND_LABEL_KEYS[metric])}
        value={
          <span data-testid="u8-trend-text">
            {delta === null
              ? t('u8.trend.none')
              : `${props.prefix} ${deltaText(t, delta, props.facts)}`}
          </span>
        }
      >
        {weekly.length > 0 && (
          <div
            role="img"
            aria-label={sparkLabel(t, metric, weekly, props.thisWeekStart)}
            data-testid="u8-trend-spark"
            style={{ inlineSize: '120px' }}
          >
            <div aria-hidden="true">
              <Sparkline
                points={sparkPoints(weekly, metric)}
                currentWeekPartial={last?.partial ?? false}
                label={t(TREND_LABEL_KEYS[metric])}
              />
            </div>
          </div>
        )}
        {last?.partial === true && (
          <Box variant="small" data-testid="u8-trend-partial">
            {weekName(t, last, props.thisWeekStart)}
          </Box>
        )}
      </MetricCard>
    </div>
  );
}
