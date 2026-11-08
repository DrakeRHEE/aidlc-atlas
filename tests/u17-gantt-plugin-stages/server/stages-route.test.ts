// U17 the attribution through the timeline and GET /intents/{key}/stages (C35, BR129.1-BR129.4;
// AC6.1.1-AC6.1.3, AC6.2.1-AC6.2.5; NFR1.172, NFR1.177, NFR7.171, NFR7): the answer carries
// pluginAttribution on the matched runs and meta.pluginStages for the checklist-only ones,
// DECISIONS_REQUIRED_FIELDS is unchanged, /events and /outputs are unchanged, the timeline cache
// is reused, a graph that could not be read removes attribution without adding a read issue, and
// the sample graph files are not touched (SHA-256 before and after the request).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DECISIONS_REQUIRED_FIELDS,
  type HarnessRecord,
  type PluginReadIssue,
  type PluginStageNode,
  type StageRun,
} from '../../../src/shared/contracts/index.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { harness } from '../../u6-governance/fixtures/governance-builder.ts';
import {
  readFixture,
  row,
  sampleIntent,
  SPACE_KEY,
} from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import {
  indexSetup,
  u4App,
  type U4App,
  type U4Setup,
} from '../../u4-decisions-time/fixtures/u4-setup.ts';

const CLONE = 'c0ffee000001-0000feed00a1';
const DATA_DIR = join(APP_ROOT, 'demo/workspaces/studio/.claude/tools/data');
const GRAPH_FILES = ['stage-graph.json', 'harness.json'] as const;

const node = (overrides: Partial<PluginStageNode> & { slug: string }): PluginStageNode => ({
  nodeKey: `local-sample|.claude|${overrides.slug}`,
  plugin: 'prd-doc',
  name: 'PRD Document Generation',
  phase: 'operation',
  leadAgent: null,
  produces: [],
  scopes: [],
  enabled: true,
  ...overrides,
});

/** The sample workspace with a `.claude` harness record holding the given plugin records. */
function snapshotWith(
  intents: readonly IntentRecord[],
  claude: Partial<HarnessRecord> | null,
  options: { snapshotId?: string } = {},
): Snapshot {
  const harnesses = claude === null ? [] : [harness('.claude', claude)];
  return snapshotOf(
    [
      {
        ...workspace({
          sourceId: 'local-sample',
          remote: 'https://github.com/demo-sample/shop',
          spaces: [spaceRecord('default', [...intents])],
        }),
        harnesses,
      },
    ],
    { snapshotId: options.snapshotId ?? 'snap-u17', dataMode: 'real' },
  );
}

/** One intent with a run of prd-doc-generate and a planned prd-doc-review line. */
const prdIntent = () =>
  sampleIntent({
    dirName: '261103-prd-pilot',
    audit: { [CLONE]: readFixture('per-question-summary.md') },
    checklist: [
      row('user-stories', 'x', 'inception'),
      row('prd-doc-generate', 'x', 'operation'),
      row('prd-doc-review', ' ', 'operation'),
    ],
  });

/** A real-shape audit text with one finished run of the plugin stage prd-doc-generate. */
const PLUGIN_RUN_AUDIT = `# AI-DLC Audit Log

## Stage Start
**Timestamp**: 2026-11-04T08:00:00Z
**Event**: STAGE_STARTED
**Stage**: prd-doc-generate
**Agent**: aidlc-product-agent

---

## Stage Completion
**Timestamp**: 2026-11-04T09:00:00Z
**Event**: STAGE_COMPLETED
**Stage**: prd-doc-generate

---
`;

const NODES: PluginStageNode[] = [
  node({ slug: 'prd-doc-generate' }),
  node({ slug: 'prd-doc-review' }),
  node({ slug: 'ux-audit', plugin: 'review-kit', enabled: false }),
];

const apps: U4App[] = [];
const setups: U4Setup[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
  for (const s of setups.splice(0)) s.cleanup();
});

async function appWith(claude: Partial<HarnessRecord> | null) {
  const intent = await prdIntent();
  const server = await u4App(snapshotWith([intent.record], claude));
  apps.push(server);
  return { server, intentKey: intent.intentKey };
}

const stagesOf = async (server: U4App, intentKey: string) =>
  call(server.app, 'GET', `/api/v1/intents/${enc(intentKey)}/stages`);

