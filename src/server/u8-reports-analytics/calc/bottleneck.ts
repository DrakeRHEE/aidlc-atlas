// Bottleneck analysis (BR64.1, BR64.2, FR16.1). Every wait comes from C12 waitEntries (clamped
// to its run, merged like runWaits, with the recorded open state and closer kept):
//   - closed by a decision and ended in the period: in the average (whole length, not clipped);
//   - open, or ended at or after the period end, and started before it: still waiting;
//   - closed without a decision and ended in the period: counted apart, not in the average.
// Change requests are the GATE_REJECTED points in the period. Stage rows group by stage slug
// (Construction unit runs fall into their stage), organization rows by the U3 organization.
import type { BottleneckAnalytics, BottleneckRow } from '../../../shared/contracts/index.ts';
import { toHours, waitEntries } from '../../../shared/time-rules/index.ts';
import { byCodeUnit, inPeriod, msOf, type CalcIntent, type CalcOrg } from './inputs.ts';

export interface BottleneckInput {
  readonly intents: readonly CalcIntent[];
  readonly orgs: readonly CalcOrg[];
  /** -Infinity / Infinity without a period (all time). */
  readonly startMs: number;
  readonly endMs: number;
  readonly now: number;
}

interface Counter {
  closed: number;
  closedMs: number;
  open: number;
  other: number;
  changes: number;
}

const counter = (): Counter => ({ closed: 0, closedMs: 0, open: 0, other: 0, changes: 0 });

function counterIn(map: Map<string, Counter>, key: string): Counter {
  let c = map.get(key);
  if (!c) {
    c = counter();
    map.set(key, c);
  }
  return c;
}

/** BR64.2: average wait (null last), then change requests, then label (code units). */
export function compareBottleneck(a: BottleneckRow, b: BottleneckRow): number {
  if (a.avgWaitHours !== b.avgWaitHours) {
    if (a.avgWaitHours === null) return 1;
    if (b.avgWaitHours === null) return -1;
    return b.avgWaitHours - a.avgWaitHours;
  }
  if (a.changeRequests !== b.changeRequests) return b.changeRequests - a.changeRequests;
  return byCodeUnit(a.label, b.label) || byCodeUnit(a.key, b.key);
}

function rowsOf(
  group: BottleneckRow['group'],
  map: ReadonlyMap<string, Counter>,
  labelOf: (key: string) => string,
): BottleneckRow[] {
  const rows: BottleneckRow[] = [];
  for (const [key, c] of map) {
    // BR64.2: a row with nothing closed, nothing waiting and no change request is left out.
    if (c.closed === 0 && c.open === 0 && c.changes === 0) continue;
    rows.push({
      group,
      key,
      label: labelOf(key),
      closedWaits: c.closed,
      avgWaitHours: c.closed > 0 ? toHours(c.closedMs) / c.closed : null,
      openWaits: c.open,
      otherClosedWaits: c.other,
      changeRequests: c.changes,
    });
  }
  return rows.sort(compareBottleneck);
}

/** One pass over the runs' waits and the change-request points. */
export function analyzeBottleneck(input: BottleneckInput): BottleneckAnalytics {
  const { startMs, endMs, now } = input;
  const byStage = new Map<string, Counter>();
  const byOrg = new Map<string, Counter>();
  for (const intent of input.intents) {
    for (const run of intent.runs) {
      if (run.outcome === 'skipped') continue;
      for (const w of waitEntries(run, now)) {
        const decided = !w.open && w.closedBy !== null;
        let field: 'closed' | 'open' | 'other' | null = null;
        if ((w.open || w.end >= endMs) && w.start < endMs) field = 'open';
        else if (decided && inPeriod(w.end, startMs, endMs)) field = 'closed';
        else if (!w.open && w.closedBy === null && inPeriod(w.end, startMs, endMs)) field = 'other';
        if (field === null) continue;
        for (const c of [counterIn(byStage, run.stage), counterIn(byOrg, intent.orgKey)]) {
          c[field] += 1;
          if (field === 'closed') c.closedMs += w.end - w.start;
        }
      }
    }
    for (const e of intent.events) {
      if (e.kind !== 'changes-requested' || !inPeriod(msOf(e.occurredAt), startMs, endMs)) continue;
      counterIn(byStage, e.stage).changes += 1;
      counterIn(byOrg, intent.orgKey).changes += 1;
    }
  }
  const orgNames = new Map(input.orgs.map((o) => [o.orgKey, o.orgName]));
  return {
    byStage: rowsOf('stage', byStage, (key) => key),
    byOrg: rowsOf('org', byOrg, (key) => orgNames.get(key) ?? key),
  };
}
