// Elapsed and wait of one decision point: the decider's work segment ending at the decision
// and the wait it closed (BR28.1, BR28.2), used by the point detail and the table view.
import type { DecisionEvent } from '../../../shared/contracts/index.ts';
import { toHours, toMs, type Segment } from '../../../shared/time-rules/index.ts';

export interface PointTimes {
  readonly workHours: number;
  readonly waitHours: number;
}

export function pointTimes(event: DecisionEvent, segments: readonly Segment[]): PointTimes {
  const at = toMs(event.occurredAt);
  let work = 0;
  let wait = 0;
  for (const s of segments) {
    if (s.personKey !== event.personKey || s.stageRunId !== event.stageRunId) continue;
    const start = toMs(s.start);
    const end = toMs(s.end);
    if (s.type === 'wait' && end === at) wait += end - start;
    if (s.type === 'work' && start < at && end <= at && end >= at - 1) work += end - start;
  }
  // A decision whose work was cut by its wait ends at the wait start.
  if (work === 0) {
    for (const s of segments) {
      if (s.personKey !== event.personKey || s.stageRunId !== event.stageRunId || s.type !== 'work')
        continue;
      const end = toMs(s.end);
      if (end <= at) work = Math.max(work, end - toMs(s.start));
    }
  }
  return { workHours: toHours(work), waitHours: toHours(wait) };
}
