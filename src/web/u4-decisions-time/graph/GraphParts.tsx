// Parts of the participant graph (BR29, US2.12, US2.13), moved out of DecisionGraph.tsx by U11
// unchanged: the eight person colours, the point shapes (shape + letter, never colour alone),
// the 'others' / unresolved lane actions and the point detail dialog. All record text is a
// React text child or an SVG <text> child - never markup (NFR2.25).
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { DecisionEvent } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useDetail } from '../detail-context.tsx';
import { DecisionKind, DecisionPerson } from '../DecisionKind.tsx';
import { hoursText, localDateTime, stageText, visualLang } from '../format.ts';
import type { Lane, Point } from './layout.ts';
import { pointTimes } from './point-times.ts';

export const GREY = '#7d8998';
/** Eight person colours (BR29.4), readable with white letters in light and dark mode. */
export const PERSON_COLORS = [
  '#0972d3',
  '#c33d69',
  '#067e70',
  '#7d4ec2',
  '#b6510c',
  '#3759ce',
  '#962249',
  '#5c6a00',
];
const PEOPLE_PATH = '/people';

export const laneColor = (lane: Lane | undefined): string =>
  lane && lane.colorIndex !== null ? (PERSON_COLORS[lane.colorIndex] ?? GREY) : GREY;

export function pointLetter(e: DecisionEvent): string {
  if (e.letter === 'D') return `D ${e.findingDispositions.length}`;
  return e.letter ?? '';
}

export function Shape({ point, color }: { point: Point; color: string }) {
  const { x, y, shape } = point;
  const auto = point.event.subkind === 'autonomous';
  const fill = auto ? '#ffffff' : color;
  const stroke = auto ? GREY : '#ffffff';
  const common = { fill, stroke, strokeWidth: auto ? 2.5 : 1.5 };
  switch (shape) {
    case 'square':
      return <rect x={x - 8} y={y - 8} width={16} height={16} {...common} />;
    case 'small-circle':
      return <circle cx={x} cy={y} r={7} {...common} />;
    case 'diamond':
      return (
        <polygon
          points={`${x},${y - 10} ${x + 10},${y} ${x},${y + 10} ${x - 10},${y}`}
          {...common}
        />
      );
    case 'hexagon':
      return (
        <polygon
          points={`${x - 10},${y} ${x - 5},${y - 9} ${x + 5},${y - 9} ${x + 10},${y} ${x + 5},${y + 9} ${x - 5},${y + 9}`}
          {...common}
        />
      );
    default:
      return <circle cx={x} cy={y} r={10} {...common} />;
  }
}

export function LaneActions(props: {
  lanes: readonly Lane[];
  expanded: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const others = props.lanes.find((l) => l.kind === 'others');
  const unresolved = props.lanes.find((l) => l.kind === 'unresolved');
  const hiddenCount = others?.personKeys.length ?? 0;
  if (!others && !unresolved && !props.expanded) return null;
  return (
    <SpaceBetween direction="horizontal" size="m">
      {(others || props.expanded) && (
        <Button variant="inline-link" onClick={props.onToggle} data-testid="u4-graph-others-toggle">
          {props.expanded
            ? t('u4.graph.othersCollapse')
            : t('u4.graph.othersExpand', { count: hiddenCount })}
        </Button>
      )}
      {unresolved && (
        <Link
          href={PEOPLE_PATH}
          onFollow={followHandler(PEOPLE_PATH)}
          data-testid="u4-graph-unresolved-link"
        >
          {t('u4.unresolved')}: {t('u4.graph.unresolvedLink')}
        </Link>
      )}
    </SpaceBetween>
  );
}

export function PointDetail(props: {
  point: Point;
  onClose: () => void;
  onOpenInFeed: () => void;
}) {
  const t = useT();
  const detail = useDetail();
  const e = props.point.event;
  const times = pointTimes(e, detail?.segments ?? []);
  return (
    <div
      role="dialog"
      aria-label={t('u4.graph.detail.title')}
      data-testid="u4-graph-detail"
      onKeyDown={(event) => {
        if (event.key === 'Escape') props.onClose();
      }}
    >
      <Container
        header={
          <Header
            variant="h3"
            actions={
              <SpaceBetween direction="horizontal" size="xs">
                <Button onClick={props.onOpenInFeed} data-testid="u4-graph-open-in-feed">
                  {t('u4.graph.detail.openInFeed')}
                </Button>
                <Button
                  variant="icon"
                  iconName="close"
                  ariaLabel={t('u4.graph.detail.close')}
                  onClick={props.onClose}
                  data-testid="u4-graph-detail-close"
                />
              </SpaceBetween>
            }
          >
            {t('u4.graph.detail.title')}
          </Header>
        }
      >
        <KeyValuePairs
          columns={3}
          items={[
            // U14 (BR102.1, BR104.1): the avatar with the name, the kind badge with its name.
            { label: t('u4.graph.detail.person'), value: <DecisionPerson event={e} /> },
            { label: t('u4.graph.detail.stage'), value: stageText(t, e.stage, e.unit) },
            {
              label: t('u4.graph.detail.decision'),
              value: <DecisionKind event={e} />,
            },
            {
              label: t('u4.graph.detail.time'),
              value: localDateTime(e.occurredAt, visualLang(t)),
            },
            {
              label: t('u4.graph.detail.elapsed'),
              value: hoursText(t, times.workHours + times.waitHours),
            },
            { label: t('u4.graph.detail.wait'), value: hoursText(t, times.waitHours) },
          ]}
        />
      </Container>
    </div>
  );
}
