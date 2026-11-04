// Design-limit input for the U8 scale tests (performance-requirements.md "설계 한계 규모"):
// 20 organizations, 200 projects, 2,000 intents, 40,000 stage runs (20 per intent), 100,000
// decision points (50 per intent), 5,000 learned rule lines and 200,000 plugin cell lines.
// Built in memory with a fixed seed, never written to disk or committed; every text is made
// up. The snapshot is a real Snapshot (U3 builders); stage runs and points come from a U4
// door double that builds each intent's timeline on first use (as IndexSlot.timeline does).
// `scale` multiplies the intent and rule counts (2 = the 2N run of the linearity test).
import type { DecisionEvent, RuleLine, StageRun } from '../../../src/shared/contracts/index.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import type { ProjectListing } from '../../../src/server/u3-hierarchy-people/directory.ts';
import type { JudgementLines } from '../../../src/server/u8-reports-analytics/calc/org-comparison.ts';
import type { CostCents } from '../../../src/server/u8-reports-analytics/calc/summary.ts';
import type { TimelineRead } from '../../../src/server/u8-reports-analytics/index.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import {
  auditAt,
  event,
  intentRecord,
  run,
  snapshotOf,
  spaceRecord,
  workspace,
} from './u8-setup.ts';

export const DESIGN_LIMIT = {
  orgs: 20,
  projects: 200,
  intentsPerProject: 10,
  runsPerIntent: 20,
  pointsPerIntent: 50,
  rulesPerProject: 25,
  pluginEntries: 100,
  harnessLines: 10,
} as const;

const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const HOUR = 3_600_000;
const BASE = Date.parse('2026-01-05T00:00:00Z');
const STAGES = [
  'intent-capture',
  'requirements-analysis',
  'user-stories',
  'functional-design',
  'code-generation',
];
const iso = (t: number): string => new Date(t).toISOString();

export interface SyntheticWorld {
  readonly snapshot: Snapshot;
  readonly projects: readonly ProjectListing[];
  readonly judgement: JudgementLines;
  readonly cost: CostCents;
  timelineOf(intentKey: string): TimelineRead;
  readonly intents: number;
}

function timelineFor(intentKey: string, index: number): TimelineRead {
  const random = makeRandom(1000 + index);
  const start = BASE + (index % 300) * 24 * HOUR;
  const runs: StageRun[] = [];
  const events: DecisionEvent[] = [];
  for (let r = 0; r < DESIGN_LIMIT.runsPerIntent; r += 1) {
    const s = start + r * 6 * HOUR;
    const waitStart = s + 4 * HOUR;
    const waitEnd = waitStart + Math.floor(random() * 2 * HOUR);
    const id = `${intentKey}#r${r}`;
    runs.push(
      run({
        stageRunId: id,
        intentKey,
        stage: STAGES[r % STAGES.length]!,
        startedAt: iso(s),
        completedAt: iso(waitEnd),
        outcome: 'approved',
        waitIntervals: [{ start: iso(waitStart), end: iso(waitEnd), closedBy: `${id}:A` }],
      }),
    );
  }
  for (let p = 0; p < DESIGN_LIMIT.pointsPerIntent; p += 1) {
    const r = p % DESIGN_LIMIT.runsPerIntent;
    const at = iso(start + r * 6 * HOUR + 3 * HOUR + p * 1000);
    const kind = p % 10 === 0 ? 'review' : p % 10 === 1 ? 'approved' : 'answer';
    events.push(
      event({
        eventId: `${intentKey}#e${p}`,
        intentKey,
        occurredAt: at,
        stage: STAGES[r % STAGES.length]!,
        stageRunId: `${intentKey}#r${r}`,
        kind,
        letter: kind === 'review' ? 'RV' : kind === 'approved' ? 'A' : 'a',
        verdict: kind === 'review' ? (random() < 0.3 ? 'NOT-READY' : 'READY') : null,
        findingDispositions:
          kind === 'approved'
            ? [
                {
                  findingId: 'R-01',
                  status: 'accepted-risk',
                  severity: 'Major',
                  artifact: null,
                  note: null,
                },
              ]
            : [],
      }),
    );
  }
  return { runs, events };
}

function rulesFor(p: number, count: number): RuleLine[] {
  return Array.from({ length: count }, (_, k) => ({
    file: 'project' as const,
    phase: null,
    heading: 'Corrections',
    text: `ALWAYS synthetic rule ${(p * 7 + k) % 900}`,
    learnedAt: `2026-0${1 + (k % 9)}-1${k % 10}`,
  }));
}

/** The design-limit world (scale 1) or a multiple of it. */
export function syntheticWorld(scale = 1, seed = 20261104): SyntheticWorld {
  const projectsCount = DESIGN_LIMIT.projects * scale;
  const workspaces = [];
  const projects: ProjectListing[] = [];
  const indexOf = new Map<string, number>();
  let n = 0;
  for (let p = 0; p < projectsCount; p += 1) {
    const owner = `owner-${pad(p % DESIGN_LIMIT.orgs, 2)}`;
    const name = `repo-${pad(p, 4)}`;
    const projectKey = `github.com/${owner}/${name}`;
    const records: IntentRecord[] = [];
    for (let i = 0; i < DESIGN_LIMIT.intentsPerProject; i += 1) {
      const slug = `synth-${pad(i, 2)}`;
      const start = BASE + (n % 300) * 24 * HOUR;
      records.push(
        intentRecord({
          slug,
          dirName: `260105-${slug}`,
          status: i % 3 === 0 ? 'complete' : 'in-flight',
          startedAt: iso(start),
          auditEntries: [auditAt(iso(start), 1), auditAt(iso(start + 100 * HOUR), 2)],
        }),
      );
      indexOf.set(`${projectKey}/default/260105-${slug}`, n);
      n += 1;
    }
    workspaces.push(
      workspace({
        sourceId: `local:synth-${pad(p, 4)}`,
        remote: `https://${projectKey}`,
        spaces: [
          { ...spaceRecord('default', records), rules: rulesFor(p, DESIGN_LIMIT.rulesPerProject) },
        ],
      }),
    );
    projects.push({
      projectKey,
      label: name,
      orgKey: `github.com/${owner}`,
      orgName: owner,
      sources: [{ sourceId: `local:synth-${pad(p, 4)}`, kind: 'local' }],
    });
  }
  const snapshot = snapshotOf(workspaces, {
    snapshotId: `synth-u8-${seed}-${scale}`,
    dataMode: 'real',
  });
  const width = DESIGN_LIMIT.harnessLines;
  const perProject = width * DESIGN_LIMIT.pluginEntries;
  const states = new Uint8Array(projectsCount * perProject);
  const random = makeRandom(seed);
  for (let i = 0; i < states.length; i += 1) states[i] = Math.floor(random() * 5);
  const judgement: JudgementLines = {
    entries: Array.from({ length: DESIGN_LIMIT.pluginEntries }, (_, e) => e),
    projects: new Map(
      projects.map((p, i) => [
        p.projectKey,
        { lines: Array.from({ length: width }, (_, l) => l), base: i * perProject },
      ]),
    ),
    states,
  };
  const cost: CostCents = {
    totalCents: 123_456,
    excludedIntentCount: 3,
    hasCostEver: true,
    rows: [...new Set(projects.map((p) => p.orgKey))].map((key) => ({
      key,
      cents: 1000,
      excludedIntentCount: 0,
    })),
  };
  return {
    snapshot,
    projects,
    judgement,
    cost,
    intents: n,
    timelineOf: (key) => timelineFor(key, indexOf.get(key) ?? 0),
  };
}
