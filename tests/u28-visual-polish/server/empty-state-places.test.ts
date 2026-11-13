// U28 empty-state place table (BR263.1, BR263.2, BR263.4; NFR6.281; functional-spec.md
// section 3): the eleven places, the positive tone only for unresolved clones, the title rule
// (own title for the required three and the people list, today's wording for the other seven),
// and unknown ids or missing wordings falling back to the fallback line.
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
};
const lookup = (key: string) => words[key];

describe('U28 empty-state places (BR263.1, BR263.2)', () => {
  it('lists the eleven places of functional-spec.md section 3 in order', () => {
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
    ]);
    expect(EMPTY_PLACES.map((p) => p.id)).toEqual([...EMPTY_PLACE_IDS]);
    expect(new Set(EMPTY_PLACE_IDS).size).toBe(12);
  });

  it('gives the confirmation tone to the unresolved clones (BR263.1) and no anomalies (BR326.2) only', () => {
    // U32 (BR326.2): the anomaly list with no anomaly is good news as well.
    expect(EMPTY_PLACES.filter((p) => p.positive).map((p) => p.id)).toEqual([
      'people.unresolved',
      'anomalies.none',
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
    expect(rest).toHaveLength(7);
    expect(rest.every((p) => p.titleKey === null)).toBe(true);
    expect(
      EMPTY_PLACES.every((p) => p.descriptionKey === `u1.shell.empty.${p.id}.description`),
    ).toBe(true);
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
  });

  it('returns null for an unknown id, a missing wording or an empty fallback title (NFR6.281)', () => {
    expect(emptyPlace('people.unknown')).toBeNull();
    expect(emptyPlace('cost.table')?.id).toBe('cost.table');
    expect(emptyStateContent('people.unknown', 'old line', lookup)).toBeNull();
    // No wording for the title or the description -> the caller keeps the fallback line.
    expect(emptyStateContent('people.suggestions', 'old line', lookup)).toBeNull();
    expect(emptyStateContent('trace.list', 'old line', lookup)).toBeNull();
    expect(emptyStateContent('cost.table', '', lookup)).toBeNull();
  });
});
