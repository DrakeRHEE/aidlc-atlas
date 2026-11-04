// Small snapshots for the U5 ledger tests (unit-test-instructions.md: no workspace is read;
// the real-shape audit fragments are parsed with the real U2 parser, so the entries have the
// exact shape the record reader produces, and the snapshot is built by the real U1/U2
// builders). Intent summaries (C2 IntentSummary) come from the same snapshot, the way U3's
// C11 listIntents() would give them before any organization assignment.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AuditEntry, IntentSummary } from '../../../src/shared/contracts/index.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  intentRecord,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { parseAudit, sortEntries } from '../../u4-decisions-time/fixtures/timeline-builder.ts';

export const REAL_SHAPE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'real-shape');

export const readFixture = (name: string): string =>
  readFileSync(join(REAL_SHAPE_DIR, name), 'utf8');

/** Made-up clone ids (audit file names). */
export const CLONE_A = 'c0ffee0000a1-00000000c0a1';
export const CLONE_B = 'c0ffee0000b2-00000000c0b2';

export interface IntentSpec {
  readonly dirName: string;
  /** cloneId -> audit text. */
  readonly audit?: Readonly<Record<string, string>>;
  /** Entries given directly (synthetic tests), added to the parsed ones. */
  readonly entries?: readonly AuditEntry[];
  readonly status?: string;
  readonly startedAt?: string | null;
}

export interface ProjectSpec {
  /** Repository name; the project key is github.com/<org>/<name>. */
  readonly name: string;
  readonly org?: string;
  /** Default ['.claude']; [] gives harness 'unknown'. */
  readonly harnessDirs?: readonly string[];
  readonly spaces: Readonly<Record<string, readonly IntentSpec[]>>;
}

export const projectKeyOf = (p: Pick<ProjectSpec, 'name' | 'org'>): string =>
  `github.com/${p.org ?? 'demo-sample'}/${p.name}`;

export const intentKeyOf = (
  p: Pick<ProjectSpec, 'name' | 'org'>,
  space: string,
  dirName: string,
): string => `${projectKeyOf(p)}/${space}/${dirName}`;

async function recordOf(spec: IntentSpec): Promise<IntentRecord> {
  const entries: AuditEntry[] = [...(spec.entries ?? [])];
  for (const [cloneId, text] of Object.entries(spec.audit ?? {})) {
    entries.push(...(await parseAudit(text, cloneId, spec.dirName)));
  }
  return intentRecord({
    slug: spec.dirName.slice(7),
    dirName: spec.dirName,
    status: spec.status ?? 'complete',
    startedAt: spec.startedAt === undefined ? '2026-10-01T00:00:00.000Z' : spec.startedAt,
    auditEntries: sortEntries(entries),
    auditFiles: Object.keys(spec.audit ?? {}).map((cloneId) => ({
      file: `aidlc/spaces/default/intents/${spec.dirName}/audit/${cloneId}.md`,
      cloneId,
      firstCommitAuthor: null,
    })),
  });
}

export interface CostWorld {
  readonly snapshot: Snapshot;
  readonly intents: IntentSummary[];
}

/** C2 summaries of a snapshot (what C11 listIntents gives without assignments). */
export const summariesOf = (snapshot: Snapshot): IntentSummary[] =>
  snapshot.intents.map(({ phaseProgress: _p, ...rest }) => rest);

/** A frozen snapshot of the given projects and the intent summaries over it. */
export async function costWorld(
  projects: readonly ProjectSpec[],
  snapshotId = 'snap-u5',
): Promise<CostWorld> {
  const workspaces = [];
  for (const p of projects) {
    const spaces = [];
    for (const [name, specs] of Object.entries(p.spaces)) {
      const records: IntentRecord[] = [];
      for (const spec of specs) records.push(await recordOf(spec));
      spaces.push(spaceRecord(name, records));
    }
    workspaces.push({
      ...workspace({
        sourceId: `local-${p.org ?? 'demo-sample'}-${p.name}`,
        remote: `https://github.com/${p.org ?? 'demo-sample'}/${p.name}`,
        spaces,
      }),
      harnessDirs: [...(p.harnessDirs ?? ['.claude'])],
    });
  }
  const snapshot = snapshotOf(workspaces, { snapshotId, dataMode: 'real' });
  return { snapshot, intents: summariesOf(snapshot) };
}

/** The AC3.3.1 input: two Claude Code intents ($4.76, $1.52) and one Kiro intent. */
export async function ac331World(): Promise<
  CostWorld & { keys: { checkout: string; search: string; kiro: string } }
> {
  const shop = { name: 'shop' };
  const mobile = { name: 'mobile', harnessDirs: ['.kiro'] };
  const world = await costWorld([
    {
      ...shop,
      spaces: {
        default: [
          { dirName: '261005-checkout', audit: { [CLONE_A]: readFixture('rounding-4-76.md') } },
          { dirName: '261012-search', audit: { [CLONE_A]: readFixture('cost-1-52.md') } },
        ],
      },
    },
    {
      ...mobile,
      spaces: {
        default: [
          { dirName: '261014-kiro-app', audit: { [CLONE_B]: readFixture('kiro-no-cost.md') } },
        ],
      },
    },
  ]);
  return {
    ...world,
    keys: {
      checkout: intentKeyOf(shop, 'default', '261005-checkout'),
      search: intentKeyOf(shop, 'default', '261012-search'),
      kiro: intentKeyOf(mobile, 'default', '261014-kiro-app'),
    },
  };
}
