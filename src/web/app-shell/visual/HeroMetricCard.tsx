// U10 C25 HeroMetricCard (interaction-spec.md HeroMetricCard): label, big number, secondary
// text, sparkline and a one-line meaning, in a region named by the label. States:
//   default      the value and the 8 weekly points
//   partial-gap  null points are not drawn and break the line (Sparkline, BR82.2)
//   loading      status 'loading': the default Skeleton in place of the number
//   empty        value null and every point null: '—', the secondary text (the metric's
//                reason) and no sparkline
//   no-cost      status 'no-cost': "비용 정보 없음" + the secondary text, no sparkline
//   zero-cost    value "$0.00" with all points 0: the default drawing gives a flat line
//   error        status 'error': only this card says "불러오지 못함"
// The props are the interaction-spec ones plus `status` (default 'ready') for the three states
// that are not data. Text is React text only (NFR2.3). U14 (BR103.1): drawn on the shared
// MetricCard frame (label / number / secondary) with the sparkline and meaning below.
// U18 (BR118.2): that frame is the one card spec - label, value and secondary render through
// MetricCard (no own value drawing; the dead .atlas-hero__value CSS is removed), so the hero
// cards take the same sizes and the same 28 -> 24 -> 20 px value steps. The seven states and
// the earlier test ids are unchanged.
// U25 (BR234.1, BR235.2; security-design.md section 2): `valueAside` is passed to MetricCard's
// value line (the hero delta chip) in the states that show a value - default, partial-gap and
// zero-cost - and `secondary` widens from a string to a ReactNode (a string is still taken as
// before) so the human-share line can carry a visible short form and its screen-reader sentence.
// U38 (BR386.1, BR386.2; AC6.2.1-AC6.2.3; SG-17-SG-19): the order is label -> number + chip ->
// one secondary line -> sparkline, in a fixed 136 px frame (MetricCard `hero`) in EVERY state,
// so a row of cards is one height with or without a sparkline. The meaning line leaves the card
// face: it stays as screen-reader text (testid hero-metric-meaning kept) that the region names
// through aria-describedby. The props and the seven states are unchanged (C61).
// U43 (BR437.2, C61): an optional `labelAddon` (the glossary button) after the label span, in the
// states with a MetricCard face only.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import { useId, type ReactNode } from 'react';
import { useT } from '../messages.ts';
import { MetricCard } from './MetricCard.tsx';
import { Skeleton } from './Skeleton.tsx';
import { Sparkline } from './Sparkline.tsx';
import './visual-kit.css';

export type HeroMetricStatus = 'ready' | 'loading' | 'error' | 'no-cost';

export interface HeroMetricCardProps {
  /** e.g. "사람 차례". */
  readonly label: string;
  /** Display text of the number; null = '—'. */
  readonly value: string | null;
  readonly secondary: ReactNode;
  /** U25: drawn after the number on the value line when the card shows a value. */
  readonly valueAside?: ReactNode;
  /** The one-line meaning under the card. */
  readonly meaning: string;
  /** 8 weeks, oldest first; null = no point that week. */
  readonly points: readonly (number | null)[];
  readonly currentWeekPartial?: boolean;
  readonly status?: HeroMetricStatus;
  /**
   * U43 (BR437.2): drawn right after the label, outside the span the region is named by (so its
   * button text never joins the card's name); only in the states that show data.
   */
  readonly labelAddon?: ReactNode;
}

export type HeroMetricState =
  'default' | 'partial-gap' | 'loading' | 'empty' | 'no-cost' | 'zero-cost' | 'error';

/** Which of the seven interaction-spec states the props give. */
export function heroMetricState(props: HeroMetricCardProps): HeroMetricState {
  const status = props.status ?? 'ready';
  if (status !== 'ready') return status;
  if (props.value === null && props.points.every((p) => p === null)) return 'empty';
  if (props.points.length > 0 && props.points.every((p) => p === 0)) return 'zero-cost';
  if (props.points.some((p) => p === null)) return 'partial-gap';
  return 'default';
}

const HERO_IDS = { body: 'hero-metric-value' } as const;

/** The states whose card face is drawn without the MetricCard body (no number, no meaning). */
const FRAME_ONLY: ReadonlySet<HeroMetricState> = new Set(['loading', 'error']);

/** U38: the loading / error face inside the same fixed hero frame as the other states. */
function Frame({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="atlas-metric-box">
      <div className="atlas-metric atlas-metric--hero">
        <Box variant="small" fontWeight="bold" color="text-label" display="block">
          {label}
        </Box>
        {children}
      </div>
    </div>
  );
}

/** U14 (BR103.1): the hero card is the shared MetricCard frame plus its sparkline and meaning. */
function Body(
  props: HeroMetricCardProps & { state: HeroMetricState; labelId: string; meaningId: string },
) {
  const t = useT();
  const label = <span id={props.labelId}>{props.label}</span>;
  // U43: the label addon in the MetricCard states only (never in the loading / error frame).
  const addon = props.labelAddon === undefined ? {} : { labelAddon: props.labelAddon };
  switch (props.state) {
    case 'loading':
      return (
        <Frame label={label}>
          <Skeleton shape="card" busyLabel={t('u10.visual.hero.loading')} />
        </Frame>
      );
    case 'error':
      return (
        <Frame label={label}>
          <Box data-testid="hero-metric-error">{t('u10.visual.hero.error')}</Box>
        </Frame>
      );
    case 'no-cost':
      return (
        <MetricCard
          hero
          label={label}
          {...addon}
          value={t('u10.visual.hero.noCost')}
          secondary={props.secondary}
          testids={HERO_IDS}
        >
          <Meaning id={props.meaningId} text={props.meaning} />
        </MetricCard>
      );
    default:
      return (
        <MetricCard
          hero
          label={label}
          {...addon}
          value={props.value ?? '—'}
          secondary={props.secondary}
          {...(props.state !== 'empty' && props.valueAside !== undefined
            ? { valueAside: props.valueAside }
            : {})}
          testids={HERO_IDS}
        >
          {props.state !== 'empty' && (
            <Sparkline
              points={props.points}
              currentWeekPartial={props.currentWeekPartial ?? true}
              label={props.label}
            />
          )}
          <Meaning id={props.meaningId} text={props.meaning} />
        </MetricCard>
      );
  }
}

/** U38 (BR386.1): the meaning, read through the region's aria-describedby, not drawn. */
function Meaning({ id, text }: { id: string; text: string }) {
  return (
    <span id={id} className="atlas-visually-hidden" data-testid="hero-metric-meaning">
      {text}
    </span>
  );
}

export function HeroMetricCard(props: HeroMetricCardProps) {
  const labelId = useId();
  const meaningId = useId();
  const state = heroMetricState(props);
  return (
    <section
      aria-labelledby={labelId}
      aria-describedby={FRAME_ONLY.has(state) ? undefined : meaningId}
      aria-busy={state === 'loading' ? true : undefined}
      data-testid="hero-metric-card"
      data-state={state}
    >
      <Container>
        <Body {...props} state={state} labelId={labelId} meaningId={meaningId} />
      </Container>
    </section>
  );
}
