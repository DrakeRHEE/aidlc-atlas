// The eight demo scenes (BR56.1, functional-spec.md section 5, NFR11.9): the one place that
// lists scene routes, highlight selectors and message keys. Selectors use only data-testid and
// data-* attributes the other units' screens already have, so no other screen is changed for
// the demo (BR56.2). End-to-end tests find every highlight with the sample data, so a renamed
// test id fails there. U11 (BR87.2, C27): scenes 3, 4 and 6 open the intent detail's
// decisions (with focus=first-A), timeline and outputs tabs; selectors, count and order stay.
import { DASHBOARD_PATH, projectHref } from '../u3-hierarchy-people/paths.ts';
import { intentDetailHref, type DetailParams } from '../u4-decisions-time/paths.ts';
import { COST_PATH } from '../u5-cost/paths.ts';
import { DOCUMENTS_PATH, pluginsHref } from '../u6-governance/paths.ts';

export type SceneAct = 'trace' | 'outcome' | 'governance';
export type SceneNeeds = 'none' | 'project' | 'intent';

export interface Scene {
  /** 1-8. */
  readonly number: number;
  readonly act: SceneAct;
  /** What the scene's route needs from /demo/featured. */
  readonly needs: SceneNeeds;
  /** Route template, for reading (':featuredProjectKey', ':featuredIntentKey'). */
  readonly route: string;
  /** CSS selector of the element to highlight (first match in document order). */
  readonly highlight: string;
  readonly highlightLabelKey: string;
  readonly titleKey: string;
  readonly notesKey: string;
  /** U11 (C27, BR87.2): the intent detail tab (and focus) an intent scene opens. */
  readonly detail?: DetailParams;
}

export interface FeaturedKeys {
  readonly featuredProjectKey: string | null;
  readonly featuredIntentKey: string | null;
}

const scene = (
  number: number,
  act: SceneAct,
  needs: SceneNeeds,
  route: string,
  highlight: string,
  detail?: DetailParams,
): Scene => ({
  number,
  act,
  needs,
  route,
  highlight,
  highlightLabelKey: `u7.scene.${number}.highlight`,
  titleKey: `u7.scene.${number}.title`,
  notesKey: `u7.scene.${number}.notes`,
  ...(detail ? { detail } : {}),
});

export const SCENES: readonly Scene[] = [
  // U18 (BR115.4): the org counts card moved into the folded detailed numbers. U39 (BR393.2):
  // the summary line is gone, so scene 1 highlights the organization list, drawn with the
  // dashboard from /dashboard itself (no slot), the org, project and intent counts on it.
  scene(1, 'trace', 'none', DASHBOARD_PATH, '[data-testid="dashboard-org-table"]'),
  scene(
    2,
    'trace',
    'project',
    '/projects/:featuredProjectKey',
    '[data-testid="project-space-table"]',
  ),
  scene(
    3,
    'trace',
    'intent',
    '/intents/:featuredIntentKey?tab=decisions&focus=first-A',
    '[data-testid="u4-graph-point"][data-letter="A"]',
    { tab: 'decisions', focus: 'first-A' },
  ),
  scene(
    4,
    'outcome',
    'intent',
    '/intents/:featuredIntentKey?tab=timeline',
    '[data-testid="u4-timeline"]',
    { tab: 'timeline' },
  ),
  // U41 (BR416.2): the model share container - its table is the "표로 보기" view now.
  scene(5, 'outcome', 'none', COST_PATH, '[data-testid="u5-share-model-card"]'),
  scene(
    6,
    'outcome',
    'intent',
    '/intents/:featuredIntentKey?tab=outputs',
    '[data-testid="u4-outputs"]',
    { tab: 'outputs' },
  ),
  scene(7, 'governance', 'none', pluginsHref({ tab: 'status' }), '[data-testid="u6-status-table"]'),
  scene(8, 'governance', 'none', DOCUMENTS_PATH, '[data-testid="u6-documents-table"]'),
];

export const SCENE_COUNT = SCENES.length;

/** Scenes of an act, for the '1막 추적 · 3/3' position text. */
export function positionInAct(index: number): { act: SceneAct; position: number; total: number } {
  const current = SCENES[index] ?? SCENES[0]!;
  const ofAct = SCENES.filter((s) => s.act === current.act);
  return { act: current.act, position: ofAct.indexOf(current) + 1, total: ofAct.length };
}

/** Act number 1-3 (trace, outcome, governance). */
export const actNumber = (act: SceneAct): number =>
  act === 'trace' ? 1 : act === 'outcome' ? 2 : 3;

/**
 * Where a scene goes with the current featured targets; null when the scene needs a target
 * this mode does not have (BR56.3). Keys are encoded into one path segment (NFR2.38).
 */
export function sceneHref(s: Scene, featured: FeaturedKeys | null): string | null {
  if (s.needs === 'none') return s.route;
  if (s.needs === 'project') {
    const key = featured?.featuredProjectKey ?? null;
    return key === null ? null : projectHref(key);
  }
  const key = featured?.featuredIntentKey ?? null;
  return key === null ? null : intentDetailHref(key, s.detail);
}
