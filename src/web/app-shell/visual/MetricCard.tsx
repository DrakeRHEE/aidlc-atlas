// U14 C25 MetricCard (BR103.1, AC7.1.1; added to C25 by U14): the one shape of every number
// card - the label, the big number in tabular figures and a secondary line (its height kept
// when there is none). When the card is a link, the label text is the link. The callers keep
// their own container and their earlier test ids, which the `testids` put on the same parts
// (the root, the label link, the value and the value + secondary body). HeroMetricCard draws
// this frame and adds its sparkline and meaning below. Text is React text only (NFR2.3); the
// link's in-app navigation comes from the caller (VisualKit imports no router, BR83.2).
import Box from '@cloudscape-design/components/box';
import Link, { type LinkProps } from '@cloudscape-design/components/link';
import type { ReactNode } from 'react';
import './visual-kit.css';

export interface MetricCardTestIds {
  readonly root?: string;
  readonly link?: string;
  readonly value?: string;
  /** The value and secondary lines together (e.g. hero-metric-value). */
  readonly body?: string;
  readonly secondary?: string;
}

export interface MetricCardProps {
  readonly label: ReactNode;
  readonly value: ReactNode;
  readonly secondary?: ReactNode;
  /** The label becomes a link to this address. */
  readonly href?: string;
  /** In-app navigation of the label link (the caller's router). */
  readonly onFollow?: LinkProps['onFollow'];
  readonly testids?: MetricCardTestIds;
  /** Lines under the card body (notes, a sparkline). */
  readonly children?: ReactNode;
}

export function MetricCard(props: MetricCardProps) {
  const ids = props.testids ?? {};
  const hasSecondary =
    props.secondary !== undefined && props.secondary !== null && props.secondary !== '';
  return (
    <div className="atlas-metric" data-testid={ids.root}>
      <Box variant="awsui-key-label">
        {props.href !== undefined ? (
          <Link
            href={props.href}
            {...(props.onFollow ? { onFollow: props.onFollow } : {})}
            {...(ids.link ? { 'data-testid': ids.link } : {})}
          >
            {props.label}
          </Link>
        ) : (
          props.label
        )}
      </Box>
      <div data-testid={ids.body}>
        <Box variant="awsui-value-large" data-testid={ids.value}>
          <span className="atlas-number">{props.value}</span>
        </Box>{' '}
        {hasSecondary ? (
          <Box
            variant="small"
            display="block"
            color="text-body-secondary"
            data-testid={ids.secondary}
          >
            {props.secondary}
          </Box>
        ) : (
          <div className="atlas-metric__secondary" aria-hidden="true" />
        )}
      </div>
      {props.children}
    </div>
  );
}
