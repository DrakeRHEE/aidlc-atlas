// U10 C25 Sparkline (BR82.2, NFR3.3; interaction-spec.md HeroMetricCard): one line over the
// weekly points (8 for the hero). A null point is not drawn and the line does not join over it;
// the last point is a hollow dot while the current week is still running. The SVG is an img
// whose name reads every value, a null as "기록 없음" / "no record". Colours are var()
// references only (security-design.md 1); text is React text only (NFR2.3).
import { useT, type Translate } from '../messages.ts';
import { semanticColor } from './colors.ts';
import './visual-kit.css';

export interface SparklineProps {
  readonly points: readonly (number | null)[];
  readonly currentWeekPartial: boolean;
  /** Name of the series, e.g. "사람 차례, 최근 8주". */
  readonly label: string;
  /**
   * U38 (BR386.2): the frame takes keyboard focus (to show every dot) unless false - a caller that
   * draws the sparkline inside its own named, aria-hidden wrapper passes false (axe
   * aria-hidden-focus).
   */
  readonly focusable?: boolean;
}

const WIDTH = 100;
const HEIGHT = 32;
const PAD = 4;

const VALUE_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** "3주 전" ... "이번 주 진행 중" for point i of n. */
function weekName(t: Translate, i: number, n: number, partial: boolean): string {
  const ago = n - 1 - i;
  if (ago === 0)
    return t(partial ? 'u10.visual.sparkline.thisWeekPartial' : 'u10.visual.sparkline.latestWeek');
  if (ago === 1) return t('u10.visual.sparkline.weekAgo');
  return t('u10.visual.sparkline.weeksAgo', { n: ago });
}

/** The accessible name: the series label and every week's value in order. */
export function sparklineLabel(t: Translate, props: SparklineProps): string {
  const { points, currentWeekPartial } = props;
  const values = points
    .map((p, i) => {
      const value = p === null ? t('u10.visual.sparkline.noRecord') : VALUE_FORMAT.format(p);
      return `${weekName(t, i, points.length, currentWeekPartial)} ${value}`;
    })
    .join(', ');
  return t('u10.visual.sparkline.label', { label: props.label, values });
}

interface Dot {
  readonly x: number;
  readonly y: number;
  readonly index: number;
}

/** Positions of the non-null points and the runs of neighbours joined by a line. */
export function sparklineGeometry(points: readonly (number | null)[]): {
  dots: Dot[];
  runs: Dot[][];
} {
  const values = points.filter((p): p is number => p !== null && Number.isFinite(p));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = points.length > 1 ? (WIDTH - 2 * PAD) / (points.length - 1) : 0;
  const y = (v: number) =>
    max === min ? HEIGHT / 2 : HEIGHT - PAD - ((v - min) / (max - min)) * (HEIGHT - 2 * PAD);
  const dots: Dot[] = [];
  const runs: Dot[][] = [];
  let current: Dot[] = [];
  points.forEach((p, index) => {
    if (p === null || !Number.isFinite(p)) {
      if (current.length > 1) runs.push(current);
      current = [];
      return;
    }
    const dot = { x: PAD + index * step, y: y(p), index };
    dots.push(dot);
    current.push(dot);
  });
  if (current.length > 1) runs.push(current);
  return { dots, runs };
}

/**
 * U38 (BR386.2, SG-18): the sparkline fills its card's width (100%) at 32 px, in two layers. The
 * line layer is the earlier SVG (viewBox 0 0 100 32, preserveAspectRatio none, 2 px
 * non-scaling stroke), stretched to the width. The dot layer is a second SVG of the same size
 * WITHOUT a viewBox, so its user unit is the pixel: each dot is circle cx="<x>%" cy="<y>px", and
 * a stretched card still draws round (and hollow) dots. Only the last point that has a value
 * shows (data-last="true"); the others are drawn but hidden by CSS until the sparkline is hovered
 * or keyboard-focused, which is why its frame takes focus (tabIndex 0, 2 px focus ring). The
 * frame keeps the img role and the name with every week's value.
 */
export function Sparkline(props: SparklineProps) {
  const t = useT();
  const color = semanticColor('series.value').graphic;
  const { dots, runs } = sparklineGeometry(props.points);
  const last = props.points.length - 1;
  const lastShown = dots.at(-1)?.index ?? -1;
  return (
    <div
      className="atlas-sparkline"
      role="img"
      aria-label={sparklineLabel(t, props)}
      tabIndex={props.focusable === false ? undefined : 0}
      data-testid="sparkline"
    >
      <svg
        className="atlas-sparkline__layer"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        data-testid="sparkline-lines"
      >
        {runs.map((run) => (
          <polyline
            key={run[0]!.index}
            points={run.map((d) => `${d.x},${d.y}`).join(' ')}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            style={{ stroke: color }}
            data-testid="sparkline-line"
          />
        ))}
      </svg>
      <svg
        className="atlas-sparkline__layer"
        aria-hidden="true"
        focusable="false"
        data-testid="sparkline-dots"
      >
        {dots.map((d) => {
          const hollow = d.index === last && props.currentWeekPartial;
          return (
            <circle
              key={d.index}
              className="atlas-sparkline__dot"
              cx={`${(d.x / WIDTH) * 100}%`}
              cy={`${d.y}px`}
              r={2.5}
              strokeWidth={1.5}
              style={hollow ? { stroke: color } : { fill: color, stroke: color }}
              fill={hollow ? 'none' : undefined}
              data-testid="sparkline-dot"
              data-hollow={hollow ? 'true' : 'false'}
              data-last={d.index === lastShown ? 'true' : 'false'}
            />
          );
        })}
      </svg>
    </div>
  );
}
