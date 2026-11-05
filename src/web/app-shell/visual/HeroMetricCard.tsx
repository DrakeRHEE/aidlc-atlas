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
// that are not data. Text is React text only (NFR2.3).
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import { useId } from 'react';
import { useT } from '../messages.ts';
import { Skeleton } from './Skeleton.tsx';
import { Sparkline } from './Sparkline.tsx';
import './visual-kit.css';

export type HeroMetricStatus = 'ready' | 'loading' | 'error' | 'no-cost';

export interface HeroMetricCardProps {
  /** e.g. "사람 차례". */
  readonly label: string;
  /** Display text of the number; null = '—'. */
  readonly value: string | null;
  readonly secondary: string;
  /** The one-line meaning under the card. */
  readonly meaning: string;
  /** 8 weeks, oldest first; null = no point that week. */
  readonly points: readonly (number | null)[];
  readonly currentWeekPartial?: boolean;
  readonly status?: HeroMetricStatus;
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

function Body(props: HeroMetricCardProps & { state: HeroMetricState }) {
  const t = useT();
  switch (props.state) {
    case 'loading':
      return <Skeleton shape="card" busyLabel={t('u10.visual.hero.loading')} />;
    case 'error':
      return <Box data-testid="hero-metric-error">{t('u10.visual.hero.error')}</Box>;
    case 'no-cost':
      return (
        <p className="atlas-hero__value" data-testid="hero-metric-value">
          <Box variant="span" fontSize="heading-l" fontWeight="bold">
            {t('u10.visual.hero.noCost')}
          </Box>{' '}
          <Box variant="span" color="text-body-secondary" fontSize="body-s">
            {props.secondary}
          </Box>
        </p>
      );
    default:
      return (
        <>
          <p className="atlas-hero__value" data-testid="hero-metric-value">
            <Box variant="span" fontSize="display-l" fontWeight="bold">
              <span className="atlas-number">{props.value ?? '—'}</span>
            </Box>{' '}
            <Box variant="span" color="text-body-secondary" fontSize="body-s">
              {props.secondary}
            </Box>
          </p>
          {props.state !== 'empty' && (
            <Sparkline
              points={props.points}
              currentWeekPartial={props.currentWeekPartial ?? true}
              label={props.label}
            />
          )}
        </>
      );
  }
}

export function HeroMetricCard(props: HeroMetricCardProps) {
  const labelId = useId();
  const state = heroMetricState(props);
  return (
    <section
      aria-labelledby={labelId}
      aria-busy={state === 'loading' ? true : undefined}
      data-testid="hero-metric-card"
      data-state={state}
    >
      <Container>
        <Box variant="awsui-key-label">
          <span id={labelId}>{props.label}</span>
        </Box>
        <Body {...props} state={state} />
        {state !== 'error' && state !== 'loading' && (
          <Box color="text-body-secondary" fontSize="body-s" data-testid="hero-metric-meaning">
            {props.meaning}
          </Box>
        )}
      </Container>
    </section>
  );
}