describe('GET /intents/{key}/stages with plugin attribution (C35)', () => {
  it('sets pluginAttribution on a matched run and lists the attributable slugs in meta', async () => {
    const { server, intentKey } = await appWith({ pluginStageNodes: NODES });
    const answer = await stagesOf(server, intentKey);
    expect(answer.status).toBe(200);
    const runs = answer.body.data as StageRun[];
    // The fixture's own stage (user-stories) names no node: an ordinary stage (AC6.2.4).
    expect(runs.map((r) => r.pluginAttribution ?? null)).toEqual(runs.map(() => null));
    // meta carries only the nodes a run or a checklist line of this intent matches (NFR1.177):
    // ux-audit is in the graph but nowhere in this intent.
    expect((answer.body.meta as { pluginStages: unknown[] }).pluginStages).toEqual([
      { slug: 'prd-doc-generate', plugin: 'prd-doc', phase: 'operation', enabledNow: true },
      { slug: 'prd-doc-review', plugin: 'prd-doc', phase: 'operation', enabledNow: true },
    ]);
  });

  it('attributes the run of a plugin stage and keeps every required field (AC6.2.1, NFR7)', async () => {
    const intent = await sampleIntent({
      dirName: '261104-plugin-run',
      audit: { [CLONE]: PLUGIN_RUN_AUDIT },
      checklist: [
        row('prd-doc-generate', 'x', 'operation'),
        row('prd-doc-review', ' ', 'operation'),
      ],
    });
    const server = await u4App(snapshotWith([intent.record], { pluginStageNodes: NODES }));
    apps.push(server);
    const answer = await stagesOf(server, intent.intentKey);
    const runs = answer.body.data as StageRun[];
    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) {
      expect(
        DECISIONS_REQUIRED_FIELDS.StageRun.filter((f) => !Object.hasOwn(run, f)),
        run.stage,
      ).toEqual([]);
    }
    const attributed = runs.filter((r) => r.pluginAttribution !== undefined);
    expect(attributed.map((r) => r.stage)).toEqual(['prd-doc-generate']);
    expect(attributed[0]!.pluginAttribution).toEqual({
      slug: 'prd-doc-generate',
      plugin: 'prd-doc',
      phase: 'operation',
      enabledNow: true,
    });
    // BR129.4: the run's own phase keeps the state file's group, whatever the node says.
    expect(attributed[0]!.phase).toBe('operation');
  });

  it('keeps /events and /outputs exactly as before - no pluginStages leaks there (NFR7.171)', async () => {
    const { server, intentKey } = await appWith({ pluginStageNodes: NODES });
    const events = await call(server.app, 'GET', `/api/v1/intents/${enc(intentKey)}/events`);
    expect(events.status).toBe(200);
    const eventMeta = events.body.meta as Record<string, unknown>;
    expect(Object.hasOwn(eventMeta, 'pluginStages')).toBe(false);
    expect(eventMeta).toMatchObject({ unplacedEvents: 0 });
    const outputs = await call(server.app, 'GET', `/api/v1/intents/${enc(intentKey)}/outputs`);
    expect(Object.hasOwn(outputs.body.meta as object, 'pluginStages')).toBe(false);
  });
});

describe('BR129.1, BR129.3: no nodes means no attribution anywhere', () => {
  it('draws every row as an ordinary stage when the harness has no stage nodes', async () => {
    for (const claude of [
      null,
      {},
      { pluginStageNodes: [] },
    ] as Array<Partial<HarnessRecord> | null>) {
      const { server, intentKey } = await appWith(claude);
      const answer = await stagesOf(server, intentKey);
      expect(answer.status).toBe(200);
      expect((answer.body.meta as { pluginStages: unknown[] }).pluginStages).toEqual([]);
      for (const run of answer.body.data as StageRun[]) {
        expect(run.pluginAttribution).toBeUndefined();
      }
    }
  });

  it('leaves the read issues of an unreadable graph exactly as U15 counted them (AC6.2.5, C30)', async () => {
    const issues: PluginReadIssue[] = [
      { file: '.claude/tools/data/stage-graph.json', reason: 'graph-invalid' },
    ];
    const { server, intentKey } = await appWith({ pluginRecordIssues: issues });
    const answer = await stagesOf(server, intentKey);
    expect(answer.status).toBe(200);
    expect((answer.body.meta as { pluginStages: unknown[] }).pluginStages).toEqual([]);
    // U17 neither re-reads the file nor adds a second issue: the one record is untouched.
    const harnesses = server.store.get().workspaces[0]!.harnesses!;
    expect(harnesses[0]!.pluginRecordIssues).toEqual(issues);
    expect(harnesses[0]!.pluginRecordIssues).toHaveLength(1);
  });

  it('ignores the stage nodes of another harness folder (only .claude is consulted)', async () => {
    const intent = await prdIntent();
    const snapshot = snapshotOf(
      [
        {
          ...workspace({
            sourceId: 'local-sample',
            remote: 'https://github.com/demo-sample/shop',
            spaces: [spaceRecord('default', [intent.record])],
          }),
          harnesses: [harness('.kiro', { pluginStageNodes: NODES })],
        },
      ],
      { snapshotId: 'snap-u17-kiro', dataMode: 'real' },
    );
    const server = await u4App(snapshot);
    apps.push(server);
    const answer = await stagesOf(server, intent.intentKey);
    expect((answer.body.meta as { pluginStages: unknown[] }).pluginStages).toEqual([]);
  });
});

describe('cache and files (NFR1.172, security-design)', () => {
  it('builds the timeline once for two stages requests of the same intent', async () => {
    const intent = await prdIntent();
    const setup = await indexSetup(snapshotWith([intent.record], { pluginStageNodes: NODES }));
    setups.push(setup);
    const slot = await setup.index.view();
    const first = slot.timeline(intent.intentKey)!;
    const second = slot.timeline(intent.intentKey)!;
    expect(slot.builds).toBe(1);
    expect(second).toBe(first);
    expect(first.pluginStages.map((a) => a.slug)).toEqual(['prd-doc-generate', 'prd-doc-review']);
  });

  it('does not write or change the sample graph and harness files (SHA-256 before and after)', async () => {
    const digest = () =>
      GRAPH_FILES.map((name) =>
        createHash('sha256')
          .update(readFileSync(join(DATA_DIR, name)))
          .digest('hex'),
      );
    const before = digest();
    const { server, intentKey } = await appWith({ pluginStageNodes: NODES });
    const answer = await stagesOf(server, intentKey);
    expect(answer.status).toBe(200);
    expect(digest()).toEqual(before);
    expect(before.every((hex) => hex.length === 64)).toBe(true);
  });
});

describe('the intent key stays the sample space key', () => {
  it('reaches the intent through its own workspace', async () => {
    const intent = await prdIntent();
    expect(intent.intentKey).toBe(`${SPACE_KEY}/261103-prd-pilot`);
  });
});
