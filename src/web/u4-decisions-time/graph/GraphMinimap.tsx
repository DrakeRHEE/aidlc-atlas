// U11 graph minimap (BR86.2, BR86.5, FR4.1; interaction-spec DecisionGraphZoom): the decision
// density of the whole range (100 columns), the visible range framed, and two handles with
// role slider - "보이는 범위 시작" / "보이는 범위 끝", values in minutes, the time as value
// text. A handle moves by 1/100 of the whole range per arrow key, 1/10 per Page key, to the end
// with Home/End, and never closer than the smallest range to the other handle. Dragging a
// handle moves it; dragging on the strip brushes a new range.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useT } from '../../app-shell/messages.ts';
import { formatDateTime } from '../../app-shell/visual/index.ts';
import { browserTimeZone, visualLang } from '../format.ts';
import type { Range } from './layout.ts';
import { brushRange, HANDLE_PAGE, HANDLE_STEP, lengthOf, moveHandle } from './viewport.ts';

export const DENSITY_COLUMNS = 100;

export interface GraphMinimapProps {
  readonly whole: Range;
  readonly range: Range;
  /** Decision times (UTC ms) for the density columns. */
  readonly times: readonly number[];
  onChange(range: Range): void;
}

type Drag = { kind: 'start' | 'end' } | { kind: 'brush'; from: number };

const minutes = (ms: number): number => Math.round(ms / 60_000);
const pct = (value: number): string => `${Math.max(0, Math.min(100, value)).toFixed(3)}%`;

export function densityOf(times: readonly number[], whole: Range): number[] {
  const columns = new Array<number>(DENSITY_COLUMNS).fill(0);
  const length = Math.max(1, lengthOf(whole));
  for (const t of times) {
    const i = Math.floor(((t - whole[0]) / length) * DENSITY_COLUMNS);
    columns[Math.min(DENSITY_COLUMNS - 1, Math.max(0, i))]! += 1;
  }
  return columns;
}

export function GraphMinimap(props: GraphMinimapProps) {
  const t = useT();
  const { whole, range, onChange } = props;
  const strip = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const length = Math.max(1, lengthOf(whole));
  const columns = densityOf(props.times, whole);
  const most = Math.max(1, ...columns);
  const lang = visualLang(t);
  const zone = browserTimeZone();
  const at = (clientX: number): number => {
    const box = strip.current?.getBoundingClientRect();
    if (!box || box.width === 0) return whole[0];
    return whole[0] + ((clientX - box.left) / box.width) * length;
  };
  const onHandleKey = (handle: 'start' | 'end', event: KeyboardEvent<HTMLDivElement>) => {
    const value = handle === 'start' ? range[0] : range[1];
    const step = length * HANDLE_STEP;
    const page = length * HANDLE_PAGE;
    const moves: Readonly<Record<string, number>> = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      PageDown: value - page,
      PageUp: value + page,
      Home: whole[0],
      End: whole[1],
    };
    const to = moves[event.key];
    if (to === undefined) return;
    event.preventDefault();
    onChange(moveHandle(range, whole, handle, to));
  };
  const onDown = (event: PointerEvent<HTMLDivElement>, kind: 'start' | 'end' | 'brush') => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag(kind === 'brush' ? { kind, from: at(event.clientX) } : { kind });
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const to = at(event.clientX);
    onChange(
      drag.kind === 'brush'
        ? brushRange(drag.from, to, whole)
        : moveHandle(range, whole, drag.kind, to),
    );
  };
  const handle = (kind: 'start' | 'end') => {
    const value = kind === 'start' ? range[0] : range[1];
    return (
      <div
        role="slider"
        tabIndex={0}
        className={`u4-minimap-handle u4-minimap-handle-${kind}`}
        aria-label={t(kind === 'start' ? 'u4.graph.handleStart' : 'u4.graph.handleEnd')}
        aria-valuemin={minutes(whole[0])}
        aria-valuemax={minutes(whole[1])}
        aria-valuenow={minutes(value)}
        aria-valuetext={formatDateTime(value, lang, zone)}
        data-testid={`u4-graph-handle-${kind}`}
        style={{ left: pct(((value - whole[0]) / length) * 100) }}
        onKeyDown={(event) => onHandleKey(kind, event)}
        onPointerDown={(event) => onDown(event, kind)}
        onPointerMove={onMove}
        onPointerUp={() => setDrag(null)}
      />
    );
  };
  return (
    <div className="u4-minimap" data-testid="u4-graph-minimap">
      <div
        ref={strip}
        className="u4-minimap-strip"
        onPointerDown={(event) => onDown(event, 'brush')}
        onPointerMove={onMove}
        onPointerUp={() => setDrag(null)}
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${DENSITY_COLUMNS} 24`}
          preserveAspectRatio="none"
          aria-label={t('u4.graph.minimap')}
          role="img"
        >
          {columns.map((count, i) =>
            count === 0 ? null : (
              <rect
                key={i}
                x={i + 0.1}
                width={0.8}
                y={24 - (count / most) * 22}
                height={(count / most) * 22}
                fill="var(--atlas-g-neutral)"
              />
            ),
          )}
          <rect
            data-testid="u4-graph-minimap-window"
            x={((range[0] - whole[0]) / length) * DENSITY_COLUMNS}
            width={Math.max(0.5, (lengthOf(range) / length) * DENSITY_COLUMNS)}
            y={0.5}
            height={23}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.6}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {handle('start')}
        {handle('end')}
      </div>
    </div>
  );
}
