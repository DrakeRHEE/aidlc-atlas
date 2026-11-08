// The design-limit scale of U6 (performance-requirements.md, scalability-requirements.md),
// made in code with a fixed seed - no files: 200 projects with one or two harnesses, 2,000
// intents, a catalog of 500 entries filled to every limit, 50 documents in each of 40 spaces
// (2,000) and 30 stamp history values per harness. `worst` makes every Claude Code settings file
// unreadable and offers every entry on every harness, so each cell line carries a reason (and the
// Claude Code line its reason file and install note): the largest /plugin-status page.
import { HARNESSES } from '../../../src/shared/contracts/index.ts';
import type {
  CatalogDocument,
  HarnessPluginSelection,
  HarnessPluginSelectionState,
  HarnessRecord,
  PluginFolderRecord,
  PluginManifestRecord,
} from '../../../src/shared/contracts/index.ts';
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
  // U16 (performance-design.md section 1, review m-3): optional AI-DLC plugin scale. Every
  // default is "none", so the earlier calls of this generator are unchanged.
  /** Plugin folder sources to build (0 = none). */
  readonly pluginFolders?: number;
  /** AI-DLC plugins in each folder; the column union is pluginFolders x pluginsPerFolder. */
  readonly pluginsPerFolder?: number;
  /** Share of (project x plugin) pairs that get a compose stamp (0..1). */
  readonly stampRatio?: number;
  /** Spread the four pluginSelection states (and a few graph nodes) over the projects. */
  readonly selectionMix?: boolean;
  /**
   * U21 (scalability-design.md): the index (0-9) of the demo-org whose EVERY project gets an
   * unreadable harness.json, so that whole organization is adoption-unknown (judgeable 0).
   * Default none - the earlier calls of this generator are unchanged.
   */
  readonly unknownOrg?: number;
}

export interface SynthGovernance {
  readonly snapshot: Snapshot;
  /** The saved catalog section (write it as catalog.json of a real-mode data folder). */
  readonly section: { schemaVersion: 1; updatedAt: string; entries: object[] };
  readonly projectKeys: readonly string[];
  readonly documentCount: number;
  /** U16: the AI-DLC plugin names of the synthetic plugin folders (empty by default). */
  readonly pluginNames: readonly string[];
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

/**
 * U16: the AI-DLC plugin folders of the synthetic world - `folders` folders of
 * `perFolder` plugins each, named aidlc-plugin-<n> across the folders (so the column union is
 * folders x perFolder). Every third plugin adds stages, every fourth only overlays.
 */
export function synthPluginFolders(folders: number, perFolder: number): PluginFolderRecord[] {
  const out: PluginFolderRecord[] = [];
  let next = 0;
  for (let f = 0; f < folders; f += 1) {
    const plugins: PluginManifestRecord[] = [];
    for (let i = 0; i < perFolder; i += 1) {
      const n = next;
      next += 1;
      const name = `aidlc-plugin-${n}`;
      const stages = n % 3 === 0;
      const overlays = !stages && n % 4 === 0;
      plugins.push({
        pluginDir: `${name}`,
        folderName: name,
        name,
        version: `0.${n % 9}.0`,
        description: `(synth) plugin ${n}`,
        authorName: 'Synth Author',
        dependencies: ['core'],
        contributionKeys: stages ? ['stages'] : overlays ? ['overlays'] : ['agents'],
        addedStages: stages ? [{ slug: `${name}-generate`, phase: 'operation' }] : [],
        overlayTargets: overlays ? [{ phase: 'inception', target: 'refined-mockups' }] : [],
      });
    }
    out.push({
      sourceId: `plugin-synth-${String(f).padStart(3, '0')}`,
      label: `synth-plugins-${f}`,
      sample: false,
      status: 'ok',
      plugins,
      issues: [],
    });
  }
  return out;
}

/** U16: the plugin names of the given folders, in folder order. */
const pluginNamesOf = (folders: readonly PluginFolderRecord[]): string[] =>
  folders.flatMap((f) => f.plugins.map((p) => p.name));

/** U16: the four pluginSelection states, spread over the projects (selectionMix). */
const SELECTION_STATES: readonly HarnessPluginSelectionState[] = [
  'no-key',
  'list',
  'absent-file',
  'unreadable',
];

export function synthGovernance(options: SynthOptions = {}): SynthGovernance {
  const projectCount = options.projects ?? 200;
  const entryCount = options.entries ?? 500;
  const worst = options.worst ?? false;
  const rand = seeded(options.seed ?? 6);
  const pluginFolders = synthPluginFolders(
    options.pluginFolders ?? 0,
    options.pluginsPerFolder ?? 0,
  );
  const pluginNames = pluginNamesOf(pluginFolders);
  const stampRatio = options.stampRatio ?? 0;
  const selectionMix = options.selectionMix ?? false;
  /** The AI-DLC plugin fields of one project's Claude Code harness (BR110, C30). */
  const pluginFieldsOf = (p: number): Partial<HarnessRecord> => {
    if (pluginNames.length === 0) return {};
    const composed = pluginNames.filter((_, i) => rand() < stampRatio || (i + p) % 7 === 0);
    const composeStamps = composed.map((name) => ({
      stampFile: `tools/data/plugin-compose-${name}.json`,
      name,
      version: `0.${(p + name.length) % 9}.0`,
      sourceHash: `sha256:${String(p).padStart(8, '0')}`,
    }));
    const state: HarnessPluginSelectionState =
      options.unknownOrg !== undefined && p % 10 === options.unknownOrg
        ? // U21: an unreadable harness.json makes the whole Claude line unknown (judge row 1).
          'unreadable'
        : selectionMix
          ? SELECTION_STATES[p % SELECTION_STATES.length]!
          : 'no-key';
    const selection: HarnessPluginSelection =
      state === 'list' ? { state, plugins: composed.filter((_, i) => i % 2 === 0) } : { state };
    const nodes =
      selectionMix && p % 5 === 0
        ? composed.slice(0, 2).map((name) => ({
            nodeKey: `synth|${p}|${name}-generate`,
            slug: `${name}-generate`,
            plugin: name,
            name: `${name} generation`,
            phase: 'operation',
            leadAgent: null,
            produces: [],
            scopes: [],
            enabled: p % 10 !== 0,
          }))
        : [];
    return {
      composeStamps,
      pluginSelection: selection,
      pluginStageNodes: nodes,
      pluginRecordIssues:
        selectionMix && state === 'unreadable'
          ? [{ file: 'tools/data/harness.json', reason: 'harness-invalid' as const }]
          : [],
    };
  };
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
        ...pluginFieldsOf(p),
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
    pluginFolders,
  });
  return {
    snapshot,
    pluginNames,
    section: {
      schemaVersion: 1,
      updatedAt: UPDATED_AT,
      entries: Array.from({ length: entryCount }, (_, i) => maxEntry(i, worst)),
    },
    projectKeys: snapshot.projects.map((p) => p.projectKey),
    documentCount,
  };
}
