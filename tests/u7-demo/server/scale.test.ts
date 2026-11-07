// U7 demo scale (AC1.4.1, AC1.4.2, BR54.1, BR54.2, BR54.4, NFR6.60): the sample workspaces
// read with the real reader, plus a temporary app root standing in for this repository (fake
// origin https://github.com/demo-self/atlas-app). The test environment runs with
// ATLAS_DEMO_SELF=off, so the self source is put together here as the app would.
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import type { SourceInput } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { listDemoSources } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { createU4 } from '../../../src/server/u4-decisions-time/register.ts';
import { APP_ROOT, DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { u3App, type U3App } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  makeSelfRoot,
  SELF_ORG_KEY,
  SELF_PROJECT_KEY,
  type SelfRoot,
} from '../fixtures/self-root.ts';

const BILLING = 'github.com/demo-platform/billing';
const ORDERS = 'github.com/demo-platform/orders';

const cleanups: Array<() => void | Promise<void>> = [];
afterEach(async () => {
  for (const c of cleanups.splice(0)) await c();
});

function selfRoot(options: { origin?: boolean } = {}): SelfRoot {
  const root = makeSelfRoot(options);
  cleanups.push(root.cleanup);
  return root;
}

/** The app's sample mode sources: the four sample workspaces, then the app root itself. */
async function sampleSources(appRoot: string | null): Promise<SourceInput[]> {
  const sample = await listDemoSources(APP_ROOT, { includeSelf: false });
  if (appRoot === null) return sample;
  const self = await listDemoSources(appRoot, { includeSelf: true });
  return [...sample, ...self];
}

async function snapshotOf(sources: readonly SourceInput[], dataMode: DataMode = 'demo') {
  return (await loadSnapshot(sources, { dataMode, snapshotId: `scale-${dataMode}` })).snapshot;
}

const named = (snapshot: Snapshot) => snapshot.orgs.filter((o) => !o.isUnassigned);
const unassignedProjects = (snapshot: Snapshot) =>
  snapshot.orgs.find((o) => o.isUnassigned)?.projectCount ?? 0;

async function app(snapshot: Snapshot): Promise<U3App> {
  const made = await u3App({ snapshot });
  cleanups.push(made.cleanup);
  return made;
}

describe('U7 demo scale', () => {
  // U15 (BR114.1): the studio sample workspace adds a sixth project (demo-platform).
  it('shows 3 organizations plus unassigned, 6 projects and the Claude Code and Kiro harnesses (AC1.4.1)', async () => {
    const root = selfRoot();
    const snapshot = await snapshotOf(await sampleSources(root.root));
    expect(named(snapshot).map((o) => o.orgKey)).toEqual([
      'github.com/demo-data',
      'github.com/demo-platform',
      SELF_ORG_KEY,
    ]);
    expect(unassignedProjects(snapshot)).toBe(1);
    expect(snapshot.projects).toHaveLength(6);
    expect(snapshot.projects.map((p) => p.projectKey)).toEqual(
      expect.arrayContaining([BILLING, ORDERS, SELF_PROJECT_KEY]),
    );
    const harnesses = new Set(snapshot.projects.flatMap((p) => p.harnesses));
    harnesses.delete('unknown');
    expect([...harnesses].sort()).toEqual(['claude', 'kiro']);
    expect(snapshot.index.projectByKey[BILLING]?.harnesses).toEqual(['kiro']);
    expect(snapshot.failedSources).toEqual([]);
  });

  it('has an unconfirmed participant (billing) and an intent with a change request and finding dispositions (AC1.4.1)', async () => {
    const root = selfRoot();
    const snapshot = await snapshotOf(await sampleSources(root.root));
    const { u3 } = await app(snapshot);
    const billing = snapshot.workspaces.find((w) => w.projectKey === BILLING)!;
    const clones = billing.spaces.flatMap((s) =>
      s.intents.flatMap((i) => (i.auditFiles ?? []).map((f) => f.cloneId)),
    );
    expect(clones).toHaveLength(2);
    const bases = await Promise.all(
      clones.map(async (c) => (await u3.directory.resolveClone(BILLING, c)).basis),
    );
    expect(bases.sort()).toEqual(['mapping', 'unresolved']);
    const orders = snapshot.workspaces.find((w) => w.projectKey === ORDERS)!;
    const entries = orders.spaces.flatMap((s) => s.intents.flatMap((i) => i.auditEntries ?? []));
    expect(entries.some((e) => e.event === 'GATE_REJECTED')).toBe(true);
    expect(
      entries.some(
        (e) =>
          e.event === 'GATE_APPROVED' && Object.hasOwn(e.fields, 'Review Finding Dispositions'),
      ),
    ).toBe(true);
  });

  it('counts the app root as unassigned when it has no origin (BR54.2 (a))', async () => {
    const root = selfRoot({ origin: false });
    const snapshot = await snapshotOf(await sampleSources(root.root));
    expect(named(snapshot).map((o) => o.orgKey)).toEqual([
      'github.com/demo-data',
      'github.com/demo-platform',
    ]);
    expect(unassignedProjects(snapshot)).toBe(2);
    expect(snapshot.projects).toHaveLength(6); // U15: + studio
  });

  it('shows 5 projects and 2 organizations when the repository itself is left out (BR54.2 (b), U15 studio)', async () => {
    const snapshot = await snapshotOf(await sampleSources(null));
    expect(snapshot.projects).toHaveLength(5);
    expect(named(snapshot)).toHaveLength(2);
    expect(unassignedProjects(snapshot)).toBe(1);
    expect(snapshot.sources.some((s) => s.sourceId === 'demo:self')).toBe(false);
  });

  it('gives the same project, intents and numbers when billing is registered as a real local source (AC1.4.2)', async () => {
    const sample = await snapshotOf(await sampleSources(null));
    const real = await snapshotOf(
      [
        {
          sourceId: 'local:billing',
          kind: 'local',
          location: join(DEMO_ROOT, 'billing'),
          registeredAt: '2026-11-01T00:00:00Z',
        },
      ],
      'real',
    );
    expect(real.dataMode).toBe('real');
    const pick = (s: Snapshot) => {
      const project = s.index.projectByKey[BILLING]!;
      const intents = (s.index.intentsByProject[BILLING] ?? []).map((i) => ({
        intentKey: i.intentKey,
        status: i.status,
        scope: i.scope,
        currentStage: i.currentStage,
        harness: i.harness,
      }));
      return {
        project: { ...project },
        intents,
        orgKey: s.index.orgByKey[project.orgKey]?.orgKey,
      };
    };
    expect(pick(real)).toEqual(pick(sample));
    // Decisions per intent come out the same through U4 (people may differ: real mapping).
    const decisions = async (s: Snapshot) => {
      const { u3, double } = await app(s);
      const u4 = createU4({
        store: { get: () => s },
        directory: u3.directory,
        logger: double.log.logger,
      });
      const slot = await u4.runtime.index.view();
      return [...(s.index.intentsByProject[BILLING] ?? [])].map(
        (i) => slot.full().aggregates.get(i.intentKey)?.humanDecisions,
      );
    };
    const sampleDecisions = await decisions(sample);
    expect(sampleDecisions.every((n) => typeof n === 'number' && n > 0)).toBe(true);
    expect(await decisions(real)).toEqual(sampleDecisions);
  });
});
