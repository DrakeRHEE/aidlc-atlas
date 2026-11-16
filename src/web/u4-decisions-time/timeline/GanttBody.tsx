// U40 gantt body (performance-design.md section 1; NFR8.402, NFR8.406): everything of the
// intent detail's horizontal Gantt below its header, loaded into the lazy `gantt` chunk through
// GanttTimeline's one fixed import(). The header (h2, selection note, [clear], view toggle)
// stays in the entry, so the title and the toggle are there while this chunk loads or fails.
// The body builds the model (buildGanttRows), draws the empty state, the chart and its legend,
// and the stage table of [표로 보기]. Its own CSS (gantt.css) travels with the chunk.
// U11 horizontal Gantt (BR85.1-BR85.4, BR87.3, US3.1, US3.2; interaction-spec GanttTimeline):
// one row per (stage, unit) from buildGanttRows - U17 (BR130.1-BR130.4) groups those rows under
// one head per phase (five known phases, then one 기타 group last) and the row itself is ONE
// line. A plugin stage carries a plugin-colour border and the VisualKit plugin badge (⬢ + the
// words, never colour alone), and a planned plugin stage is a row with no bar at all. A group
// head is a button with aria-expanded and aria-controls over its own bar region, worked by
// click, Enter and Space; [모두 접기] folds every group. The time axis is computed from the
// whole model, so folding never moves it, and the bars of hidden rows leave the keyboard order
// through the same visible-row filter (review R-3).
// The bars: length = elapsed, approval waits hatched (an SVG <pattern> in this document), an
// open run drawn to now with "→ 진행 중". Construction stages show a head row whose unit rows
// open with their own button (aria-expanded). The bar area is one Tab stop (roving tabindex,
// role list / listitem): ↑↓ rows, ←→ bars of the row, Home/End the first and last bar; focus
// or the mouse opens the tooltip (stage, start → end, elapsed, wait in the app language and
// this browser's time zone), Esc closes only the tooltip, Enter/Space chooses the bar's stage
// (BR84.4). Record text is a React text child or an attribute value only (NFR2.12); colours
// are var(--atlas-*) references (NFR2.13).
// U40 (BR403.1-BR403.4): the legend sits under the chart and names the phases this gantt shows
// in their colour, then 기타 (only when that group exists), the approval wait and the open run;
// the fold buttons carry the Cloudscape caret icons and each phase head its colour dot. In the
// table view the chart is hidden (its fold and focus state kept) and only the table is drawn.
import Button from '@cloudscape-design/components/button';
import Icon from '@cloudscape-design/components/icon';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../../app-shell/messages.ts';
import {
  formatDateTime,
  PluginStageBadge,
  PLUGIN_STAGE_MEANING,
  semanticColor,
} from '../../app-shell/visual/index.ts';
import { useDetail, type DetailData } from '../detail-context.tsx';
import { browserTimeZone, hoursText, stageText, visualLang } from '../format.ts';
import type { GanttPhaseGroup } from './gantt-groups.ts';
import { buildGanttRows, type GanttBar, type GanttModel, type GanttRow } from './gantt-rows.ts';
import { StageTimeline } from './StageTimeline.tsx';
import './gantt.css';

const HATCH_ID = 'u4-gantt-hatch';
const HEADS_ID = 'u4-gantt-heads';
const TIP_ID = 'u4-gantt-tip';

/** Id of the bar region a phase head controls (always in the document, even when folded). */
const groupLanesId = (key: string): string => `u4-gantt-group-${key}`;

interface Placed {
  readonly row: GanttRow;
  readonly rowIndex: number;
  readonly bar: GanttBar;
}

/** One phase group with the rows of it that are visible right now, in display order. */
interface Section {
  readonly group: GanttPhaseGroup;
  readonly rows: readonly GanttRow[];
}

const pct = (value: number): string => `${Math.max(0, Math.min(100, value)).toFixed(3)}%`;

