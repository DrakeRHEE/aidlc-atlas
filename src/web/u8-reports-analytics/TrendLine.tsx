// U13 change line of one report number (BR96.3, AC6.3.1-AC6.3.3; the lazy `report-charts`
// chunk): the Sparkline of the eight weeks inside one image whose name reads every week's name
// and value (a partial last week is a hollow dot and says why it is cut). Text only (NFR2.43).
// U18 (BR118.3): the card shape renders through the shared MetricCard frame; every test id is
// unchanged.
// U25 (BR233.1-BR233.5, BR235.1; AC5.3.1, AC5.3.2): the value row is the metric's current value
// (the summary card's format) and the change sits in the secondary line - the U22 DeltaChip with
// the period label inside it, or the earlier words; the cost card's unpriced note moves into
// an info-icon popover. The long change line and its difference amounts are gone, so the cost
// card no longer grows into its neighbour.
import Box from '@cloudscape-design/components/box';
import type { PeriodDelta, TrendMetric, TrendWeek } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
// DeltaChip from its own file: the `delta-chip` chunk shared with the hero (NFR10.251).
import { DeltaChip } from '../app-shell/visual/DeltaChip.tsx';
import { MetricCard, Sparkline } from '../app-shell/visual/index.ts';
import { ChangeWords } from './ChangeWords.tsx';
import {
  sparkLabel,
  sparkPoints,
  TREND_LABEL_KEYS,
  weekName,
  type DeltaFacts,
} from './trend-format.ts';
import { currentValueText, periodDeltaToDelta, showsUnpricedNote } from './trend-view.ts';

export interface TrendLineProps {
  readonly metric: TrendMetric;
  /** null while the trend is missing (failed or loading): the value and the change say "—". */
  readonly delta: PeriodDelta | null;
  readonly weekly: readonly TrendWeek[];
  /** BR233.3: "전주" / "직전 n일" - the chip's period label ('' while there is no trend). */
  readonly periodLabel: string;
  readonly facts: DeltaFacts;
  /** This week's Monday in the server time zone (tells "this week" from "cut by the period"). */
  readonly thisWeekStart: string;
}

export function TrendLine(props: TrendLineProps) {
  const t = useT();
  const { metric, delta, weekly } = props;
  const last = weekly.at(-1);
  const view = periodDeltaToDelta(delta, props.facts);
  const note = showsUnpricedNote(delta, view, props.facts) ? t('u8.trend.unpriced') : undefined;
  return (
    <div data-testid="u8-trend-line" data-metric={metric}>
      <MetricCard
        // U41 (BR412.1, 2.2 table): "직전 기간 대비" is the display step (the default, named).
        numberSize="display"
        label={t(TREND_LABEL_KEYS[metric])}
        value={<span data-testid="u8-trend-text">{currentValueText(t, delta)}</span>}
        secondary={
          <span data-testid="u8-trend-change" data-kind={view.kind}>
            {view.kind === 'chip' ? (
              <DeltaChip
                delta={view.delta}
                {...(props.periodLabel ? { periodLabel: props.periodLabel } : {})}
                {...(note ? { noteText: note } : {})}
              />
            ) : (
              <ChangeWords words={t(view.key)} {...(note ? { noteText: note } : {})} />
            )}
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
                // U38: this wrapper is the named image and hides the part, so it takes no focus.
                focusable={false}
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
