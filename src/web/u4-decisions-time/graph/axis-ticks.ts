// U40 graph axis ticks (BR404.1; NFR3.406, NFR9.401): the decision graph's time axis keeps only
// its three middle ticks - a quarter, a half and three quarters of the visible range - so no
// date sits on the name column's edge or the drawing's right end. Pure; no DOM measuring.
//   label - a range of 48 hours or more: the date only ("11-07"); a shorter range inside one
//           day: the time only ("14:30"); a shorter range across a date change: date and time
//           ("11-07 02:00"). Dates and times are this browser's wall clock (the zone given).
//   title - the whole date and time in the app language, for the SVG <title> of each tick.
//   overlap - the boxes are estimated with the stage labels' character widths
//           (label-visibility.ts); when two neighbours would touch (with the labels' gap), or a
//           box would cross the start or the end of the drawing, only the half tick stays.
import { formatDateTime, type VisualLang } from '../../app-shell/visual/format.ts';
import { LABEL_GAP, labelWidth } from './label-visibility.ts';

/** The axis tick font size (the small type step, DecisionGraph's SMALL_TEXT_PX). */
export const TICK_FONT_SIZE = 12;
/** From this visible span on, a tick shows the date only. */
export const DATE_ONLY_MS = 48 * 3_600_000;
const FRACTIONS = [0.25, 0.5, 0.75] as const;

export interface AxisTick {
  /** Drawing x of the tick. */
  readonly x: number;
  /** The visible text. */
  readonly label: string;
  /** The whole date and time (the tick's SVG title). */
  readonly title: string;
}

interface WallClock {
  readonly date: string;
  readonly time: string;
}

function wallClock(ms: number, zone: string): WallClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(ms);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '';
  return { date: `${part('month')}-${part('day')}`, time: `${part('hour')}:${part('minute')}` };
}

/**
 * The middle ticks of the visible range [a, b]; `x` maps a time to its drawing x (the layout's
 * scale), so x(a) and x(b) are the drawing's start and end.
 */
export function axisTicks(
  a: number,
  b: number,
  x: (t: number) => number,
  lang: VisualLang,
  zone: string,
): AxisTick[] {
  const span = Math.max(0, b - a);
  const crossesDate = wallClock(a, zone).date !== wallClock(b, zone).date;
  const ticks = FRACTIONS.map((f) => {
    const t = a + span * f;
    const clock = wallClock(t, zone);
    const label =
      span >= DATE_ONLY_MS ? clock.date : crossesDate ? `${clock.date} ${clock.time}` : clock.time;
    return { x: x(t), label, title: formatDateTime(t, lang, zone) };
  });
  return overlaps(ticks, x(a), x(b)) ? [ticks[1]!] : ticks;
}

/** True when a tick box touches its neighbour or leaves the drawing [start, end]. */
function overlaps(ticks: readonly AxisTick[], start: number, end: number): boolean {
  const half = (tick: AxisTick) => labelWidth(tick.label, TICK_FONT_SIZE) / 2;
  return ticks.some((tick, i) => {
    if (tick.x - half(tick) < start || tick.x + half(tick) > end) return true;
    const next = ticks[i + 1];
    return next !== undefined && tick.x + half(tick) + LABEL_GAP > next.x - half(next);
  });
}
