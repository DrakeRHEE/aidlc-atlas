// U11 horizontal Gantt (BR85.1-BR85.4, BR87.3, US3.1, US3.2; interaction-spec GanttTimeline):
// one row per (stage, unit) from buildGanttRows - a phase colour chip with the phase name and
// the stage name (never colour alone) - and its bars: length = elapsed, approval waits hatched
// (an SVG <pattern> in this document), an open run drawn to now with "→ 진행 중". Construction
// stages show a head row whose unit rows open with their own button (aria-expanded). The bar
// area is one Tab stop (roving tabindex, role list / listitem): ↑↓ rows, ←→ bars of the row,
// Home/End the first and last bar; focus or the mouse opens the tooltip (stage, start → end,
// elapsed, wait in the app language and this browser's time zone), Esc closes only the
// tooltip, Enter/Space chooses the bar's stage (BR84.4). [표로 보기] opens the stage table of
// before. Record text is a React text child or an attribute value only (NFR2.12); colours are
// var(--atlas-*) references (NFR2.13).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { formatDateTime, semanticColor } from '../../app-shell/visual/index.ts';
import { useDetail, type DetailData } from '../detail-context.tsx';
import { browserTimeZone, hoursText, stageText, visualLang } from '../format.ts';
import { buildGanttRows, type GanttBar, type GanttModel, type GanttRow } from './gantt-rows.ts';
import { StageTimeline } from './StageTimeline.tsx';

const HATCH_ID = 'u4-gantt-hatch';
const HEADS_ID = 'u4-gantt-heads';
const TIP_ID = 'u4-gantt-tip';

interface Placed {
  readonly row: GanttRow;
  readonly rowIndex: number;
  readonly bar: GanttBar;
}

const pct = (value: number): string => `${Math.max(0, Math.min(100, value)).toFixed(3)}%`;

function phaseName(t: Translate, row: GanttRow): string {
  return t(semanticColor(row.meaning).labelKey);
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

function Legend() {
  const t = useT();
  return (
    <ul className="u4-gantt-legend" aria-label={t('u4.gantt.legend')}>
      <li>
        <svg width="18" height="12" aria-hidden="true">
          <rect width="18" height="12" fill={semanticColor('neutral').graphic} />
        </svg>
        {t('u4.gantt.legend.work')}
      </li>
      <li>
        <svg width="18" height="12" aria-hidden="true">
          <rect width="18" height="12" fill={semanticColor('neutral').graphic} />
          <rect width="18" height="12" fill={`url(#${HATCH_ID})`} />
        </svg>
        {t('u4.gantt.legend.wait')}
      </li>
      <li>
        <span className="u4-gantt-open-glyph" aria-hidden="true">
          →
        </span>
        {t('u4.gantt.legend.open')}
      </li>
    </ul>
  );
}

function RowHead(props: { row: GanttRow; expanded: boolean; onToggle(): void }) {
  const t = useT();
  const { row } = props;
  const color = semanticColor(row.meaning);
  if (row.kind === 'unit') {
    return (
      <div className="u4-gantt-head u4-gantt-head-unit" data-testid="u4-gantt-row-head">
        <span className="u4-gantt-name" title={row.unit ?? ''}>
          ↳ {row.unit}
        </span>
      </div>
    );
  }
  return (
    <div className="u4-gantt-head" data-testid="u4-gantt-row-head" data-row={row.id}>
      <span className="u4-gantt-phase">
        <span className="u4-gantt-chip" style={{ background: color.graphic }} aria-hidden="true" />
        <span data-testid="u4-gantt-phase">{phaseName(t, row)}</span>
      </span>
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
            {props.expanded ? '▾' : '▸'}
          </button>
        )}
        {row.stage}
        {row.kind === 'head' ? ` (${row.unitRowIds.length})` : ''}
      </span>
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

function GanttChart({ detail, model }: { detail: DetailData; model: GanttModel }) {
  const t = useT();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState(0);
  const [tip, setTip] = useState<number | null>(null);
  const barRefs = useRef(new Map<number, HTMLDivElement>());
  const rows = model.rows.filter((r) => r.parentId === null || expanded.has(r.parentId));
  const placed: Placed[] = rows.flatMap((row, rowIndex) =>
    row.bars.map((bar) => ({ row, rowIndex, bar })),
  );
  const current = Math.min(focused, placed.length - 1);
  const nextIndex = barMover(placed, rows.length);
  const span = Math.max(1, model.end - model.start);
  const lang = visualLang(t);
  const zone = browserTimeZone();
  const toggle = (id: string) =>
    setExpanded((now) => {
      const next = new Set(now);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
    <div className="u4-gantt" role="group" aria-labelledby="u4-gantt-title">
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
      <Legend />
      <div className="u4-gantt-scroll">
        <div className="u4-gantt-grid">
          <div className="u4-gantt-heads" id={HEADS_ID}>
            <div className="u4-gantt-axis-gap" aria-hidden="true" />
            {rows.map((row) => (
              <RowHead
                key={row.id}
                row={row}
                expanded={expanded.has(row.id)}
                onToggle={() => toggle(row.id)}
              />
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
              {rows.map((row, rowIndex) => (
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
                          detail.selection.stage === row.stage && detail.selection.unit === row.unit
                            ? 'true'
                            : 'false'
                        }
                        style={{
                          left: pct(((p.bar.start - model.start) / span) * 100),
                          width: pct(Math.max(0.4, ((p.bar.end - p.bar.start) / span) * 100)),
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
                            now === index && document.activeElement !== barRefs.current.get(index)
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
                              p.bar.start - model.start > span * 0.55 ? ' u4-gantt-tooltip-end' : ''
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
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GanttTimeline() {
  const t = useT();
  const detail = useDetail();
  const [tableOpen, setTableOpen] = useState(false);
  const model = useMemo(
    () => (detail ? buildGanttRows(detail.runs, detail.checklist, detail.now) : null),
    [detail],
  );
  if (!detail || !model) return null;
  const { selection } = detail;
  return (
    <div data-testid="u4-timeline">
      <Container
        header={
          <Header
            variant="h2"
            description={
              selection.stage !== null
                ? t('u4.selection.note', {
                    stage: selection.unit
                      ? `${selection.stage} (${selection.unit})`
                      : selection.stage,
                  })
                : undefined
            }
            actions={
              <SpaceBetween direction="horizontal" size="xs">
                {selection.stage !== null && (
                  <Button onClick={() => detail.select(null, null)} data-testid="u4-timeline-clear">
                    {t('u4.timeline.clear')}
                  </Button>
                )}
                <Button
                  onClick={() => setTableOpen((v) => !v)}
                  ariaExpanded={tableOpen}
                  data-testid="u4-gantt-table-toggle"
                >
                  {tableOpen ? t('u4.gantt.tableHide') : t('u4.gantt.table')}
                </Button>
              </SpaceBetween>
            }
          >
            <span id="u4-gantt-title">{t('u4.timeline.title')}</span>
          </Header>
        }
      >
        <SpaceBetween size="m">
          {model.rows.length === 0 ? (
            <Box data-testid="u4-gantt-empty">{t('u4.gantt.empty')}</Box>
          ) : (
            <GanttChart detail={detail} model={model} />
          )}
          {tableOpen && <StageTimeline embedded />}
        </SpaceBetween>
      </Container>
    </div>
  );
}
