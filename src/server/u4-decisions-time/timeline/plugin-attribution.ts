// U17 (BR129.1-BR129.4, C35; performance-design.md section 1): joins the stage rows of one
// intent to the plugin stage nodes of that intent's own `.claude` stage graph, by slug only.
//   map     - slug -> attribution, built ONCE per intent; the FIRST node of a repeated slug wins
//             (open item 2) and a node with a blank slug names no stage, so it is left out
//   lookup  - one Map.get per run and one per checklist line; never per node, so the cost does
//             not grow with the graph (NFR1.173)
//   range   - pluginStages carries only the nodes a run or checklist line of THIS intent matches
//             (NFR1.177, narrowing BR129.2), in graph file order
// Total function: no node, no pluginStageNodes field or an empty list simply gives no
// attribution anywhere (BR129.1, BR129.3); nothing throws and no file is read here.
import type {
  PluginAttribution,
  PluginStageNode,
  StageChecklistItem,
  StageRun,
} from '../../../shared/contracts/index.ts';

export interface PluginAttributionResult {
  /** Attribution of each attributable run, by stageRunId; absent = ordinary stage. */
  readonly runs: ReadonlyMap<string, PluginAttribution>;
  /** C35 meta.pluginStages: the matched nodes in graph file order (NFR1.177). */
  readonly pluginStages: readonly PluginAttribution[];
}

const EMPTY: PluginAttributionResult = { runs: new Map(), pluginStages: [] };

export function attributePluginStages(
  nodes: readonly PluginStageNode[],
  runs: readonly StageRun[],
  checklist: readonly StageChecklistItem[],
): PluginAttributionResult {
  if (nodes.length === 0) return EMPTY;
  const bySlug = new Map<string, PluginAttribution>();
  for (const node of nodes) {
    const slug = node.slug ?? '';
    if (slug === '' || bySlug.has(slug)) continue;
    bySlug.set(slug, {
      slug,
      plugin: node.plugin,
      phase: node.phase,
      // The reader's rule (C30): a node is disabled only when it says so.
      enabledNow: node.enabled !== false,
    });
  }
  const runAttributions = new Map<string, PluginAttribution>();
  const matched = new Set<string>();
  for (const run of runs) {
    const attribution = bySlug.get(run.stage);
    if (!attribution) continue;
    runAttributions.set(run.stageRunId, attribution);
    matched.add(attribution.slug);
  }
  for (const item of checklist) {
    const attribution = bySlug.get(item.stage);
    if (attribution) matched.add(attribution.slug);
  }
  const pluginStages = [...bySlug.values()].filter((a) => matched.has(a.slug));
  return { runs: runAttributions, pluginStages };
}
