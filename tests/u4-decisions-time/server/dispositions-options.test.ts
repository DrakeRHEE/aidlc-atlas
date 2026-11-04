// Finding dispositions (BR26.9, NFR6.34, NFR6.40) and the options split (BR26.4).
import { describe, expect, it } from 'vitest';
import { dispositionKind } from '../../../src/shared/contracts/index.ts';
import { buildTimeline } from '../../../src/server/u4-decisions-time/timeline/build.ts';
import { parseDispositions } from '../../../src/server/u4-decisions-time/timeline/dispositions.ts';
import { parseOptions } from '../../../src/server/u4-decisions-time/timeline/options.ts';
import { KIM, peopleTable, readFixture, sampleIntent } from '../fixtures/timeline-builder.ts';

const CLONE = 'c0ffee000001-0000feed0004';

async function dispositionTimeline() {
  const intent = await sampleIntent({ audit: { [CLONE]: readFixture('dispositions.md') } });
  return buildTimeline(intent, peopleTable({ [CLONE]: KIM }));
}

describe('finding dispositions (BR26.9)', () => {
  it('keeps the four real statuses and an unknown one as recorded, with their display groups', async () => {
    const timeline = await dispositionTimeline();
    const d = timeline.events.find((e) => e.letter === 'D' && e.stage === 'domain-design')!;
    expect(d.findingDispositions.map((x) => [x.findingId, x.status, x.severity])).toEqual([
      ['R-01', 'Accepted risk', 'Major'],
      ['R-02', 'Fix requested', 'Minor'],
      ['R-03', 'Changed after review', 'Minor'],
      ['R-04', 'Approved autonomously', 'Info'],
      ['R-05', 'Parked for later', 'Minor'],
    ]);
    expect(d.findingDispositions.map((x) => dispositionKind(x.status))).toEqual([
      'accepted-risk',
      'fix-requested',
      'changed-after-review',
      'approved-autonomously',
      null,
    ]);
    expect(d.findingDispositions[0]?.artifact).toContain('domain-design/components.md');
  });

  it('reads the demo format with its note', async () => {
    const timeline = await dispositionTimeline();
    const d = timeline.events.find((e) => e.letter === 'D' && e.stage === 'units-generation')!;
    expect(d.findingDispositions).toEqual([
      {
        findingId: 'R-01',
        status: 'accepted-risk',
        severity: null,
        artifact: null,
        note: '(sample) handled in the next stage',
      },
    ]);
    expect(dispositionKind('accepted-risk')).toBe('accepted-risk');
  });

  it('keeps the approval and its raw text, without a D point, when the JSON is broken (NFR6.34)', async () => {
    const timeline = await dispositionTimeline();
    const approval = timeline.events.find(
      (e) => e.kind === 'approved' && e.stage === 'contract-design',
    )!;
    expect(approval.letter).toBe('A');
    expect(approval.dispositionsRaw).toBe('{"version":1,"dispositions":[{"id":"R-01",');
    expect(approval.findingDispositions).toEqual([]);
    expect(timeline.events.some((e) => e.letter === 'D' && e.stage === 'contract-design')).toBe(
      false,
    );
    expect(timeline.meta.brokenDispositions).toBe(1);
    expect(parseDispositions('{"version":1}')).toEqual({ ok: false });
    expect(parseDispositions(undefined)).toBeNull();
  });

  it("draws one D point per approval carrying every item ('D n')", async () => {
    const timeline = await dispositionTimeline();
    const approvals = timeline.events.filter((e) => e.kind === 'approved');
    const points = timeline.events.filter((e) => e.letter === 'D');
    expect(approvals).toHaveLength(3);
    expect(points.map((p) => [p.eventId.endsWith(':D'), p.findingDispositions.length])).toEqual([
      [true, 5],
      [true, 1],
    ]);
    // The D point sits right after its approval, at the same time and with the same decider.
    const first = approvals[0]!;
    expect(points[0]).toMatchObject({
      eventId: `${first.eventId}:D`,
      occurredAt: first.occurredAt,
      personKey: first.personKey,
    });
  });
});

describe('options split (BR26.4)', () => {
  it('reads a JSON list first and splits other text at commas', () => {
    expect(parseOptions('["Guide me","I\'ll edit the file","Chat"]')).toEqual([
      'Guide me',
      "I'll edit the file",
      'Chat',
    ]);
    expect(parseOptions('["A", 1, "B"]')).toEqual(['A', 'B']);
    expect(parseOptions("Guide me,I'll edit the file,Chat")).toEqual([
      'Guide me',
      "I'll edit the file",
      'Chat',
    ]);
    expect(parseOptions('[not json')).toEqual(['[not json']);
    expect(parseOptions(undefined)).toEqual([]);
    expect(parseOptions('  ')).toEqual([]);
  });

  it('keeps the text whole when a piece is empty or a sentence choice holds a comma', () => {
    expect(parseOptions('Yes, keep it,No')).toEqual(['Yes, keep it,No']);
    expect(parseOptions('A,,B')).toEqual(['A,,B']);
    expect(parseOptions('A,B,')).toEqual(['A,B,']);
    expect(parseOptions('Only one')).toEqual(['Only one']);
  });
});
