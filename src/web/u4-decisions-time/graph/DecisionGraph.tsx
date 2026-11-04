// Participant graph S5-a (BR29, US2.12, US2.13, NFR7.9, NFR2.25): one SVG with the time axis,
// stage bands, a lane per person / unresolved / AI reviewer, solid work lines, dotted wait
// lines, letter points (shape + letter, never colour alone) and change-request links. Every
// point is a keyboard stop in time order (Tab; Enter or Space opens the detail; Esc closes it
// and returns focus to the point). [View as table] lists the same points (BR29.6). All record
// text is drawn as SVG <text> children - never as markup.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { TABLE_PAGE_SIZE, type DecisionEvent } from '../../../shared/contracts/index.ts';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { inSelection, useDetail } from '../detail-context.tsx';
import {
  decisionName,
  elapsedText,
  hoursText,
  localDateTime,
  paginationLabels,
  personWithBasis,
  stageText,
} from '../format.ts';
import { layoutGraph, LABEL_WIDTH, type Lane, type Point } from './layout.ts';
import { pointTimes } from './point-times.ts';

const WIDTH = 1000;
const GREY = '#7d8998';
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

const laneColor = (lane: Lane | undefined): string =>
  lane && lane.colorIndex !== null ? (PERSON_COLORS[lane.colorIndex] ?? GREY) : GREY;

function laneName(t: Translate, lane: Lane): string {
  if (lane.kind === 'others') return t('u4.graph.others', { count: lane.personKeys.length });
  if (lane.kind === 'unresolved') return t('u4.unresolved');
  if (lane.kind === 'agent') return t('u4.agent');
  return lane.sample ? personWithBasis(t, lane.sample) : lane.key;
}

