// U13 activity heatmap (BR97.2, AC6.4.1, AC6.4.3, NFR3.41; interaction-spec.md
// ActivityHeatmap; the lazy `report-charts` chunk): 7 weekday rows x 24 hour columns of HTML
// cells (role grid), one Tab stop with the arrow keys, Home and End inside (the cell left last
// is the one focused on coming back), [사람 활동만] (a Cloudscape Toggle with its one-line
// meaning; the focus stays on it while the grid is drawn again), one polite live line and the
// empty state. The counts come from /reports/activity of the summary's period.
// U41 (BR413.1-BR413.5, NFR3.413, NFR3.415; AC9.7.4, AC9.7.5): the heatmap draws its own
// container with an h2 head whose actions are [사람 활동만] and the U38 TableViewToggle (only
// when there is a grid to switch from). A cell is one of five opaque steps of the largest count
// (data-step, var(--atlas-g-heat-<n>), no fill for 0); only steps 3-5 show their count, in
// --atlas-t-heat-strong; the mouse tooltip is the title of the aria-hidden fill, never of the
// cell, so the name is read once; the focused cell's words show in one aria-hidden line under
// the grid; a five-swatch legend ("적음 ... 많음") follows, each swatch telling its count range
// to screen readers. In the table view the grid is hidden (the remembered cell stays) and the
// table takes its place.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Toggle from '@cloudscape-design/components/toggle';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import {
  HEATMAP_DAYS,
  HEATMAP_HOURS,
  type ActivityHeatmap as Heatmap,
  type DateRange,
} from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { TableViewToggle } from '../../app-shell/visual/index.ts';
import { fetchReportActivity } from '../api.ts';
import { useChartRequest } from '../chart-request.ts';
import {
  dayName,
  heatCellLabel,
  heatCellParts,
  heatStep,
  heatStepRanges,
  nextHeatCell,
  type HeatCell,
} from './heat-model.ts';

const DAYS = Array.from({ length: HEATMAP_DAYS }, (_, d) => d);
const HOURS = Array.from({ length: HEATMAP_HOURS }, (_, h) => h);
const CELL_WIDTH = 28;
const CELL_HEIGHT = 24;
const HEAD_WIDTH = 72;
/** U41 (BR413.2): the step from which a cell shows its count (4.5:1 on steps 3-5). */
const SHOWN_STEP = 3;

const ROW: CSSProperties = { display: 'flex' };
const HEAD: CSSProperties = {
  inlineSize: `${HEAD_WIDTH}px`,
  blockSize: `${CELL_HEIGHT}px`,
  flex: 'none',
  // U37 (BR373.1): the small type step from tokens.css; the line height is the cell's.
  fontSize: 'var(--atlas-font-small-size)',
  lineHeight: `${CELL_HEIGHT}px`,
};
const HOUR_HEAD: CSSProperties = { ...HEAD, inlineSize: `${CELL_WIDTH}px`, textAlign: 'center' };
const CELL: CSSProperties = {
  position: 'relative',
  inlineSize: `${CELL_WIDTH}px`,
  blockSize: `${CELL_HEIGHT}px`,
  flex: 'none',
  textAlign: 'center',
  lineHeight: `${CELL_HEIGHT}px`,
};
const HIDDEN: CSSProperties = {
  position: 'absolute',
  inlineSize: '1px',
  blockSize: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};
/** U41 (BR413.3): the count on a step 3-5 cell, in the small bold step. */
const COUNT: CSSProperties = {
  position: 'relative',
  color: 'var(--atlas-t-heat-strong)',
  fontSize: 'var(--atlas-font-small-size)',
  fontWeight: 'bold',
};
const LEGEND: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--atlas-space-xxs)',
};
const SWATCH: CSSProperties = {
  position: 'relative',
  inlineSize: `${CELL_WIDTH}px`,
  blockSize: `${CELL_HEIGHT / 2}px`,
};