/** BR130.2: '<라벨> (n)' while expanded, '<라벨> (n) · 경과 x h' while collapsed. */
function groupHeadText(t: Translate, group: GanttPhaseGroup, collapsed: boolean): string {
  const values = { label: t(group.label), count: group.stageCount };
  return collapsed
    ? t('u4.gantt.groupCollapsed', { ...values, elapsed: hoursText(t, group.elapsedHours) })
    : t('u4.gantt.group', values);
}

/** BR130.4: '<플러그인> 플러그인이 추가한 단계' plus '(지금 꺼짐)' when the plugin is off. */
function pluginBadgeText(t: Translate, row: GanttRow): string | null {
  const attribution = row.attribution;
  if (!attribution) return null;
  const text = t('u4.gantt.plugin', { plugin: attribution.plugin });
  return attribution.enabledNow ? text : `${text} ${t('u4.gantt.pluginOff')}`;
}

function barTexts(t: Translate, row: GanttRow, bar: GanttBar) {
  const lang = visualLang(t);
  const zone = browserTimeZone();
  const stage = stageText(t, row.stage, row.unit);
  const start = formatDateTime(bar.start, lang, zone);
  const end = bar.open ? t('u4.gantt.now') : formatDateTime(bar.end, lang, zone);
  const elapsed = hoursText(t, bar.elapsedHours);
  const wait = hoursText(t, bar.waitHours);
  return {
    label: t(bar.open ? 'u4.gantt.barLabelOpen' : 'u4.gantt.barLabel', {
      stage,
      start,
      end,
      elapsed,
      wait,
    }),
    tooltip: t('u4.gantt.tooltip', { stage, start, end, elapsed, wait }),
  };
}

/** U40 (BR403.1, BR403.3): the colour dot of a phase group (기타: the neutral colour). */
function GroupDot({ group }: { group: GanttPhaseGroup }) {
  return (
    <span
      className="u4-gantt-dot"
      style={{ backgroundColor: semanticColor(group.meaning).graphic }}
      aria-hidden="true"
      data-testid="u4-gantt-dot"
      data-meaning={group.meaning}
    />
  );
}

/**
 * U40 (BR403.2): under the chart - the phases of this gantt in phase order with their colour,
 * 기타 when that group exists, then the approval wait and the open run.
 */
function Legend({ groups }: { groups: readonly GanttPhaseGroup[] }) {
  const t = useT();
  return (
    <ul className="u4-gantt-legend" aria-label={t('u4.gantt.legend')} data-testid="u4-gantt-legend">
      {groups.map((group) => (
        <li key={group.key} data-testid="u4-gantt-legend-item" data-group={group.key}>
          <GroupDot group={group} />
          {t(group.label)}
        </li>
      ))}
      <li data-testid="u4-gantt-legend-item" data-group="wait">
        <svg width="18" height="12" aria-hidden="true">
          <rect width="18" height="12" fill={semanticColor('neutral').graphic} />
          <rect width="18" height="12" fill={`url(#${HATCH_ID})`} />
        </svg>
        {t('u4.gantt.legend.wait')}
      </li>
      <li data-testid="u4-gantt-legend-item" data-group="open">
        <span className="u4-gantt-open-glyph" aria-hidden="true">
          →
        </span>
        {t('u4.gantt.legend.open')}
      </li>
    </ul>
  );
}

/** The Cloudscape caret of a fold button (decoration: the button's aria-expanded says it). */
function Caret({ open }: { open: boolean }) {
  return (
    <span className="u4-gantt-caret" aria-hidden="true" data-testid="u4-gantt-caret">
      <Icon name={open ? 'caret-down-filled' : 'caret-right-filled'} />
    </span>
  );
}

/** BR130.3: the phase head of the left column - a button over its own bar region. */
function GroupHead(props: { group: GanttPhaseGroup; collapsed: boolean; onToggle(): void }) {
  const t = useT();
  const { group, collapsed } = props;
  return (
    <div className="u4-gantt-group-head" data-testid="u4-gantt-group-head" data-group={group.key}>
      <button
        type="button"
        className="u4-gantt-group-toggle"
        aria-expanded={!collapsed}
        aria-controls={groupLanesId(group.key)}
        onClick={props.onToggle}
        data-testid="u4-gantt-group-toggle"
      >
        <Caret open={!collapsed} />
        <GroupDot group={group} />
        {groupHeadText(t, group, collapsed)}
      </button>
    </div>
  );
}

