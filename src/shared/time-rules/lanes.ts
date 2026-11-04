// BR28.3 lane label values: a person's work + wait, summed before rounding.
import { spanMs, toHours, toMs } from './format.ts';
import type { Segment } from './segments.ts';

export interface LaneSummary {
  readonly personKey: string;
  readonly workHours: number;
  readonly waitHours: number;
  /** work + wait ('경과' of the lane label). */
  readonly elapsedHours: number;
}

/** C12 laneSummary(segments): one summary per personKey, in first-segment order. */
export function laneSummary(segments: readonly Segment[]): LaneSummary[] {
  const sums = new Map<string, { work: number; wait: number }>();
  for (const segment of segments) {
    const length = spanMs(toMs(segment.start), toMs(segment.end));
    const sum = sums.get(segment.personKey) ?? { work: 0, wait: 0 };
    if (segment.type === 'work') sum.work += length;
    else sum.wait += length;
    sums.set(segment.personKey, sum);
  }
  return [...sums.entries()].map(([personKey, sum]) => ({
    personKey,
    workHours: toHours(sum.work),
    waitHours: toHours(sum.wait),
    elapsedHours: toHours(sum.work + sum.wait),
  }));
}

/** The summary of one lane; zeros when the person has no segment. */
export function laneSummaryOf(segments: readonly Segment[], personKey: string): LaneSummary {
  return (
    laneSummary(segments.filter((s) => s.personKey === personKey))[0] ?? {
      personKey,
      workHours: 0,
      waitHours: 0,
      elapsedHours: 0,
    }
  );
}
