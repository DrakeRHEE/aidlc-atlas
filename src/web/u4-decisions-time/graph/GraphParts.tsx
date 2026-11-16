// Parts of the participant graph (BR29, US2.12, US2.13), moved out of DecisionGraph.tsx by U11
// unchanged: the eight person colours, the point shapes (shape + letter, never colour alone),
// the 'others' / unresolved lane actions and the point detail dialog. All record text is a
// React text child or an SVG <text> child - never markup (NFR2.25).
// U37: colours are var() references only - the person lane colours are for the decision tab
// only (requester NFR requirements Q1 A).
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { DecisionEvent } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { GRAPH_AUTO, PERSON_COLOR_COUNT, personColor } from '../../app-shell/visual/index.ts';
import { useDetail } from '../detail-context.tsx';
import { DecisionKind, DecisionPerson } from '../DecisionKind.tsx';
import { hoursText, localDateTime, stageText, visualLang } from '../format.ts';
import type { Lane, Point } from './layout.ts';
import { pointTimes } from './point-times.ts';

/** U37 (BR374.1): the drawing-neutral grey of automatic marks, links and uncoloured lanes. */
export const GREY = GRAPH_AUTO;
/** U37 (BR374.1): the white outline of a mark (also an automatic mark's fill) and the letter on
 * an automatic mark. U41 (BR417.1): the letter on a coloured mark is one of the two, picked per
 * lane colour and theme in mark-text.ts. */
export const MARK_OUTLINE = 'var(--atlas-g-mark-outline)';
export const MARK_TEXT_ON_AUTO = 'var(--atlas-g-mark-text-on-auto)';
/**
 * Eight person colours (BR29.4). U37 (BR374.2, NFR3.371): the --atlas-g-person-1..8 variables
 * (light and dark), re-picked under the U28 conditions. For the decision tab only (requester
 * NFR requirements Q1 A): they are held apart from the plugin colour and every meaning colour,
 * not from the model and agent colours, so a screen showing them together re-picks.
 */
export const PERSON_COLORS: readonly string[] = Array.from({ length: PERSON_COLOR_COUNT }, (_, i) =>
  personColor(i),
);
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
  // U37 (functional-spec.md section 4): SVG presentation attributes do not read var(), so the
  // paint goes through the style prop (the visual-kit Sparkline way).
  const fill = auto ? MARK_OUTLINE : color;
  const stroke = auto ? GREY : MARK_OUTLINE;
  const common = { style: { fill, stroke }, strokeWidth: auto ? 2.5 : 1.5 };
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
