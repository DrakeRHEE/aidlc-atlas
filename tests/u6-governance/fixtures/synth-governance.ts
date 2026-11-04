// The design-limit scale of U6 (performance-requirements.md, scalability-requirements.md),
// made in code with a fixed seed - no files: 200 projects with one or two harnesses, 2,000
// intents, a catalog of 500 entries filled to every limit, 50 documents in each of 40 spaces
// (2,000) and 30 stamp history values per harness. `worst` makes every Claude Code settings file
// unreadable and offers every entry on every harness, so each cell line carries a reason (and the
// Claude Code line its reason file and install note): the largest /plugin-status page.
import { HARNESSES } from '../../../src/shared/contracts/index.ts';
import type { CatalogDocument, HarnessRecord } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  governanceSnapshot,
  harness,
  intent,
  spaceRecord,
  stamp,
  type ProjectSpec,
} from './governance-builder.ts';

/** A small deterministic generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SynthOptions {
  readonly projects?: number;
  readonly entries?: number;
  readonly worst?: boolean;
  readonly snapshotId?: string;
  readonly seed?: number;
}

export interface SynthGovernance {
  readonly snapshot: Snapshot;
  /** The saved catalog section (write it as catalog.json of a real-mode data folder). */
  readonly section: { schemaVersion: 1; updatedAt: string; entries: object[] };
  readonly projectKeys: readonly string[];
  readonly documentCount: number;
}

const UPDATED_AT = '2026-10-01T00:00:00.000Z';

/** One entry at every BR44.1 limit (Korean text, ASCII link and ids). */
export function maxEntry(i: number, offeredEverywhere: boolean): object {
  const id = String(i);
  return {
    catalogId: `cat-${i.toString(36).padStart(12, '0')}`,
    name: `plugin-${id}${'가'.repeat(100 - 7 - id.length)}`,
    tool: '나'.repeat(100),
    harnessAvailability: Object.fromEntries(
      HARNESSES.map((h) => [
        h,
        offeredEverywhere || h === 'claude' || (h === 'kiro' && i % 3 === 0),
      ]),
    ),
    pluginIds: i % 4 === 0 ? { claude: `plugin-${id}@synth-market` } : {},
    description: '다'.repeat(500),
    docLink: `https://docs.example.com/${'a'.repeat(475)}`,
    updatedAt: UPDATED_AT,
  };
}

function history(): HarnessRecord['stampHistory'] {
  return Array.from({ length: 30 }, (_, k) => ({
    commit: k.toString(16).padStart(40, '0'),
    committedAt: new Date(Date.parse('2026-01-01T00:00:00Z') + k * 86_400_000).toISOString(),
    frameworkVersion: `2.${Math.floor(k / 3)}.${k % 3}`,
  }));
}

function documents(space: number, rand: () => number, uuids: string[]): CatalogDocument[] {
  return Array.from({ length: 50 }, (_, d) => ({
    documentId: `doc-${space}-${d}`,
    title: `문서 ${space}-${d}.md`,
    kind: 'md',
    linkedIntentUuids: rand() < 0.5 ? null : [uuids[Math.floor(rand() * uuids.length)] ?? 'none'],
    lastSyncedAt: UPDATED_AT,
  }));
}

export function synthGovernance(options: SynthOptions = {}): SynthGovernance {
  const projectCount = options.projects ?? 200;
  const entryCount = options.entries ?? 500;
  const worst = options.worst ?? false;
  const rand = seeded(options.seed ?? 6);
  const specs: ProjectSpec[] = [];
  let documentCount = 0;
  for (let p = 0; p < projectCount; p += 1) {
    const name = `synth-${String(p).padStart(3, '0')}`;
    const keys = Array.from({ length: 20 }, () => Math.floor(rand() * entryCount));
    const enabled = keys.slice(0, 10).map((k) => `plugin-${k}@synth-market`);
    const disabled = keys.slice(10).map((k) => `plugin-${k}@other-market`);
    const harnesses = [
      harness('.claude', {
        stamp: stamp(`2.${p % 12}.${p % 3}`),
        stampHistory: history(),
        enabledPlugins: enabled,
        disabledPlugins: disabled,
        installedHere: worst ? [] : enabled.slice(0, 3),
      }),
      ...(worst || p % 2 === 0 ? [harness('.kiro', { stampHistory: history() })] : []),
    ];
    const uuids = Array.from({ length: 10 }, (_, i) => `uuid-${p}-${i}`);
    const withDocs = p < 40;
    if (withDocs) documentCount += 50;
    const space = spaceRecord(
      'default',
      uuids.map((uuid, i) =>
        intent(`intent-${i}`, {
          uuid,
          status: i % 2 === 0 ? 'in-flight' : 'complete',
          startedAt: new Date(Date.parse('2026-03-01T00:00:00Z') + i * 86_400_000).toISOString(),
        }),
      ),
    );
    specs.push({
      name,
      org: `demo-org-${p % 10}`,
      harnesses,
      spaces: [withDocs ? { ...space, documents: documents(p, rand, uuids) } : space],
      ...(worst
        ? { issues: [{ filePath: '.claude/settings.json', reason: 'unreadable-file' as const }] }
        : {}),
    });
  }
  const snapshot = governanceSnapshot(specs, {
    snapshotId: options.snapshotId ?? 'synth-u6',
    dataMode: 'real',
  });
  return {
    snapshot,
    section: {
      schemaVersion: 1,
      updatedAt: UPDATED_AT,
      entries: Array.from({ length: entryCount }, (_, i) => maxEntry(i, worst)),
    },
    projectKeys: snapshot.projects.map((p) => p.projectKey),
    documentCount,
  };
}
