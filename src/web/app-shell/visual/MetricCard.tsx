// U14 C25 MetricCard (BR103.1, AC7.1.1; added to C25 by U14): the one shape of every number
// card - the label, the big number in tabular figures and a secondary line (its height kept
// when there is none). When the card is a link, the label text is the link. The callers keep
// their own container and their earlier test ids, which the `testids` put on the same parts
// (the root, the label link, the value and the value + secondary body). HeroMetricCard draws
// this frame and adds its sparkline and meaning below. Text is React text only (NFR2.3); the
// link's in-app navigation comes from the caller (VisualKit imports no router, BR83.2).
// U18 (BR118.1, C37): one optional `unit` prop drawn at 0.6 em beside the value, and the root
// wrapped in `.atlas-metric-box` - the CSS size container of the 28 -> 24 -> 20 px value steps
// (visual-kit.css; no measuring hook, no size observer, no resize listener - NFR1.183). The
// wrapper carries no test id: `testids.root` stays on the inner `.atlas-metric`, so every
// earlier selector keeps working.
// U25 (BR235.2, NFR3.252): one optional `valueAside` slot drawn inside the value Box right after
// the `.atlas-number` text, on the same line (no wrap, 6 px before it - visual-kit.css). The
// value Box's next sibling stays the secondary line, and without the slot the drawing is
// exactly as before.
// U38 (BR386.1; AC6.2.1, AC6.2.3; SG-17, SG-19): one optional `hero` flag for HeroMetricCard - the
// frame `.atlas-metric--hero` is a 136 px flex column (the same height in every state, the
// sparkline child pushed to the bottom), the label is the small bold line (12/16) and the
// secondary line is one line cut with an ellipsis. Without the flag every other number card is
// drawn exactly as before (min-height 96 px).
// U40 (BR402.6, NFR1.402; the intent detail's KPI row): two more optional props.
//   numberSize 'metric' - the frame `.atlas-metric--metric`: the small bold label line, the
//                         number at the metric step (24/30) alone in the value test id's span
//                         and the unit as its sibling at body size and normal weight
//   secondaryLines n    - the secondary place is exactly n small lines, with or without a
//                         text (cut with -webkit-line-clamp beyond them; the whole text stays
//                         in the DOM for screen readers), so every cell of a row has one height
// Without them the DOM is exactly as before, so no other screen changes.
// U43 (BR437.2, C61): one optional `labelAddon` drawn on the label line after the label, so the
// glossary button sits beside a name without joining it; without it the DOM is as before.
import Box from '@cloudscape-design/components/box';
import Link, { type LinkProps } from '@cloudscape-design/components/link';
import type { CSSProperties, ReactNode } from 'react';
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
  /** U18 (C37): unit text drawn at 0.6 em beside the value (text child only). */
  readonly unit?: string;
  /** U25 (BR235.2): content after the number on the same value line (e.g. a delta chip). */
  readonly valueAside?: ReactNode;
  /** The label becomes a link to this address. */
  readonly href?: string;
  /** In-app navigation of the label link (the caller's router). */
  readonly onFollow?: LinkProps['onFollow'];
  readonly testids?: MetricCardTestIds;
  /** Lines under the card body (notes, a sparkline). */
  readonly children?: ReactNode;
  /** U38 (BR386.1): the hero card frame - fixed 136 px, small bold label, one-line secondary. */
  readonly hero?: boolean;
  /** U40 (BR402.6): 'display' (default, every earlier card) or 'metric' (the KPI row). */
  readonly numberSize?: 'display' | 'metric';
  /** U40 (NFR1.402): the secondary place is exactly this many small lines, cut beyond them. */
  readonly secondaryLines?: number;
  /**
   * U43 (BR437.2, C61): drawn on the label line right after the label (and its link), outside
   * the label's own element - e.g. the GlossaryPopover button.
   */
  readonly labelAddon?: ReactNode;
}

/** U38: the label line - the hero's small bold line, else Cloudscape's key label. */
function Label({ small, children }: { small: boolean; children: ReactNode }) {
  return small ? (
    <Box variant="small" fontWeight="bold" color="text-label" display="block">
      {children}
    </Box>
  ) : (
    <Box variant="awsui-key-label">{children}</Box>
  );
}

const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && node !== '' && node !== false;

/** The number line: the display Box of before, or the U40 metric line. */
function ValueLine({ props, ids }: { props: MetricCardProps; ids: MetricCardTestIds }) {
  const unit = props.unit !== undefined && (
    <span className="atlas-metric__unit"> {props.unit}</span>
  );
  // U25's rule as before (review Minor 4): an empty text '' still draws the aside span.
  const hasAside =
    props.valueAside !== undefined && props.valueAside !== null && props.valueAside !== false;
  const aside = hasAside && (
    <span className="atlas-metric__aside" data-testid="metric-value-aside">
      {props.valueAside}
    </span>
  );
  if (props.numberSize === 'metric') {
    return (
      <div className="atlas-metric__value">
        <span className="atlas-number" data-testid={ids.value}>
          {props.value}
        </span>
        {unit}
        {aside}
      </div>
    );
  }
  return (
    <Box variant="awsui-value-large" data-testid={ids.value}>
      <span className="atlas-number">
        {props.value}
        {unit}
      </span>
      {aside}
    </Box>
  );
}

/** The secondary line: n fixed lines (U40), the hero's one line, or the line of before. */
function SecondaryLine({ props, ids }: { props: MetricCardProps; ids: MetricCardTestIds }) {
  const lines = props.secondaryLines;
  const shown = isShown(props.secondary);
  if (lines !== undefined) {
    const style = { '--atlas-metric-lines': lines } as CSSProperties;
    if (!shown) return <div className="atlas-metric__lines" style={style} aria-hidden="true" />;
    return (
      <Box variant="small" display="block" color="text-body-secondary" data-testid={ids.secondary}>
        <span className="atlas-metric__lines" style={style}>
          {props.secondary}
        </span>
      </Box>
    );
  }
  if (!shown) return <div className="atlas-metric__secondary" aria-hidden="true" />;
  return (
    <Box variant="small" display="block" color="text-body-secondary" data-testid={ids.secondary}>
      {props.hero === true ? (
        <span className="atlas-metric__one-line">{props.secondary}</span>
      ) : (
        props.secondary
      )}
    </Box>
  );
}

export function MetricCard(props: MetricCardProps) {
  const ids = props.testids ?? {};
  const hero = props.hero === true;
  const metric = props.numberSize === 'metric';
  const frame = hero ? ' atlas-metric--hero' : metric ? ' atlas-metric--metric' : '';
  return (
    <div className="atlas-metric-box">
      <div className={`atlas-metric${frame}`} data-testid={ids.root}>
        <Label small={hero || metric}>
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
          {props.labelAddon}
        </Label>
        <div data-testid={ids.body}>
          <ValueLine props={props} ids={ids} /> <SecondaryLine props={props} ids={ids} />
        </div>
        {props.children}
      </div>
    </div>
  );
}
