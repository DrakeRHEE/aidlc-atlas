// U38 gauge cell text (BR384.5; FR6.5, SG-27; frontend-components.md section 7): the one-line
// text "n/m · p%" of a table gauge cell and its meter values. The percent is round(n/m x 100),
// the same value the trace list's earlier Cloudscape ProgressBar showed; a zero denominator has
// no percent, so the cell shows EMPTY_CELL and no bar. Pure: no React, no clock, no I/O.
import { EMPTY_CELL } from './table-cells.ts';

/** The meter values of one gauge cell (role="meter"), or null without a denominator. */
export interface GaugeAria {
  readonly now: number;
  readonly min: 0;
  readonly max: 100;
  /** The same text the cell shows ("26/27 · 96%"). */
  readonly text: string;
}

/** True when n / m can be drawn: both finite, m > 0 and n >= 0. */
function drawable(n: number, m: number): boolean {
  return Number.isFinite(n) && Number.isFinite(m) && m > 0 && n >= 0;
}

/** round(n / m x 100), the ProgressBar value of U9/U20; 0 when it cannot be drawn. */
export function gaugePercent(n: number, m: number): number {
  return drawable(n, m) ? Math.round((n / m) * 100) : 0;
}

/** BR384.5: "n/m · p%"; EMPTY_CELL when the denominator is 0 (or a value is not a count). */
export function gaugeText(n: number, m: number): string {
  if (!drawable(n, m)) return EMPTY_CELL;
  return `${n}/${m} · ${gaugePercent(n, m)}%`;
}

/** The meter values of the cell; null when there is no bar to draw (denominator 0). */
export function gaugeAria(n: number, m: number): GaugeAria | null {
  if (!drawable(n, m)) return null;
  return { now: gaugePercent(n, m), min: 0, max: 100, text: gaugeText(n, m) };
}
