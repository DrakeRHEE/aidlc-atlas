// Stage runs (BR27.1-BR27.3, NFR6.36) on the real-shape fixtures.
import { describe, expect, it } from 'vitest';
import type { StageRun } from '../../../src/shared/contracts/index.ts';
import { intentTotal } from '../../../src/shared/time-rules/index.ts';
import { buildTimeline } from '../../../src/server/u4-decisions-time/timeline/build.ts';
import { auditFile } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import {
  hoursBetween,
  KIM,
  peopleTable,
  readFixture,
  row,
  sampleIntent,
  type SampleSpec,
} from '../fixtures/timeline-builder.ts';

const CLONE = 'c0ffee000001-0000feed0002';
const people = peopleTable({ [CLONE]: KIM });

async function timelineOf(text: string, spec: Partial<SampleSpec> = {}) {
  return buildTimeline(await sampleIntent({ ...spec, audit: { [CLONE]: text } }), people);
}

const shape = (r: StageRun) => [r.stage, r.unit, r.startedAt, r.completedAt, r.outcome];
const z = (time: string) => `${time.replace('Z', '')}.000Z`;

describe('stage runs (BR27)', () => {
  it('makes a second run when a stage starts again (BR27.1)', async () => {
    const at = (h: string) => `2026-05-08T${h}:00Z`;
    const text = auditFile([
      { event: 'STAGE_STARTED', stage: 'requirements-analysis', timestamp: at('00:00') },
      { event: 'STAGE_AWAITING_APPROVAL', stage: 'requirements-analysis', timestamp: at('01:00') },
      { event: 'GATE_APPROVED', stage: 'requirements-analysis', timestamp: at('01:30') },
      { event: 'STAGE_STARTED', stage: 'user-stories', timestamp: at('02:00') },
      { event: 'STAGE_STARTED', stage: 'requirements-analysis', timestamp: at('03:00') },
      { event: 'GATE_APPROVED', stage: 'requirements-analysis', timestamp: at('04:00') },
    ]);
    const timeline = await timelineOf(text);
    const ra = timeline.runs.filter((r) => r.stage === 'requirements-analysis');
    expect(ra.map(shape)).toEqual([
      ['requirements-analysis', null, z(at('00:00')), z(at('01:30')), 'approved'],
      ['requirements-analysis', null, z(at('03:00')), z(at('04:00')), 'approved'],
    ]);
    expect(new Set(timeline.runs.map((r) => r.stageRunId)).size).toBe(timeline.runs.length);
    // The user-stories run is closed where the stage came back, and is not approved.
    expect(timeline.runs.find((r) => r.stage === 'user-stories')).toMatchObject({
      completedAt: z(at('03:00')),
      outcome: 'in-progress',
    });
  });

  it('opens a wait, revises on a change request, waits again and completes on approval (BR27.1)', async () => {
    const timeline = await timelineOf(readFixture('per-question-summary.md'));
    const run = timeline.runs.find((r) => r.stage === 'user-stories')!;
    const rejection = timeline.events.find((e) => e.kind === 'changes-requested')!;
    const approval = timeline.events.find((e) => e.kind === 'approved')!;
    expect(run.waitIntervals).toEqual([
      {
        start: '2026-05-02T03:00:00.000Z',
        end: '2026-05-02T03:30:30.000Z',
        closedBy: rejection.eventId,
      },
      {
        start: '2026-05-02T04:00:00.000Z',
        end: '2026-05-02T04:20:20.000Z',
        closedBy: approval.eventId,
      },
    ]);
    expect(run).toMatchObject({
      outcome: 'approved',
      completedAt: '2026-05-02T04:20:20.000Z',
      awaitingApprovalAt: '2026-05-02T04:00:00.000Z',
    });
    expect(timeline.events.filter((e) => e.stageRunId === run.stageRunId).length).toBeGreaterThan(
      5,
    );
  });

  it('makes one run per Construction stage x unit and none for its STAGE_STARTED (BR27.2)', async () => {
    const timeline = await timelineOf(readFixture('construction-units.md'));
    expect(timeline.runs.map((r) => [r.stage, r.unit, r.phase])).toEqual([
      ['functional-design', 'u1-sample', 'construction'],
      ['code-generation', 'u1-sample', 'construction'],
      ['functional-design', 'u2-sample', 'construction'],
      ['code-generation', 'u2-sample', 'construction'],
    ]);
    expect(timeline.runs[0]).toMatchObject({
      startedAt: '2026-05-04T09:00:10.000Z',
      completedAt: '2026-05-04T10:00:00.000Z',
      outcome: 'approved',
    });
  });

  it('starts a unit run whose unit event was written late where the previous run ended (BR27.2)', async () => {
    const timeline = await timelineOf(readFixture('construction-units.md'));
    const codegen = timeline.runs.find(
      (r) => r.stage === 'code-generation' && r.unit === 'u1-sample',
    )!;
    // The plan approval (10:30) came before UNIT_STARTED (11:30): the run starts at 10:00.
    expect(codegen.startedAt).toBe('2026-05-04T10:00:00.000Z');
    const plan = timeline.events.find((e) => e.subkind === 'plan-approval')!;
    expect(plan.stageRunId).toBe(codegen.stageRunId);
  });

  it("puts the unit-end approval's wait on the unit's last run; an Autonomous one has none (BR27.2)", async () => {
    const timeline = await timelineOf(readFixture('construction-units.md'));
    const u1 = timeline.runs.find((r) => r.stage === 'code-generation' && r.unit === 'u1-sample')!;
    const u2 = timeline.runs.find((r) => r.stage === 'code-generation' && r.unit === 'u2-sample')!;
    const gate = timeline.events.find((e) => e.kind === 'approved' && e.subkind === 'gate')!;
    expect(u1.waitIntervals).toEqual([
      {
        start: '2026-05-04T11:30:05.000Z',
        end: '2026-05-04T11:50:10.000Z',
        closedBy: gate.eventId,
      },
    ]);
    expect(u1.completedAt).toBe('2026-05-04T11:50:10.000Z');
    expect(gate.stageRunId).toBe(u1.stageRunId);
    expect(u2).toMatchObject({ waitIntervals: [], completedAt: '2026-05-04T12:40:20.000Z' });
  });

  it('never counts Construction time twice: unit runs of one unit do not overlap (BR27.2)', async () => {
    const timeline = await timelineOf(readFixture('construction-units.md'));
    for (const unit of ['u1-sample', 'u2-sample']) {
      const own = timeline.runs.filter((r) => r.unit === unit);
      for (let i = 1; i < own.length; i += 1) {
        expect(own[i]!.startedAt >= own[i - 1]!.completedAt!).toBe(true);
      }
    }
    const expected =
      hoursBetween('2026-05-04T09:00:10Z', '2026-05-04T10:00:00Z') +
      hoursBetween('2026-05-04T10:00:00Z', '2026-05-04T11:50:10Z') +
      hoursBetween('2026-05-04T11:51:00Z', '2026-05-04T12:10:00Z') +
      hoursBetween('2026-05-04T12:10:30Z', '2026-05-04T12:40:20Z');
    expect(intentTotal(timeline.runs, Date.parse('2026-05-05T00:00:00Z')).elapsedHours).toBeCloseTo(
      expected,
      6,
    );
  });

  it('reads old records without unit events as stage runs; an open Construction run ends at the next start (BR27.2 fallback, NFR6.36)', async () => {
    const timeline = await timelineOf(readFixture('legacy-construction.md'));
    expect(timeline.runs.map(shape)).toEqual([
      [
        'functional-design',
        null,
        '2026-04-01T01:00:00.000Z',
        '2026-04-01T02:00:00.000Z',
        'approved',
      ],
      ['code-generation', null, '2026-04-01T03:00:00.000Z', '2026-04-01T05:00:00.000Z', 'approved'],
      ['build-and-test', null, '2026-04-01T05:00:00.000Z', null, 'in-progress'],
    ]);
  });

  it('keeps the state file rows (marks, SKIP) and works without any audit record (BR27.3)', async () => {
    const checklist = [
      row('intent-capture', 'x', 'ideation'),
      row('market-research', ' ', 'ideation', 'SKIP'),
      row('requirements-analysis', '-', 'inception'),
    ];
    const empty = await timelineOf('', { checklist });
    expect(empty.runs).toEqual([]);
    expect(empty.hasAudit).toBe(false);
    expect(empty.checklist).toEqual(checklist);
    const withManifest = await timelineOf(readFixture('construction-units.md'), {
      codeChanges: [{ unit: 'u1-sample', writes: 4 }],
    });
    expect(
      withManifest.runs
        .map((r) => [r.stage, r.unit, r.codeChanges])
        .filter((x) => x[0] === 'code-generation'),
    ).toEqual([
      ['code-generation', 'u1-sample', 4],
      ['code-generation', 'u2-sample', null],
    ]);
  });
});
