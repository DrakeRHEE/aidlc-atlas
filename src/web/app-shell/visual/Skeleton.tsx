// U10 C25 Skeleton (BR82.4): U10 declared the props; U14 (BR103.2, NFR1.54) draws the real
// place shapes with the same props - card: the label, number and secondary bars of a number
// card; row: one table row bar; chart: a box of the chart's height. Each shape has a fixed
// height, so the content that replaces it takes the same place. A status region marked busy,
// with busyLabel as screen reader text only; the bars are decoration (aria-hidden). The soft
// brightness change is CSS only and stops with prefers-reduced-motion; the bar colour is the
// neutral semantic colour (light and dark).
import './visual-kit.css';

export type SkeletonShape = 'card' | 'row' | 'chart';

export interface SkeletonProps {
  readonly shape: SkeletonShape;
  readonly busyLabel: string;
}

const BARS: Readonly<Record<SkeletonShape, readonly string[]>> = {
  card: ['label', 'value', 'secondary'],
  row: ['row'],
  chart: ['chart'],
};

/**
 * U40 (BR402.7, NFR1.402): the loading look of a KPI cell's number place - one still grey bar
 * of the metric number's size, inside the cell (its label stays visible), with the busy text
 * for screen readers. Inline, so the cell keeps its own height.
 */
export function ValueSkeleton({ busyLabel }: { busyLabel: string }) {
  return (
    <span role="status" aria-busy="true" data-testid="skeleton" data-shape="metric">
      <span
        className="atlas-skeleton__bar atlas-skeleton__bar--metric"
        aria-hidden="true"
        data-testid="skeleton-bar"
      />
      <span className="atlas-visually-hidden">{busyLabel}</span>
    </span>
  );
}

export function Skeleton(props: SkeletonProps) {
  return (
    <div
      className={`atlas-skeleton atlas-skeleton--${props.shape}`}
      role="status"
      aria-busy="true"
      data-testid="skeleton"
      data-shape={props.shape}
    >
      {BARS[props.shape].map((bar) => (
        <span
          key={bar}
          className={`atlas-skeleton__bar atlas-skeleton__bar--${bar}`}
          aria-hidden="true"
          data-testid="skeleton-bar"
        />
      ))}
      <span className="atlas-visually-hidden">{props.busyLabel}</span>
    </div>
  );
}
