// U37 lazy place of the decision graph (performance-design.md section 1, NFR8.372, NFR6): only
// this shell is in the first-screen bundle; the `decision-graph` chunk (the graph folder: the
// SVG, its parts, toolbar, minimap, layout and their CSS) loads with a fixed import() path when
// the intent detail's decision tab draws it. While it loads, the place says so with the U4
// loading text; when the chunk or the drawing fails, only this place shows the U4 failure text
// with [다시 시도], which loads the chunk again. The feed and the rest of the tab stay as they
// are. The shared app-shell LazyPlace (U30) draws the place; the console gets the place's name
// and the error name only (NFR2.302).
import { LazyPlace } from '../../app-shell/LazyPlace.tsx';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';

const loadGraph = () => import('./DecisionGraph.tsx').then((m) => ({ default: m.DecisionGraph }));

/** The slot props (unused: the graph reads the detail context) and the test seam. */
export interface LazyDecisionGraphProps extends Partial<SlotProps> {
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadGraph;
}

export function LazyDecisionGraph({ load = loadGraph }: LazyDecisionGraphProps) {
  const t = useT();
  return (
    <LazyPlace
      load={load}
      texts={{ loading: t('u4.loading'), failed: t('u4.slotFailed'), retry: t('u4.graph.retry') }}
      testIds={{ loading: 'u4-graph-loading', failed: 'u4-graph-failed' }}
      errorLog="u4-graph-failed"
      props={{}}
    />
  );
}
