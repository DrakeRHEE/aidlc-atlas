// U28 empty-state place table (BR263.1, BR263.2, BR263.4; NFR6.281; functional-spec.md
// section 3): the places, the positive tone only for unresolved clones, the anomaly list and (U46)
// the unassigned projects, the title rule (own title for the required three, the people list and
// the anomaly list, today's wording for the rest), and unknown ids or missing wordings falling
// back to the fallback line. U46 (BR461.1, BR462.1, BR462.2) adds 24 places, all 'fallback'.
import { describe, expect, it } from 'vitest';
import {
  EMPTY_KEY_PREFIX,
  EMPTY_PLACE_IDS,
  EMPTY_PLACES,
  emptyPlace,
  emptyStateContent,
} from '../../../src/web/app-shell/empty-states/empty-state-places.ts';

const words: Readonly<Record<string, string>> = {
  'u1.shell.empty.people.unresolved.title': 'all linked',
  'u1.shell.empty.people.unresolved.description': 'new clones show here',
  'u1.shell.empty.cost.table.description': 'try a longer period',
  'u1.shell.empty.orgs.unassigned.description': 'new projects show here',
};
const lookup = (key: string) => words[key];

/** U46 (functional-spec.md section 3, rows 1-25 without the reused space.intents). */
const U46_PLACES = [
  'intent.graph',
  'intent.gantt',
  'intent.timeline',
  'intent.outputs',
  'reports.bottleneck',
  'reports.quality',
  'reports.org',
  'reports.rules',
  'reports.spread',
  'reports.heatmap',
  'cost.share',
  'cost.daily',
  'governance.documents',
  'governance.catalog',
  'governance.aidlcFolders',
  'governance.adoption',
  'governance.statusProjects',
  'governance.statusInternal',
  'governance.versions',
  'orgs.unassigned',
  'orgs.assignments',
  'project.noSpaces',
  'explorer.intents',
  'explorer.noDemo',
];

describe('U28 empty-state places (BR263.1, BR263.2)', () => {
  it('lists the places of functional-spec.md section 3 in order', () => {
    expect(EMPTY_PLACE_IDS).toEqual([
      'people.unresolved',
      'people.suggestions',
      'explorer.first',
      'settings.sources',
      'intents.list',
      'people.list',
      'decisions.feed',
      'decisions.search',
      'trace.list',
      'cost.table',
      'space.intents',
      // U32 (BR326.2): the twelfth place, the anomaly list with nothing to show.
      'anomalies.none',
      // U46 (BR461.1): the 24 new places after them, in the U46 table order.
      ...U46_PLACES,
    ]);
    expect(EMPTY_PLACES.map((p) => p.id)).toEqual([...EMPTY_PLACE_IDS]);
    expect(new Set(EMPTY_PLACE_IDS).size).toBe(36);
    expect(U46_PLACES).toHaveLength(24);
  });

  it('gives the confirmation tone to the unresolved clones (BR263.1), no anomalies (BR326.2) and no unassigned project (BR462.2) only', () => {
    // U32 (BR326.2): the anomaly list with no anomaly is good news as well; U46 (BR462.2): so is
    // an organization assignment page with no unassigned project.
    expect(EMPTY_PLACES.filter((p) => p.positive).map((p) => p.id)).toEqual([
      'people.unresolved',
      'anomalies.none',
      'orgs.unassigned',
    ]);
  });

  it('gives own titles to the required three and the people list, today wording to the rest', () => {
    const own = EMPTY_PLACES.filter((p) => p.title === 'own');
    expect(own.map((p) => p.id)).toEqual([
      'people.unresolved',
      'people.suggestions',
      'explorer.first',
      'people.list',
      'anomalies.none',
    ]);
    expect(own.every((p) => p.titleKey === `${EMPTY_KEY_PREFIX}${p.id}.title`)).toBe(true);
    const rest = EMPTY_PLACES.filter((p) => p.title === 'fallback');
    // 7 U28 places + the 24 U46 places (BR462.1: every new place keeps today's wording).
    expect(rest).toHaveLength(31);
    expect(rest.every((p) => p.titleKey === null)).toBe(true);
    expect(
      EMPTY_PLACES.every((p) => p.descriptionKey === `u1.shell.empty.${p.id}.description`),
    ).toBe(true);
    expect(U46_PLACES.every((id) => emptyPlace(id)?.title === 'fallback')).toBe(true);
  });

  it('resolves the content: own title, or the fallback line as the title', () => {
    expect(emptyStateContent('people.unresolved', 'old line', lookup)).toEqual({
      title: 'all linked',
      description: 'new clones show here',
      positive: true,
    });
    expect(emptyStateContent('cost.table', 'No costs in this period', lookup)).toEqual({
      title: 'No costs in this period',
      description: 'try a longer period',
      positive: false,
    });
    // U46 (BR462.1, BR462.2): today's wording as the title, with the positive tone.
    expect(emptyStateContent('orgs.unassigned', '미분류 프로젝트가 없습니다', lookup)).toEqual({
      title: '미분류 프로젝트가 없습니다',
      description: 'new projects show here',
      positive: true,
    });
  });

  it('returns null for an unknown id, a missing wording or an empty fallback title (NFR6.281)', () => {
    expect(emptyPlace('people.unknown')).toBeNull();
    expect(emptyPlace('cost.table')?.id).toBe('cost.table');
    expect(emptyStateContent('people.unknown', 'old line', lookup)).toBeNull();
    // No wording for the title or the description -> the caller keeps the fallback line.
    expect(emptyStateContent('people.suggestions', 'old line', lookup)).toBeNull();
    expect(emptyStateContent('trace.list', 'old line', lookup)).toBeNull();
    expect(emptyStateContent('cost.table', '', lookup)).toBeNull();
    // U46: a new place without its wording keeps the fallback line too.
    expect(emptyStateContent('intent.graph', 'old line', lookup)).toBeNull();
  });
});
