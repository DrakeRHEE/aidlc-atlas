// U13 calculation inputs moved to calc/inputs.ts (reliability-design.md section 4, NFR7.41):
// intentsOf and auditTimesOf give the values the earlier ReportsAnalytics methods gave, and the
// AuditTimeSlot keys its cache by the Snapshot object. Made-up records.
import { describe, expect, it } from 'vitest';
import {
  AuditTimeSlot,
  auditTimesOf,
  intentsOf,
  organizationsOf,
  type TimelineSource,
} from '../../../src/server/u8-reports-analytics/calc/inputs.ts';
import {
  ALPHA_LISTING,
  alphaSnapshot,
  approvedRun,
  auditAt,
  humanApproval,
  intentRecord,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';

const KEY_ONE = 'github.com/demo-real/alpha/default/261001-one';
const KEY_TWO = 'github.com/demo-real/alpha/default/261002-two';

function world(snapshotId = 'snap-u13', secondAt = '2026-10-02T09:00:00Z') {
  return alphaSnapshot(
    [
      intentRecord({
        slug: 'one',
        dirName: '261001-one',
        status: 'complete',
        // Out of order on purpose; one unreadable timestamp is dropped.
        auditEntries: [
          auditAt('2026-10-01T12:00:00Z', 1),
          auditAt('2026-10-01T08:00:00Z', 2),
          auditAt('not a time', 3),
        ],
      }),
      intentRecord({
        slug: 'two',
        dirName: '261002-two',
        status: 'in-flight',
        auditEntries: [auditAt(secondAt, 1)],
      }),
    ],
    { snapshotId },
  );
}

const ms = (iso: string): number => Date.parse(iso);

describe('U13 calc/inputs.ts', () => {
  it('builds the same CalcIntent list as before: status, timeline, organization, audit times', () => {
    const snapshot = world();
    const run = approvedRun('r1', '2026-10-01T08:00:00Z', '2026-10-01T12:00:00Z');
    const point = humanApproval('e1', '2026-10-01T12:00:00Z');
    const slot: TimelineSource = {
      snapshotId: snapshot.snapshotId,
      timeline: (key) => (key === KEY_ONE ? { runs: [run], events: [point] } : null),
    };
    const { orgs, orgOfProject } = organizationsOf([ALPHA_LISTING]);
    expect(orgs).toEqual([{ orgKey: 'github.com/demo-real', orgName: 'demo-real' }]);
    const intents = intentsOf(snapshot, slot, orgOfProject, auditTimesOf(snapshot));
    expect(intents.map((i) => ({ ...i, auditTimes: [...i.auditTimes] }))).toEqual([
      {
        intentKey: KEY_ONE,
        projectKey: 'github.com/demo-real/alpha',
        orgKey: 'github.com/demo-real',
        status: 'complete',
        runs: [run],
        events: [point],
        auditTimes: [ms('2026-10-01T08:00:00Z'), ms('2026-10-01T12:00:00Z')],
      },
      {
        intentKey: KEY_TWO,
        projectKey: 'github.com/demo-real/alpha',
        orgKey: 'github.com/demo-real',
        status: 'in-flight',
        runs: [],
        events: [],
        auditTimes: [ms('2026-10-02T09:00:00Z')],
      },
    ]);
    // Without a U4 slot or a known project: no runs and the unassigned organization.
    const bare = intentsOf(snapshot, null, new Map(), new Map());
    expect(bare.map((i) => [i.orgKey, i.runs.length, i.auditTimes.length])).toEqual([
      ['unassigned', 0, 0],
      ['unassigned', 0, 0],
    ]);
  });

  it('keeps the audit times of each intent as an ascending Float64Array', () => {
    const times = auditTimesOf(world());
    const one = times.get(KEY_ONE)!;
    expect(one).toBeInstanceOf(Float64Array);
    expect([...one]).toEqual([ms('2026-10-01T08:00:00Z'), ms('2026-10-01T12:00:00Z')]);
    expect([...times.keys()]).toEqual([KEY_ONE, KEY_TWO]);
  });

  it('reuses one computation per snapshot object', () => {
    const slot = new AuditTimeSlot();
    const snapshot = world();
    const first = slot.get(snapshot);
    expect(slot.get(snapshot)).toBe(first);
    expect(slot.builds).toBe(1);
  });

  it('never mixes two snapshots that share a snapshotId but differ in content', () => {
    const slot = new AuditTimeSlot();
    const a = world('same-id', '2026-10-02T09:00:00Z');
    const b = world('same-id', '2026-10-03T09:00:00Z');
    expect([...slot.get(a).get(KEY_TWO)!]).toEqual([ms('2026-10-02T09:00:00Z')]);
    expect([...slot.get(b).get(KEY_TWO)!]).toEqual([ms('2026-10-03T09:00:00Z')]);
    expect(slot.builds).toBe(2);
  });
});
