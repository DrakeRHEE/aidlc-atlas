// U16 test fixtures: hand-made snapshots with AI-DLC plugin folders and harness plugin records
// (unit-test-instructions.md: snapshot objects, no files). Every plugin name, version and
// author here is made up; no company data is used anywhere (project.md Forbidden).
import type {
  HarnessPluginSelection,
  HarnessRecord,
  PluginFolderRecord,
  PluginManifestRecord,
  PluginReadIssue,
  PluginStageNode,
} from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  governanceSnapshot,
  harness,
  type ProjectSpec,
} from '../../u6-governance/fixtures/governance-builder.ts';

export const PRD = 'prd-doc';
export const HANDOFF = 'design-handoff';
export const REVIEW_KIT = 'review-kit';

/** One manifest of a plugin folder (C30 PluginManifestRecord). */
export function manifest(
  name: string,
  version: string,
  overrides: Partial<PluginManifestRecord> = {},
): PluginManifestRecord {
  return {
    pluginDir: name,
    folderName: name,
    name,
    version,
    description: `(demo) ${name}`,
    authorName: 'Demo Plugin Team',
    dependencies: ['core'],
    contributionKeys: ['stages'],
    addedStages: [{ slug: `${name}-generate`, phase: 'operation' }],
    overlayTargets: [],
    ...overrides,
  };
}

/** The demo-shaped plugin folder: a stage plugin, an overlay plugin and an agents-only one. */
export const demoManifests = (): PluginManifestRecord[] => [
  manifest(PRD, '0.2.0'),
  manifest(HANDOFF, '0.1.0', {
    contributionKeys: ['overlays'],
    addedStages: [],
    overlayTargets: [{ phase: 'inception', target: 'refined-mockups' }],
  }),
  manifest(REVIEW_KIT, '0.3.1', {
    contributionKeys: ['agents', 'sensors', 'knowledge'],
    addedStages: [],
  }),
];

export function pluginFolder(
  label: string,
  plugins: readonly PluginManifestRecord[],
  overrides: Partial<PluginFolderRecord> = {},
): PluginFolderRecord {
  return {
    sourceId: `plugin-${label}`,
    label,
    sample: false,
    status: 'ok',
    plugins: [...plugins],
    issues: [],
    ...overrides,
  };
}

export const stamp = (name: string, version: string) => ({
  stampFile: `tools/data/plugin-compose-${name}.json`,
  name,
  version,
  sourceHash: `sha256:${name}`,
});

export const graphNode = (
  plugin: string,
  overrides: Partial<PluginStageNode> = {},
): PluginStageNode => ({
  nodeKey: `src|.claude|${plugin}-generate`,
  slug: `${plugin}-generate`,
  plugin,
  name: `${plugin} generation`,
  phase: 'operation',
  leadAgent: null,
  produces: [],
  scopes: [],
  enabled: true,
  ...overrides,
});

/** A Claude Code harness record with AI-DLC plugin records (C30 additions). */
export function claudeWithPlugins(options: {
  readonly stamps?: readonly ReturnType<typeof stamp>[];
  readonly selection?: HarnessPluginSelection;
  readonly nodes?: readonly PluginStageNode[];
  readonly issues?: readonly PluginReadIssue[];
}): HarnessRecord {
  return harness('.claude', {
    composeStamps: options.stamps ?? [],
    pluginSelection: options.selection ?? { state: 'no-key' },
    pluginStageNodes: options.nodes ?? [],
    pluginRecordIssues: options.issues ?? [],
  });
}

/**
 * The seven adoption states of the sample data in one snapshot (BR128.3):
 *   orders   - enabled through "no plugins key" with a version diff, an enabled overlay plugin,
 *              and review-kit not composed (미합성);
 *   studio   - enabled through the plugins list;
 *   insights - composed but left out of the list (합성됨·꺼짐), plus a graph node that
 *              disagrees in neither direction;
 *   billing  - a Kiro harness only (확인 불가);
 *   ghost    - a stamp of a name no folder offers (저작 버전 모름).
 */
export function adoptionWorld(
  options: { snapshotId?: string; folders?: readonly PluginFolderRecord[] } = {},
): Snapshot {
  const projects: ProjectSpec[] = [
    {
      name: 'orders',
      org: 'demo-platform',
      harnesses: [
        claudeWithPlugins({
          stamps: [stamp(PRD, '0.1.0'), stamp(HANDOFF, '0.1.0')],
          selection: { state: 'no-key' },
          nodes: [graphNode(PRD)],
        }),
      ],
    },
    {
      name: 'studio',
      org: 'demo-platform',
      harnesses: [
        claudeWithPlugins({
          stamps: [stamp(PRD, '0.2.0')],
          selection: { state: 'list', plugins: ['aidlc', PRD] },
        }),
      ],
    },
    {
      name: 'insights',
      org: 'demo-data',
      harnesses: [
        claudeWithPlugins({
          stamps: [stamp(PRD, '0.2.0')],
          selection: { state: 'list', plugins: ['aidlc'] },
          nodes: [graphNode(PRD, { enabled: false })],
        }),
      ],
    },
    { name: 'billing', org: 'demo-data', harnesses: [harness('.kiro')] },
    {
      name: 'ghost',
      org: 'demo-data',
      harnesses: [claudeWithPlugins({ stamps: [stamp('ghost-plugin', '9.9.9')] })],
    },
  ];
  return governanceSnapshot(projects, {
    snapshotId: options.snapshotId ?? 'snap-u16',
    pluginFolders: options.folders ?? [pluginFolder('demo-plugins', demoManifests())],
  });
}