function RowHead(props: { row: GanttRow; expanded: boolean; onToggle(): void }) {
  const t = useT();
  const { row } = props;
  if (row.kind === 'unit') {
    return (
      <div className="u4-gantt-head u4-gantt-head-unit" data-testid="u4-gantt-row-head">
        <span className="u4-gantt-name" title={row.unit ?? ''}>
          ↳ {row.unit}
        </span>
      </div>
    );
  }
  const badge = pluginBadgeText(t, row);
  // BR130.4: the plugin colour is a border, never the only sign - the badge says it in words.
  const border = badge === null ? {} : { borderColor: semanticColor(PLUGIN_STAGE_MEANING).graphic };
  return (
    <div
      className={`u4-gantt-head${badge === null ? '' : ' u4-gantt-head-plugin'}`}
      data-testid="u4-gantt-row-head"
      data-row={row.id}
      data-plugin={row.attribution?.plugin ?? ''}
      style={border}
    >
      <span className="u4-gantt-name" title={row.stage}>
        {row.kind === 'head' && (
          <button
            type="button"
            className="u4-gantt-toggle"
            aria-expanded={props.expanded}
            aria-controls={HEADS_ID}
            aria-label={t('u4.gantt.expand', { stage: row.stage, count: row.unitRowIds.length })}
            onClick={props.onToggle}
            data-testid="u4-gantt-expand"
          >
            <Caret open={props.expanded} />
          </button>
        )}
        {row.stage}
        {row.kind === 'head' ? ` (${row.unitRowIds.length})` : ''}
      </span>
      {badge !== null && <PluginStageBadge text={badge} />}
      {badge !== null && row.bars.length === 0 && (
        <span className="u4-gantt-planned" data-testid="u4-gantt-planned">
          {t('u4.status.planned')}
        </span>
      )}
    </div>
  );
}

function WaitHatch({ bar }: { bar: GanttBar }) {
  if (bar.waits.length === 0) return null;
  const length = Math.max(1, bar.end - bar.start);
  return (
    <svg className="u4-gantt-waits" width="100%" height="100%" aria-hidden="true">
      {bar.waits.map(([a, b], i) => (
        <rect
          key={i}
          data-testid="u4-gantt-wait"
          x={pct(((a - bar.start) / length) * 100)}
          width={pct(((b - a) / length) * 100)}
          y="0"
          height="100%"
          fill={`url(#${HATCH_ID})`}
        />
      ))}
    </svg>
  );
}

/** The bar the arrow, Home and End keys move to (null: not a moving key). */
function barMover(placed: readonly Placed[], rowsCount: number) {
  return (current: number, key: string): number | null => {
    const here = placed[current];
    if (!here) return null;
    if (key === 'Home') return 0;
    if (key === 'End') return placed.length - 1;
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const step = key === 'ArrowRight' ? 1 : -1;
      const next = placed[current + step];
      return next && next.rowIndex === here.rowIndex ? current + step : current;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const step = key === 'ArrowDown' ? 1 : -1;
      for (let r = here.rowIndex + step; r >= 0 && r < rowsCount; r += step) {
        const candidates = placed.map((p, i) => ({ p, i })).filter(({ p }) => p.rowIndex === r);
        if (candidates.length === 0) continue;
        const nearest = candidates.reduce((best, c) =>
          Math.abs(c.p.bar.start - here.bar.start) < Math.abs(best.p.bar.start - here.bar.start)
            ? c
            : best,
        );
        return nearest.i;
      }
      return current;
    }
    return null;
  };
}

