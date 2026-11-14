// U13 activity heatmap (BR97.2, AC6.4.1, AC6.4.3, NFR3.41; interaction-spec.md
// ActivityHeatmap; the lazy `report-charts` chunk): 7 weekday rows x 24 hour columns of HTML
// cells (role grid), each with its count as text (none for 0) on a series.value tint of up to
// 40%, one Tab stop with the arrow keys, Home and End inside (the cell left last is the one
// focused on coming back), [사람 활동만] (a Cloudscape Toggle with its one-line meaning; the
// focus stays on it while the grid is drawn again), one polite live line, [표로 보기] and the
// empty state. The counts come from /reports/activity of the summary's period.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Toggle from '@cloudscape-design/components/toggle';
import {
  useCallback,
  useEffect,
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
import { semanticColor } from '../../app-shell/visual/index.ts';
import { fetchReportActivity } from '../api.ts';
import { useChartRequest } from '../chart-request.ts';
import {
  dayName,
  heatCellParts,
  heatIntensity,
  nextHeatCell,
  type HeatCell,
} from './heat-model.ts';

const DAYS = Array.from({ length: HEATMAP_DAYS }, (_, d) => d);
const HOURS = Array.from({ length: HEATMAP_HOURS }, (_, h) => h);
const CELL_WIDTH = 28;
const CELL_HEIGHT = 24;
const HEAD_WIDTH = 72;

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

const sameCell = (a: HeatCell, b: HeatCell): boolean => a.day === b.day && a.hour === b.hour;

function Grid(props: { heat: Heatmap; active: HeatCell; onActive(cell: HeatCell): void }) {
  const t = useT();
  const { heat, active, onActive } = props;
  const cells = useRef(new Map<string, HTMLDivElement>());
  const moved = useRef(false);
  const tint = semanticColor('series.value').graphic;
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
            // The name is the content: hidden words around the shown count ("화요일 10시 34건").
            const name = heatCellParts(t, cell, count);
            return (
              <div
                key={h}
                role="gridcell"
                tabIndex={isActive ? 0 : -1}
                data-testid="u8-heat-cell"
                data-count={count}
                style={CELL}
                ref={(el) => {
                  if (el) cells.current.set(`${d}:${h}`, el);
                  else cells.current.delete(`${d}:${h}`);
                }}
                onFocus={() => {
                  if (!isActive) onActive(cell);
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '1px',
                    backgroundColor: tint,
                    opacity: heatIntensity(count, heat.max),
                  }}
                />
                <span style={HIDDEN}>{name.before}</span>
                {count > 0 ? (
                  // Heading text colour: 4.5:1 on the 40% tint in light and dark (contrast test).
                  <Box
                    variant="h5"
                    tagOverride="span"
                    display="inline"
                    fontSize="body-s"
                    padding="n"
                    margin="n"
                  >
                    <span style={{ position: 'relative' }}>{count}</span>
                  </Box>
                ) : (
                  <span style={HIDDEN}>{count}</span>
                )}
                <span style={HIDDEN}>{name.after}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function HeatTable({ heat }: { heat: Heatmap }) {
  const t = useT();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <div data-testid="u8-heatmap-table">
      <h4 ref={title} tabIndex={-1}>
        {t('u8.heat.title')}
      </h4>
      <table>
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
  const [humanOnly, setHumanOnly] = useState(false);
  const [active, setActive] = useState<HeatCell>({ day: 0, hour: 0 });
  const [tableOpen, setTableOpen] = useState(false);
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
  return (
    <div data-testid="u8-heatmap">
      <SpaceBetween size="s">
        <Box variant="h3">{t('u8.heat.title')}</Box>
        <SpaceBetween size="s" direction="horizontal">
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
          <Box variant="small">{t('u8.heat.humanNote')}</Box>
        </SpaceBetween>
        {/* One polite line, always in the page. A failure is written once, inside it (the
            visible failed box is that line's content); [다시 시도] stays outside the live line. */}
        <div aria-live="polite" data-testid="u8-heatmap-live">
          {request.failed ? <Box data-testid="u8-heatmap-failed">{t('u8.heat.failed')}</Box> : live}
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
          <>
            <Grid heat={heat} active={active} onActive={setActive} />
            <Button
              data-testid="u8-heatmap-table-toggle"
              ariaExpanded={tableOpen}
              onClick={() => setTableOpen((v) => !v)}
            >
              {t(tableOpen ? 'u8.heat.hide' : 'u8.heat.show')}
            </Button>
            {tableOpen && <HeatTable heat={heat} />}
          </>
        )}
      </SpaceBetween>
    </div>
  );
}
