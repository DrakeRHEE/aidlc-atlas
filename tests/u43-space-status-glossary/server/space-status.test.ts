// U43 pure team status (rules.md BR431.1, BR432.1, BR433.1, BR434.1, BR435.3; AC10.1.1,
// AC10.1.4): the blocked count (both kinds, low only, a finished intent, a space target, another
// kind at high, never over the in-progress count), the counts as given, the first anomaly of the
// space bucket (ties by the U32 order, the same for shuffled input, an `other` intent's anomaly),
// the four order keys with empty spaces in, and the stale flag. Made-up values; the index is the
// real U32 indexOf over a list sorted by the real U32 judgement order.
import { describe, expect, it } from 'vitest';
import type { Anomaly } from '../../../src/shared/contracts/index.ts';
import { compareAnomalies } from '../../../src/server/u11-briefing/anomalies/detect.ts';
import { indexOf } from '../../../src/server/u11-briefing/anomalies/scope.ts';
import {
  blockedCount,
  spaceStatusesOf,
  type SpaceRef,
} from '../../../src/server/u11-briefing/anomalies/space-status.ts';

const A = 'github.com/demo-u43/p/alpha';
const B = 'github.com/demo-u43/p/beta';
const C = 'github.com/demo-u43/q/gamma';
const intent = (space: string, n: number) => `${space}/2611${String(n).padStart(2, '0')}-i${n}`;

let seq = 0;
function anomaly(
  kind: Anomaly['kind'],
  severity: Anomaly['severity'],
  target: Anomaly['target'],
): Anomaly {
  seq += 1;
  return {
    anomalyId: String(seq).padStart(16, '0'),
    kind,
    severity,
    target,
    evidence: [],
    detailPath: '/',
    stale: false,
  };
}
const onIntent = (key: string): Anomaly['target'] => ({ kind: 'intent', key, label: key });
const onStage = (key: string, stage = 'user-stories'): Anomaly['target'] => ({
  kind: 'stage',
  key: `${key}#${stage}`,
  label: stage,
  intentKey: key,
});
const onSpace = (key: string): Anomaly['target'] => ({ kind: 'space', key, label: 'row' });

const SPACES: SpaceRef[] = [
  { spaceKey: A, label: 'alpha', projectKey: 'github.com/demo-u43/p' },
  { spaceKey: B, label: 'beta', projectKey: 'github.com/demo-u43/p' },
  { spaceKey: C, label: 'gamma', projectKey: 'github.com/demo-u43/q' },
];

function statuses(
  list: Anomaly[],
  options: { inProgress?: string[]; stale?: string[]; spaces?: SpaceRef[] } = {},
) {
  const sorted = [...list].sort(compareAnomalies);
  const spaceOf = new Map<string, string>();
  for (const s of [A, B, C]) for (let n = 1; n <= 9; n += 1) spaceOf.set(intent(s, n), s);
  return spaceStatusesOf({
    spaces: options.spaces ?? SPACES,
    spaceCounts: new Map([
      [A, { inProgress: 3, completed: 2 }],
      [B, { inProgress: 1, completed: 0 }],
    ]),
    index: indexOf(sorted, spaceOf),
    inProgressKeys: new Set(options.inProgress ?? [intent(A, 1), intent(A, 2), intent(B, 1)]),
    staleProjects: new Set(options.stale ?? []),
  });
}
const byKey = (rows: ReturnType<typeof statuses>, key: string) =>
  rows.find((r) => r.spaceKey === key)!;

describe('U43 blocked count (BR431.1, Q1 A)', () => {
  const inProgress = new Set([intent(A, 1), intent(A, 2)]);

  it('counts an intent with both kinds once', () => {
    const bucket = [
      anomaly('decision-pending', 'medium', onStage(intent(A, 1))),
      anomaly('stage-dwell', 'high', onIntent(intent(A, 1))),
    ];
    expect(blockedCount(bucket, inProgress)).toBe(1);
  });

  it('does not count low only, a finished intent, a space target or another kind', () => {
    expect(blockedCount([anomaly('stage-dwell', 'low', onStage(intent(A, 1)))], inProgress)).toBe(
      0,
    );
    // intent(A, 3) is not in progress (complete or other).
    expect(blockedCount([anomaly('stage-dwell', 'high', onStage(intent(A, 3)))], inProgress)).toBe(
      0,
    );
    expect(blockedCount([anomaly('decision-pending', 'high', onSpace(A))], inProgress)).toBe(0);
    expect(blockedCount([anomaly('cost-spike', 'high', onIntent(intent(A, 1)))], inProgress)).toBe(
      0,
    );
    expect(blockedCount([anomaly('human-wait', 'high', onStage(intent(A, 2)))], inProgress)).toBe(
      0,
    );
  });

  it('never counts more than the in-progress intents of the space', () => {
    const rows = statuses([
      anomaly('stage-dwell', 'high', onStage(intent(A, 1))),
      anomaly('stage-dwell', 'medium', onStage(intent(A, 2), 'nfr-design')),
      anomaly('decision-pending', 'medium', onStage(intent(A, 2))),
      anomaly('stage-dwell', 'high', onStage(intent(A, 4))),
    ]);
    const alpha = byKey(rows, A);
    expect(alpha.counts.blocked).toBe(2);
    for (const r of rows) expect(r.counts.blocked).toBeLessThanOrEqual(r.counts.inProgress);
  });
});

