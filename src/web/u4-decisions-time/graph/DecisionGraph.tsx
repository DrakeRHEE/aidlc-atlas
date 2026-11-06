// Participant graph S5-a (BR29, US2.12, US2.13, NFR7.9, NFR2.25), widened by U11 (BR86, US4.1,
// US4.2): one SVG with the time axis, a lane per person / unresolved / AI reviewer, solid work
// lines, dotted wait lines, letter points (shape + letter, never colour alone) and
// change-request links - now over a visible time range. layoutFull runs once per answer set;
// each zoom or pan runs applyRange only (BR86.7). Close points form clusters with their count
// (BR86.1); stage boundaries are grey dotted lines with the stage name (BR86.3). The buttons
// (GraphToolbar), the shortcuts - + [ ] 0 and the minimap change the range (BR86.2); a cluster
// opens its span. The point area is one Tab stop (roving tabindex): ←→ the lane's marks, ↑↓
// the nearest mark of the next lane, Home/End the lane's ends, Enter/Space opens a point's
// detail or zooms into a cluster, Esc closes the detail back to its point. After a zoom in the
// focus goes to the "표시:" range text; the range is announced in a live region (BR86.5).
// ?focus=first-A opens the range of BR86.4 every time the tab is drawn. [View as table] lists
// every point of the visible range (BR86.6). All record text is drawn as text, never markup.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import LiveRegion from '@cloudscape-design/components/live-region';
import Pagination from '@cloudscape-design/components/pagination';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { TABLE_PAGE_SIZE } from '../../../shared/contracts/index.ts';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { formatDateTime } from '../../app-shell/visual/index.ts';
import { inSelection, useDetail } from '../detail-context.tsx';
import {
  browserTimeZone,
  decisionName,
  elapsedText,
  hoursText,
  localDateTime,
  paginationLabels,
  personWithBasis,
  stageText,
  visualLang,
} from '../format.ts';
import { GraphMinimap } from './GraphMinimap.tsx';
import { GREY, LaneActions, laneColor, PointDetail, pointLetter, Shape } from './GraphParts.tsx';
import { GraphToolbar } from './GraphToolbar.tsx';
import {
  applyRange,
  layoutFull,
  LABEL_WIDTH,
  type GraphLayout,
  type Lane,
  type Mark,
  type Point,
  type Range,
} from './layout.ts';
import { pointTimes } from './point-times.ts';
import {
  clusterRange,
  controlsOf,
  firstAFocus,
  fit,
  isWhole,
  pan,
  zoomIn,
  zoomOut,
} from './viewport.ts';

export { PERSON_COLORS } from './GraphParts.tsx';

const WIDTH = 1000;
/** Average width of one character of the 12-unit boundary names, in drawing units. */
const BOUNDARY_CHAR = 6.6;

function laneName(t: Translate, lane: Lane): string {
  if (lane.kind === 'others') return t('u4.graph.others', { count: lane.personKeys.length });
  if (lane.kind === 'unresolved') return t('u4.unresolved');
  if (lane.kind === 'agent') return t('u4.agent');
  return lane.sample ? personWithBasis(t, lane.sample) : lane.key;
}

/** BR86.3: a boundary name cut with '…' to the room before the next boundary. */
export function boundaryText(name: string, room: number): string {
  const fits = Math.max(1, Math.floor((room - 6) / BOUNDARY_CHAR));
  return name.length <= fits ? name : `${name.slice(0, Math.max(1, fits - 1))}…`;
}

/** The mark that holds the roving tab stop: the focused event's mark, else the nearest. */
function rovingMark(
  layout: GraphLayout,
  eventId: string | null,
  where: ReadonlyMap<string, { lane: number; t: number }>,
): Mark | null {
  if (layout.marks.length === 0) return null;
  const own = eventId === null ? undefined : layout.markOf.get(eventId);
  if (own) return own;
  const at = eventId === null ? undefined : where.get(eventId);
  if (!at) return layout.marks[0]!;
  const sameLane = layout.marks.filter((m) => m.lane === at.lane);
  const pool = sameLane.length > 0 ? sameLane : layout.marks;
  const distance = (m: Mark) => Math.abs((m.start + m.end) / 2 - at.t);
  return pool.reduce((best, m) => (distance(m) < distance(best) ? m : best));
}

/** The mark an arrow, Home or End key moves to (null: not a moving key). */
function nextMark(marks: readonly Mark[], current: Mark, key: string): Mark | null {
  const lane = marks.filter((m) => m.lane === current.lane);
  const i = lane.indexOf(current);
  if (key === 'ArrowRight') return lane[i + 1] ?? current;
  if (key === 'ArrowLeft') return lane[i - 1] ?? current;
  if (key === 'Home') return lane[0] ?? current;
  if (key === 'End') return lane[lane.length - 1] ?? current;
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return null;
  const lanes = [...new Set(marks.map((m) => m.lane))];
  const target = lanes[lanes.indexOf(current.lane) + (key === 'ArrowDown' ? 1 : -1)];
  if (target === undefined) return current;
  return marks
    .filter((m) => m.lane === target)
    .reduce((best, m) => (Math.abs(m.x - current.x) < Math.abs(best.x - current.x) ? m : best));
}