function Shape({ point, color }: { point: Point; color: string }) {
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

function pointLetter(e: DecisionEvent): string {
  if (e.letter === 'D') return `D ${e.findingDispositions.length}`;
  return e.letter ?? '';
}

export function DecisionGraph() {
  const t = useT();
  const detail = useDetail();
  const [view, setView] = useState<'graph' | 'table'>('graph');
  const [expandOthers, setExpandOthers] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pointRefs = useRef(new Map<string, SVGGElement>());

  const filtered = useMemo(() => {
    if (!detail) return null;
    const { selection } = detail;
    return {
      events: detail.events.filter(
        (e) => e.letter !== null && inSelection(selection, e.stage, e.unit),
      ),
      segments: detail.segments.filter((s) => inSelection(selection, s.stage, s.unit)),
      runs: detail.runs.filter((r) => inSelection(selection, r.stage, r.unit)),
    };
  }, [detail]);
  const layout = useMemo(
    () =>
      detail && filtered
        ? layoutGraph({
            events: filtered.events,
            allEvents: detail.events,
            segments: filtered.segments,
            runs: filtered.runs,
            width: WIDTH,
            now: detail.now,
            expandOthers,
          })
        : null,
    [detail, filtered, expandOthers],
  );
  if (!detail || !layout || !filtered) return null;

  const close = () => {
    const id = openId;
    setOpenId(null);
    if (id) pointRefs.current.get(id)?.focus();
  };
  const onPointKey = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpenId(id);
    } else if (event.key === 'Escape') close();
  };
  const opened = openId ? layout.points.find((p) => p.event.eventId === openId) : undefined;
  const labelOf = (p: Point) => {
    const times = pointTimes(p.event, detail.segments);
    return t('u4.graph.pointLabel', {
      person: personWithBasis(t, p.event),
      // The visible letter starts the name (WCAG 2.5.3 label in name).
      decision: `${pointLetter(p.event)} ${decisionName(t, p.event)}`,
      stage: stageText(t, p.event.stage, p.event.unit),
      time: localDateTime(p.event.occurredAt),
      elapsed: elapsedText(t, times.workHours + times.waitHours, times.waitHours),
    });
  };

  const empty = layout.points.length === 0;
  const tableItems = layout.points.slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE);
  return (
    <div data-testid="u4-graph">
      <Container
        header={
          <Header
            variant="h2"
            description={t('u4.graph.description')}
            actions={
              <SegmentedControl
                label={t('u4.graph.viewLabel')}
                selectedId={view}
                onChange={({ detail: d }) => setView(d.selectedId === 'table' ? 'table' : 'graph')}
                options={[
                  { id: 'graph', text: t('u4.graph.view.graph') },
                  { id: 'table', text: t('u4.graph.view.table') },
                ]}
              />
            }
          >
            <span id="u4-graph-title">{t('u4.graph.title')}</span>
          </Header>
        }
      >
        {empty ? (
          <Box data-testid="u4-graph-empty">{t('u4.graph.empty')}</Box>
        ) : view === 'table' ? (
          <div data-testid="u4-graph-table">
            <Table
              variant="embedded"
              items={tableItems}
              trackBy={(p) => p.event.eventId}
              pagination={
                <Pagination
                  ariaLabels={paginationLabels(t)}
                  currentPageIndex={page}
                  pagesCount={Math.max(1, Math.ceil(layout.points.length / TABLE_PAGE_SIZE))}
                  onChange={({ detail: d }) => setPage(d.currentPageIndex)}
                />
              }
              columnDefinitions={[
                {
                  id: 'person',
                  header: t('u4.table.person'),
                  cell: (p) => personWithBasis(t, p.event),
                },
                {
                  id: 'stage',
                  header: t('u4.table.stage'),
                  cell: (p) => stageText(t, p.event.stage, p.event.unit),
                },
                {
                  id: 'decision',
                  header: t('u4.table.decision'),
                  cell: (p) => `${pointLetter(p.event)} ${decisionName(t, p.event)}`,
                },
                {
                  id: 'time',
                  header: t('u4.table.time'),
                  cell: (p) => localDateTime(p.event.occurredAt),
                },
                {
                  id: 'elapsed',
                  header: t('u4.table.elapsed'),
                  cell: (p) => {
                    const times = pointTimes(p.event, detail.segments);
                    return hoursText(t, times.workHours + times.waitHours);
                  },
                },
                {
                  id: 'wait',
                  header: t('u4.table.wait'),
                  cell: (p) => hoursText(t, pointTimes(p.event, detail.segments).waitHours),
                },
              ]}
            />
          </div>
        ) : (
          <SpaceBetween size="s">
            <svg
              role="group"
              aria-labelledby="u4-graph-title"
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              width="100%"
              data-testid="u4-graph-svg"
              style={{ color: 'inherit', fontFamily: 'inherit' }}
            >
              {layout.bands.map((b, i) => (
                <g key={`band-${i}`} aria-hidden="true">
                  <rect
                    x={b.x1}
                    y={4}
                    width={Math.max(1, b.x2 - b.x1)}
                    height={layout.height - 8}
                    fill="currentColor"
                    opacity={i % 2 === 0 ? 0.05 : 0.09}
                  />
                  <text x={b.x1 + 2} y={16} fontSize={10} fill="currentColor">
                    {stageText(t, b.stage, b.unit)}
                  </text>
                </g>
              ))}
              {layout.ticks.map((tick) => (
                <text
                  key={tick.iso}
                  x={tick.x}
                  y={34}
                  fontSize={10}
                  fill="currentColor"
                  textAnchor="middle"
                  aria-hidden="true"
                >
                  {localDateTime(tick.iso)}
                </text>
              ))}
              {layout.lanes.map((lane) => (
                <g key={lane.key} data-testid="u4-graph-lane" data-lane-kind={lane.kind}>
                  <line
                    x1={LABEL_WIDTH}
                    x2={layout.width}
                    y1={lane.y}
                    y2={lane.y}
                    stroke="currentColor"
                    opacity={0.15}
                  />
                  <text x={8} y={lane.y - 4} fontSize={12} fill="currentColor">
                    {laneName(t, lane)}
                  </text>
                  <text
                    x={8}
                    y={lane.y + 12}
                    fontSize={10}
                    fill="currentColor"
                    data-testid="u4-graph-lane-summary"
                  >
                    {lane.kind === 'ai' || lane.kind === 'agent'
                      ? ''
                      : elapsedText(t, lane.workHours + lane.waitHours, lane.waitHours)}
                  </text>
                </g>
              ))}
              {layout.segments.map((s, i) => (
                <line
                  key={`seg-${i}`}
                  data-testid={`u4-graph-segment-${s.type}`}
                  x1={s.x1}
                  x2={Math.max(s.x1 + 1, s.x2)}
                  y1={layout.lanes[s.lane]!.y}
                  y2={layout.lanes[s.lane]!.y}
                  stroke={laneColor(layout.lanes[s.lane])}
                  strokeWidth={4}
                  strokeDasharray={s.type === 'wait' ? '6 4' : undefined}
                  aria-hidden="true"
                />
              ))}
              {layout.links.map((link, i) => (
                <line
                  key={`link-${i}`}
                  data-testid="u4-graph-link"
                  x1={link.from.x}
                  y1={link.from.y}
                  x2={link.to.x}
                  y2={link.to.y}
                  stroke={GREY}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ))}
              {layout.points.map((p) => (
                <g
                  key={p.event.eventId}
                  role="button"
                  tabIndex={0}
                  aria-label={labelOf(p)}
                  aria-expanded={openId === p.event.eventId}
                  data-testid="u4-graph-point"
                  data-letter={p.event.letter ?? ''}
                  data-shape={p.shape}
                  ref={(el) => {
                    if (el) pointRefs.current.set(p.event.eventId, el);
                    else pointRefs.current.delete(p.event.eventId);
                  }}
                  onClick={() => setOpenId(p.event.eventId)}
                  onKeyDown={(e) => onPointKey(e, p.event.eventId)}
                  style={{ cursor: 'pointer' }}
                >
                  <Shape point={p} color={laneColor(layout.lanes[p.lane])} />
                  <text
                    x={p.x}
                    y={p.y + 3}
                    fontSize={p.event.letter === 'D' ? 7 : 9}
                    textAnchor="middle"
                    fill={p.event.subkind === 'autonomous' ? '#000716' : '#ffffff'}
                    aria-hidden="true"
                  >
                    {pointLetter(p.event)}
                  </text>
                </g>
              ))}
            </svg>
            <LaneActions
              lanes={layout.lanes}
              expanded={expandOthers}
              onToggle={() => setExpandOthers((v) => !v)}
            />
          </SpaceBetween>
        )}
      </Container>
      {opened && (
        <PointDetail
          point={opened}
          onClose={close}
          onOpenInFeed={() => {
            setOpenId(null);
            detail.openEvent(opened.event.eventId);
          }}
        />
      )}
    </div>
  );
}

function LaneActions(props: { lanes: readonly Lane[]; expanded: boolean; onToggle: () => void }) {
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

function PointDetail(props: { point: Point; onClose: () => void; onOpenInFeed: () => void }) {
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
            { label: t('u4.graph.detail.person'), value: personWithBasis(t, e) },
            { label: t('u4.graph.detail.stage'), value: stageText(t, e.stage, e.unit) },
            {
              label: t('u4.graph.detail.decision'),
              value: `${pointLetter(e)} ${decisionName(t, e)}`,
            },
            { label: t('u4.graph.detail.time'), value: localDateTime(e.occurredAt) },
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