describe('U43 counts and the first anomaly (BR432.1, BR433.1)', () => {
  it('takes the counts as given and zero for a space without intents', () => {
    const rows = statuses([]);
    expect(byKey(rows, A).counts).toEqual({ inProgress: 3, completed: 2, blocked: 0 });
    expect(byKey(rows, C).counts).toEqual({ inProgress: 0, completed: 0, blocked: 0 });
  });

  it('picks the first of the U32 order on a tie of severity (kind order, then target key)', () => {
    const dwell = anomaly('stage-dwell', 'high', onStage(intent(A, 2)));
    const pending = anomaly('decision-pending', 'high', onStage(intent(A, 1)));
    expect(byKey(statuses([pending, dwell]), A).top).toEqual(dwell);
    const later = anomaly('stage-dwell', 'high', onStage(intent(A, 2), 'z-stage'));
    const earlier = anomaly('stage-dwell', 'high', onStage(intent(A, 1), 'z-stage'));
    expect(byKey(statuses([later, earlier]), A).top).toEqual(earlier);
  });

  it('gives the same answer for any input order (AC10.1.4)', () => {
    const list = [
      anomaly('open-finding', 'medium', onIntent(intent(B, 1))),
      anomaly('cost-spike', 'medium', onIntent(intent(B, 1))),
      anomaly('trace-break', 'low', onIntent(intent(A, 1))),
      anomaly('decision-pending', 'medium', onSpace(A)),
    ];
    const once = JSON.stringify(statuses(list));
    expect(JSON.stringify(statuses([...list].reverse()))).toBe(once);
    expect(JSON.stringify(statuses([list[2]!, list[0]!, list[3]!, list[1]!]))).toBe(once);
  });

  it("keeps an anomaly of an 'other' intent as the top while nothing is blocked", () => {
    // intent(B, 2) is not in progress (status group other) but still in the anomaly list.
    const rows = statuses([anomaly('stage-dwell', 'high', onStage(intent(B, 2)))]);
    expect(byKey(rows, B).top?.target.intentKey).toBe(intent(B, 2));
    expect(byKey(rows, B).counts.blocked).toBe(0);
  });
});

describe('U43 order and stale (BR434.1, BR435.3)', () => {
  it('orders by top severity, then blocked, then label, then key - empty spaces included', () => {
    const rows = statuses([
      anomaly('stage-dwell', 'medium', onStage(intent(A, 1))),
      anomaly('stage-dwell', 'medium', onStage(intent(A, 2))),
      anomaly('stage-dwell', 'high', onStage(intent(C, 1))),
      anomaly('stage-dwell', 'medium', onStage(intent(B, 1))),
    ]);
    // gamma high first; alpha and beta medium, alpha with 2 blocked before beta with 1.
    expect(rows.map((r) => r.label)).toEqual(['gamma', 'alpha', 'beta']);
    const empty = statuses([], {
      spaces: [
        { spaceKey: `${A}-2`, label: 'same', projectKey: 'p' },
        { spaceKey: `${A}-1`, label: 'same', projectKey: 'p' },
        { spaceKey: B, label: 'Zeta', projectKey: 'p' },
        { spaceKey: C, label: 'alpha', projectKey: 'p' },
      ],
    });
    // Code unit order: 'Zeta' < 'alpha' < 'same' (upper case first), then the key.
    expect(empty.map((r) => r.spaceKey)).toEqual([B, C, `${A}-1`, `${A}-2`]);
    expect(empty.every((r) => r.top === null)).toBe(true);
    const low = statuses([anomaly('trace-break', 'low', onIntent(intent(C, 1)))]);
    expect(low.map((r) => r.label)).toEqual(['gamma', 'alpha', 'beta']);
  });

  it('marks the spaces of a stale project only', () => {
    const rows = statuses([], { stale: ['github.com/demo-u43/q'] });
    expect(byKey(rows, C).stale).toBe(true);
    expect(byKey(rows, A).stale).toBe(false);
    expect(byKey(rows, B).stale).toBe(false);
  });
});
