// U13 shared walk over the stage costs of one scope (performance-design.md section 1). The
// daily sums (daily.ts) and the U12 weekly sums (weekly.ts) both use the inclusion rule of
// summarize(): every intent of the C11 list that is in the scope and whose bundle entry has
// stage costs. A callback instead of an array, so the cached hero request allocates nothing.
// Pure: no clock, no await.
import type { CostBundle, StageCost } from './stage-costs.ts';
import { inScope, type CostScope, type ScopedIntent } from './summary.ts';

/** The parts of a cost view the walk reads. */
export interface ScopeView {
  readonly bundle: Pick<CostBundle, 'byIntent'>;
  readonly intents: readonly ScopedIntent[];
}

/**
 * Calls `fn` for every stage cost of every intent in `scope` (null: every listed intent), in
 * list order and each intent's stage-cost order. Returns whether any of those intents has a
 * stage cost at all (summarize()'s hasCostEver for the same scope).
 */
export function forEachStageCostInScope(
  view: ScopeView,
  scope: CostScope | null,
  fn: (cost: StageCost) => void,
): boolean {
  let hasCostEver = false;
  for (const intent of view.intents) {
    if (scope !== null && !inScope(scope, intent)) continue;
    const base = view.bundle.byIntent.get(intent.intentKey);
    // No stage cost: a no-info intent (summarize() adds nothing for it).
    if (!base || base.stageCosts.length === 0) continue;
    hasCostEver = true;
    for (const cost of base.stageCosts) fn(cost);
  }
  return hasCostEver;
}
