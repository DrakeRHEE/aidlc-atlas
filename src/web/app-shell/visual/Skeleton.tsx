// U10 C25 Skeleton (BR82.4): U10 declares the props and this default part - Cloudscape's
// spinner with the busy text, in a box of the shape's height. U14 replaces the drawing with the
// same props.
import Spinner from '@cloudscape-design/components/spinner';
import './visual-kit.css';

export type SkeletonShape = 'card' | 'row' | 'chart';

export interface SkeletonProps {
  readonly shape: SkeletonShape;
  readonly busyLabel: string;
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
      <Spinner />
      <span>{props.busyLabel}</span>
    </div>
  );
}