const sameCell = (a: HeatCell, b: HeatCell): boolean => a.day === b.day && a.hour === b.hour;
const stepFill = (step: number): string | undefined =>
  step > 0 ? `var(--atlas-g-heat-${step})` : undefined;

function Grid(props: { heat: Heatmap; active: HeatCell; onActive(cell: HeatCell): void }) {
  const t = useT();
  const { heat, active, onActive } = props;
  const cells = useRef(new Map<string, HTMLDivElement>());
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    cells.current.get(`${active.day}:${active.hour}`)?.focus();
  }, [active]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nextHeatCell(active, event.key);
    if (next === null) return;
    event.preventDefault();
    moved.current = true;
    onActive(next);
  };
  return (
    <div
      role="grid"
      aria-label={t('u8.heat.grid')}
      data-testid="u8-heatmap-grid"
      onKeyDown={onKeyDown}
    >
      <div role="row" style={ROW}>
        <div role="columnheader" style={HEAD}>
          <span style={HIDDEN}>{t('u8.heat.dayHeader')}</span>
        </div>
        {HOURS.map((h) => (
          <div key={h} role="columnheader" style={HOUR_HEAD}>
            {h}
          </div>
        ))}
      </div>
      {DAYS.map((d) => (
        <div key={d} role="row" style={ROW}>
          <div role="rowheader" style={HEAD}>
            {dayName(t, d)}
          </div>
          {HOURS.map((h) => {
            const count = heat.cells[d]?.[h] ?? 0;
            const cell = { day: d, hour: h };
            const isActive = sameCell(cell, active);
            const step = heatStep(count, heat.max);
            // The name is the content: hidden words around the count ("화요일 10시 34건").
            const name = heatCellParts(t, cell, count);
            return (
              <div
                key={h}
                role="gridcell"
                tabIndex={isActive ? 0 : -1}
                data-testid="u8-heat-cell"
                data-count={count}
                data-step={step}
                style={CELL}
                ref={(el) => {
                  if (el) cells.current.set(`${d}:${h}`, el);
                  else cells.current.delete(`${d}:${h}`);
                }}
                onFocus={() => onActive(cell)}
              >
                <span
                  aria-hidden="true"
                  title={heatCellLabel(t, cell, count)}
                  data-testid="u8-heat-fill"
                  style={{ position: 'absolute', inset: '1px', backgroundColor: stepFill(step) }}
                />
                <span style={HIDDEN}>{name.before}</span>
                <span style={step >= SHOWN_STEP ? COUNT : HIDDEN}>{count}</span>
                <span style={HIDDEN}>{name.after}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** U41 (BR413.5): "적음 [1][2][3][4][5] 많음" - each swatch says its count range to readers. */
function Legend({ max }: { max: number }) {
  const t = useT();
  const ranges = heatStepRanges(max);
  return (
    <div style={LEGEND} data-testid="u8-heatmap-legend">
      <Box variant="small">{t('u8.heat.legend.fewer')}</Box>
      {ranges.map((range, i) => (
        <span
          key={i}
          data-testid="u8-heatmap-swatch"
          data-step={i + 1}
          style={{ ...SWATCH, backgroundColor: stepFill(i + 1) }}
        >
          <span style={HIDDEN}>
            {range
              ? t('u8.heat.legend.step', { step: i + 1, from: range.from, to: range.to })
              : t('u8.heat.legend.stepNone', { step: i + 1 })}
          </span>
        </span>
      ))}
      <Box variant="small">{t('u8.heat.legend.more')}</Box>
    </div>
  );
}

function HeatTable({ heat }: { heat: Heatmap }) {
  const t = useT();
  return (
    <div data-testid="u8-heatmap-table">
      {/* U41: the TableViewToggle keeps the focus, so the table is named, not focused. */}
      <table aria-label={t('u8.heat.title')}>
        <thead>
          <tr>
            <th scope="col">{t('u8.heat.dayHeader')}</th>
            {HOURS.map((h) => (
              <th key={h} scope="col">
                {t('u8.heat.hour', { hour: h })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d) => (
            <tr key={d}>
              <th scope="row">{dayName(t, d)}</th>
              {HOURS.map((h) => (
                <td key={h}>{heat.cells[d]?.[h] ?? 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ActivityHeatmap({ period }: { period: DateRange }) {
  const t = useT();
  const region = useId();
  const [humanOnly, setHumanOnly] = useState(false);
  const [active, setActive] = useState<HeatCell>({ day: 0, hour: 0 });
  // U41 (NFR3.415): the focus line stays empty until a cell had the focus.
  const [touched, setTouched] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const { from, to } = period;
  const load = useCallback(
    (signal: AbortSignal) => fetchReportActivity({ from, to }, humanOnly, signal),
    [from, to, humanOnly],
  );
  const request = useChartRequest(`u8:activity:${from}:${to}:${humanOnly}`, load);
  // The live line says the total after a toggle; on the first draw it stays quiet.
  const [toggled, setToggled] = useState(false);
  const heat = request.value?.data ?? null;
  const live =
    heat === null
      ? t('u8.heat.loading')
      : humanOnly
        ? t('u8.heat.humanTotal', { count: heat.total })
        : toggled
          ? t('u8.heat.allTotal', { count: heat.total })
          : '';
  // U38 rule: no switch while there is nothing to switch (loading, failed, empty).
  const hasGrid = !request.failed && heat !== null && heat.total > 0;
  const choose = (cell: HeatCell) => {
    setTouched(true);
    if (!sameCell(cell, active)) setActive(cell);
  };
  return (
    <div data-testid="u8-heatmap">
      <Container
        header={
          <Header
            variant="h2"
            description={t('u8.heat.humanNote')}
            actions={
              <SpaceBetween size="s" direction="horizontal" alignItems="center">
                <div data-testid="u8-heatmap-toggle">
                  <Toggle
                    checked={humanOnly}
                    onChange={({ detail }) => {
                      setToggled(true);
                      setHumanOnly(detail.checked);
                    }}
                  >
                    {t('u8.heat.humanOnly')}
                  </Toggle>
                </div>
                {hasGrid && (
                  <TableViewToggle
                    showTable={showTable}
                    onToggle={() => setShowTable((v) => !v)}
                    controls={region}
                  />
                )}
              </SpaceBetween>
            }
          >
            {t('u8.heat.title')}
          </Header>
        }
      >
        <SpaceBetween size="s">
          {/* One polite line, always in the page. A failure is written once, inside it (the
              visible failed box is that line's content); [다시 시도] stays outside the live line. */}
          <div aria-live="polite" data-testid="u8-heatmap-live">
            {request.failed ? (
              <Box data-testid="u8-heatmap-failed">{t('u8.heat.failed')}</Box>
            ) : (
              live
            )}
          </div>
          {request.failed ? (
            <Button onClick={request.reload}>{t('u8.retry')}</Button>
          ) : heat === null ? null : heat.total === 0 ? (
            // U46 (BR461.1): the empty-state kit, today's sentence as its title.
            <LazyEmptyState
              place="reports.heatmap"
              fallback={t('u8.heat.empty')}
              testId="u8-heatmap-empty"
            />
          ) : (
            <div id={region}>
              <div hidden={showTable} data-testid="u8-heatmap-chart">
                <SpaceBetween size="xs">
                  <Grid heat={heat} active={active} onActive={choose} />
                  <div aria-hidden="true" data-testid="u8-heatmap-focus">
                    <Box variant="small">
                      {touched ? heatCellLabel(t, active, cellCount(heat, active)) : ''}
                    </Box>
                  </div>
                  <Legend max={heat.max} />
                </SpaceBetween>
              </div>
              {showTable && <HeatTable heat={heat} />}
            </div>
          )}
        </SpaceBetween>
      </Container>
    </div>
  );
}

const cellCount = (heat: Heatmap, cell: HeatCell): number => heat.cells[cell.day]?.[cell.hour] ?? 0;