type PendingFocus = 'head' | 'mark' | null;

export function DecisionGraph() {
  const t = useT();
  const detail = useDetail();
  const [view, setView] = useState<'graph' | 'table'>('graph');
  const [expandOthers, setExpandOthers] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState<Range | null>(null);
  const [focusEventId, setFocusEventId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const markRefs = useRef(new Map<string, SVGGElement>());
  const headRef = useRef<HTMLSpanElement>(null);
  const pending = useRef<PendingFocus>(null);
  const shownRange = useRef<Range | null>(null);
  const focus = detail?.focus ?? null;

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
  const full = useMemo(
    () =>
      detail && filtered
        ? layoutFull({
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
  // BR86.4: the first-A range is worked out again whenever the graph is drawn anew.
  const initial = useMemo(
    () => (full ? (focus === 'first-A' ? firstAFocus(full) : full.range) : null),
    [full, focus],
  );
  const range = full && initial ? (chosen ? fit(chosen, full.range) : initial) : null;
  const layout = useMemo(() => (full && range ? applyRange(full, range) : null), [full, range]);
  const where = useMemo(
    () => new Map(full?.points.map((p) => [p.event.eventId, { lane: p.lane, t: p.t }]) ?? []),
    [full],
  );
  const lang = visualLang(t);
  const zone = browserTimeZone();
  const rangeText = (r: Range) => ({
    from: formatDateTime(r[0], lang, zone),
    to: formatDateTime(r[1], lang, zone),
  });

  useEffect(() => {
    if (!layout) return;
    const before = shownRange.current;
    shownRange.current = layout.range;
    if (before && (before[0] !== layout.range[0] || before[1] !== layout.range[1])) {
      setAnnounce(t('u4.graph.live', { ...rangeText(layout.range), count: layout.marks.length }));
    }
    const target = pending.current;
    pending.current = null;
    if (target === 'head') headRef.current?.focus();
    if (target === 'mark') {
      const mark = rovingMark(layout, focusEventId, where);
      if (mark) markRefs.current.get(mark.id)?.focus();
    }
    // rangeText and t change with the language only; the announcement follows the range.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  if (!detail || !full || !layout || !range) return null;

  const whole = full.range;
  const controls = controlsOf(range, whole, full.points.length);
  const roving = rovingMark(layout, focusEventId, where);
  const go = (next: Range, then: PendingFocus) => {
    pending.current = then;
    setChosen(next);
    setPage(1);
  };
  const actions = {
    zoomOut: (then: PendingFocus = null) => go(zoomOut(range, whole), then),
    zoomIn: (then: PendingFocus = 'head') => go(zoomIn(range, whole), then),
    left: (then: PendingFocus = null) => go(pan(range, whole, -1), then),
    right: (then: PendingFocus = null) => go(pan(range, whole, 1), then),
    reset: (then: PendingFocus = null) => go(whole, then),
  };
  const close = () => {
    const id = openId;
    setOpenId(null);
    const mark = id ? layout.markOf.get(id) : undefined;
    if (mark) markRefs.current.get(mark.id)?.focus();
  };
  const onMarkKey = (event: KeyboardEvent<SVGGElement>, mark: Mark) => {
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (mark.kind === 'cluster') go(clusterRange(mark.start, mark.end, whole), 'head');
      else setOpenId(mark.members[0]!.event.eventId);
      return;
    }
    if (key === 'Escape') {
      close();
      return;
    }
    const shortcut: Readonly<Record<string, () => void>> = {
      '-': () => controls.canZoomOut && actions.zoomOut('mark'),
      '+': () => controls.canZoomIn && actions.zoomIn('head'),
      '=': () => controls.canZoomIn && actions.zoomIn('head'),
      '[': () => controls.canLeft && actions.left('mark'),
      ']': () => controls.canRight && actions.right('mark'),
      '0': () => controls.canReset && actions.reset('mark'),
    };
    if (shortcut[key]) {
      event.preventDefault();
      shortcut[key]();
      return;
    }
    const next = nextMark(layout.marks, mark, key);
    if (!next) return;
    event.preventDefault();
    setFocusEventId(next.members[0]!.event.eventId);
    markRefs.current.get(next.id)?.focus();
  };
  const opened = openId ? layout.points.find((p) => p.event.eventId === openId) : undefined;
  const labelOf = (p: Point) => {
    const times = pointTimes(p.event, detail.segments);
    return t('u4.graph.pointLabel', {
      person: personWithBasis(t, p.event),
      // The visible letter starts the name (WCAG 2.5.3 label in name).
      decision: `${pointLetter(p.event)} ${decisionName(t, p.event)}`,
      stage: stageText(t, p.event.stage, p.event.unit),
      time: localDateTime(p.event.occurredAt, lang),
      elapsed: elapsedText(t, times.workHours + times.waitHours, times.waitHours),
    });
  };
  const markRef = (id: string) => (el: SVGGElement | null) => {
    if (el) markRefs.current.set(id, el);
    else markRefs.current.delete(id);
  };
  const markProps = (m: Mark) => ({
    tabIndex: roving?.id === m.id ? 0 : -1,
    ref: markRef(m.id),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => onMarkKey(e, m),
    onFocus: () => setFocusEventId(m.members[0]!.event.eventId),
    style: { cursor: 'pointer' },
  });

  const empty = full.points.length === 0;
  const tableItems = layout.points.slice((page - 1) * TABLE_PAGE_SIZE, page * TABLE_PAGE_SIZE);
  const shown = rangeText(range);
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
        ) : (
          <SpaceBetween size="s">
            <div className="u4-graph-bar">
              <GraphToolbar
                controls={controls}
                onZoomOut={() => actions.zoomOut()}
                onZoomIn={() => actions.zoomIn()}
                onLeft={() => actions.left()}
                onRight={() => actions.right()}
                onReset={() => actions.reset()}
              />
              <span
                ref={headRef}
                tabIndex={-1}
                className="u4-graph-range"
                data-testid="u4-graph-range"
              >
                {t(isWhole(range, whole) ? 'u4.graph.rangeWhole' : 'u4.graph.range', shown)}
              </span>
            </div>
            {view === 'table' ? (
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
                      cell: (p) => localDateTime(p.event.occurredAt, lang),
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
              <svg
                role="group"
                aria-label={t('u4.graph.areaLabel')}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                width="100%"
                data-testid="u4-graph-svg"
                style={{ color: 'inherit', fontFamily: 'inherit' }}
              >
                {layout.boundaries.map((b) => {
                  const name = stageText(t, b.stage, b.unit);
                  return (
                    <g
                      key={`b-${b.t}`}
                      role="img"
                      aria-label={t('u4.graph.boundary', { stage: name })}
                      data-testid="u4-graph-boundary"
                    >
                      <title>{name}</title>
                      <line
                        x1={b.x}
                        x2={b.x}
                        y1={20}
                        y2={layout.height - 4}
                        stroke="var(--atlas-g-neutral)"
                        strokeDasharray="3 3"
                      />
                      <text x={b.x + 3} y={16} fontSize={12} fill="currentColor">
                        {boundaryText(name, b.room)}
                      </text>
                    </g>
                  );
                })}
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
                    {localDateTime(tick.iso, lang)}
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
                    x1={link.x1}
                    y1={link.y1}
                    x2={link.x2}
                    y2={link.y2}
                    stroke={GREY}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                ))}
                {layout.marks.map((m) => {
                  const color = laneColor(layout.lanes[m.lane]);
                  if (m.kind === 'cluster') {
                    const span = rangeText([m.start, m.end]);
                    return (
                      <g
                        key={m.id}
                        role="button"
                        aria-label={t('u4.graph.clusterLabel', {
                          count: m.members.length,
                          ...span,
                        })}
                        data-testid="u4-graph-cluster"
                        data-count={m.members.length}
                        onClick={() => go(clusterRange(m.start, m.end, whole), 'head')}
                        {...markProps(m)}
                      >
                        <circle
                          cx={m.x}
                          cy={m.y}
                          r={13}
                          fill={color}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                        <text
                          x={m.x}
                          y={m.y + 4}
                          fontSize={m.members.length > 99 ? 9 : 11}
                          textAnchor="middle"
                          fill="#ffffff"
                          aria-hidden="true"
                        >
                          {m.members.length}
                        </text>
                      </g>
                    );
                  }
                  const p = m.members[0]!;
                  return (
                    <g
                      key={m.id}
                      role="button"
                      aria-label={labelOf(p)}
                      aria-expanded={openId === p.event.eventId}
                      data-testid="u4-graph-point"
                      data-letter={p.event.letter ?? ''}
                      data-shape={p.shape}
                      onClick={() => setOpenId(p.event.eventId)}
                      {...markProps(m)}
                    >
                      <Shape point={p} color={color} />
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
                  );
                })}
              </svg>
            )}
            <GraphMinimap
              whole={whole}
              range={range}
              times={full.points.map((p) => p.t)}
              onChange={(next) => go(next, null)}
            />
            <LaneActions
              lanes={layout.lanes}
              expanded={expandOthers}
              onToggle={() => setExpandOthers((v) => !v)}
            />
            <div data-testid="u4-graph-live">
              <LiveRegion hidden>{announce}</LiveRegion>
            </div>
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