function GanttChart({
  detail,
  model,
  hidden,
}: {
  detail: DetailData;
  model: GanttModel;
  hidden: boolean;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState(0);
  const [tip, setTip] = useState<number | null>(null);
  const barRefs = useRef(new Map<number, HTMLDivElement>());
  // BR130.1, BR130.3: the rows in group order, with the rows of a folded group and the unit rows
  // of a folded stage head left out. The two fold states are independent: expanding a group
  // gives each stage head its own expansion back, untouched.
  const byId = new Map(model.rows.map((row) => [row.id, row]));
  const sections: Section[] = model.groups.map((group) => ({
    group,
    rows: collapsed.has(group.key)
      ? []
      : group.rowIds
          .flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []))
          .filter((row) => row.parentId === null || expanded.has(row.parentId)),
  }));
  const rows = sections.flatMap((section) => section.rows);
  const indexOfRow = new Map(rows.map((row, index) => [row.id, index]));
  const placed: Placed[] = rows.flatMap((row, rowIndex) =>
    row.bars.map((bar) => ({ row, rowIndex, bar })),
  );
  const current = Math.min(focused, placed.length - 1);
  const nextIndex = barMover(placed, rows.length);
  const span = Math.max(1, model.end - model.start);
  const lang = visualLang(t);
  const zone = browserTimeZone();
  const allCollapsed = model.groups.length > 0 && model.groups.every((g) => collapsed.has(g.key));
  const toggle = (id: string) =>
    setExpanded((now) => {
      const next = new Set(now);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleGroup = (key: string) =>
    setCollapsed((now) => {
      const next = new Set(now);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const toggleAll = () =>
    setCollapsed(allCollapsed ? new Set() : new Set(model.groups.map((g) => g.key)));
  const choose = (p: Placed) => {
    const { selection } = detail;
    const same = selection.stage === p.row.stage && selection.unit === p.row.unit;
    detail.select(same ? null : p.row.stage, same ? null : p.row.unit);
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key === 'Escape') {
      setTip(null);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(placed[index]!);
      return;
    }
    const next = nextIndex(index, event.key);
    if (next === null) return;
    event.preventDefault();
    setFocused(next);
    barRefs.current.get(next)?.focus();
  };
  return (
    <div
      className="u4-gantt"
      role="group"
      aria-labelledby="u4-gantt-title"
      hidden={hidden}
      data-testid="u4-gantt-chart"
    >
      <svg className="u4-gantt-defs" width="0" height="0" aria-hidden="true">
        <defs>
          <pattern
            id={HATCH_ID}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="var(--atlas-g-neutral)" opacity="0.35" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="2.5" />
          </pattern>
        </defs>
      </svg>
      <div className="u4-gantt-toolbar">
        <Button onClick={toggleAll} data-testid="u4-gantt-fold-all">
          {allCollapsed ? t('u4.gantt.expandAll') : t('u4.gantt.collapseAll')}
        </Button>
      </div>
      <div className="u4-gantt-scroll">
        <div className="u4-gantt-grid">
          <div className="u4-gantt-heads" id={HEADS_ID}>
            <div className="u4-gantt-axis-gap" aria-hidden="true" />
            {sections.map((section) => (
              <div key={section.group.key}>
                <GroupHead
                  group={section.group}
                  collapsed={collapsed.has(section.group.key)}
                  onToggle={() => toggleGroup(section.group.key)}
                />
                {section.rows.map((row) => (
                  <RowHead
                    key={row.id}
                    row={row}
                    expanded={expanded.has(row.id)}
                    onToggle={() => toggle(row.id)}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="u4-gantt-track">
            <div className="u4-gantt-axis" aria-hidden="true">
              <span>{formatDateTime(model.start, lang, zone)}</span>
              <span>{formatDateTime(model.end, lang, zone)}</span>
            </div>
            <div
              role="list"
              aria-label={t('u4.gantt.listLabel')}
              className="u4-gantt-list"
              data-testid="u4-gantt-list"
            >
              {sections.map((section) => (
                <div key={section.group.key} className="u4-gantt-group-lanes">
                  {/* The empty line that keeps the two columns level with each phase head. */}
                  <div className="u4-gantt-group-gap" aria-hidden="true" />
                  <div id={groupLanesId(section.group.key)}>
                    {section.rows.map((row) => {
                      const rowIndex = indexOfRow.get(row.id)!;
                      return (
                        <div key={row.id} className="u4-gantt-lane" data-testid="u4-gantt-lane">
                          {placed.map((p, index) =>
                            p.rowIndex !== rowIndex ? null : (
                              <div
                                key={p.bar.id}
                                ref={(el) => {
                                  if (el) barRefs.current.set(index, el);
                                  else barRefs.current.delete(index);
                                }}
                                role="listitem"
                                tabIndex={index === current ? 0 : -1}
                                aria-label={barTexts(t, row, p.bar).label}
                                aria-describedby={tip === index ? TIP_ID : undefined}
                                className={`u4-gantt-bar${row.kind === 'head' ? ' u4-gantt-bar-head' : ''}`}
                                data-testid="u4-gantt-bar"
                                data-stage={row.stage}
                                data-unit={row.unit ?? ''}
                                data-open={p.bar.open ? 'true' : 'false'}
                                data-selected={
                                  detail.selection.stage === row.stage &&
                                  detail.selection.unit === row.unit
                                    ? 'true'
                                    : 'false'
                                }
                                style={{
                                  left: pct(((p.bar.start - model.start) / span) * 100),
                                  width: pct(
                                    Math.max(0.4, ((p.bar.end - p.bar.start) / span) * 100),
                                  ),
                                  background: semanticColor(row.meaning).graphic,
                                }}
                                onFocus={() => {
                                  setFocused(index);
                                  setTip(index);
                                }}
                                onBlur={() => setTip((now) => (now === index ? null : now))}
                                onMouseEnter={() => setTip(index)}
                                onMouseLeave={() =>
                                  setTip((now) =>
                                    now === index &&
                                    document.activeElement !== barRefs.current.get(index)
                                      ? null
                                      : now,
                                  )
                                }
                                onKeyDown={(event) => onKey(event, index)}
                                onClick={() => choose(p)}
                              >
                                <WaitHatch bar={p.bar} />
                                {tip === index && (
                                  <span
                                    id={TIP_ID}
                                    role="tooltip"
                                    className={`u4-gantt-tooltip${
                                      p.bar.start - model.start > span * 0.55
                                        ? ' u4-gantt-tooltip-end'
                                        : ''
                                    }`}
                                    data-testid="u4-gantt-tooltip"
                                  >
                                    {barTexts(t, row, p.bar).tooltip}
                                  </span>
                                )}
                                {p.bar.open && (
                                  <span
                                    className="u4-gantt-open"
                                    aria-hidden="true"
                                    data-testid="u4-gantt-open"
                                  >
                                    → {t('u4.gantt.inProgress')}
                                  </span>
                                )}
                              </div>
                            ),
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Legend groups={model.groups} />
    </div>
  );
}

export interface GanttBodyProps {
  /** True while the header's toggle shows the stage table instead of the chart. */
  readonly table: boolean;
  /** Called once when the body is drawn (the header moves the focus after a retry). */
  onDrawn(): void;
}

export function GanttBody({ table, onDrawn }: GanttBodyProps) {
  const t = useT();
  const detail = useDetail();
  const model = useMemo(
    () =>
      detail
        ? buildGanttRows(detail.runs, detail.checklist, detail.now, detail.pluginStages ?? [])
        : null,
    [detail],
  );
  // Only on mount: the header decides from its load count whether this is a retry.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onDrawn(), []);
  if (!detail || !model) return null;
  return (
    <SpaceBetween size="m">
      {model.rows.length === 0 ? (
        // U46 (BR461.1): the empty-state kit, today's sentence as its title.
        !table && (
          <LazyEmptyState
            place="intent.gantt"
            fallback={t('u4.gantt.empty')}
            testId="u4-gantt-empty"
          />
        )
      ) : (
        <GanttChart detail={detail} model={model} hidden={table} />
      )}
      {table && <StageTimeline embedded />}
    </SpaceBetween>
  );
}
