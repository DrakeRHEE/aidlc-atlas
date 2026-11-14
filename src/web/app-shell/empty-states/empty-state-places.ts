// U28 empty-state place table (BR263.1, BR263.2, BR263.4; functional-spec.md section 3;
// performance-design.md section 1). Pure: the 36 places that draw the U22 EmptyStateKit - the
// eleven of U28 (the three required places of mockups section 9 - unresolved clones, merge
// suggestions, the explorer's first screen, which has two places - and the eight frequently
// seen tables), the U32 anomaly list and the 24 places of U46 (BR461.1: the remaining empty
// tables, charts and sections of the intent detail, reports, cost, governance, organization
// assignments, project detail and explorer) - each with its title rule, its description key
// and its tone. Loaded with the lazy `empty-states` chunk only; the entry imports the place id
// TYPE alone.
//   - title 'own': the place has a new title (the three required places, the people list,
//     whose old empty text was a bare "-", and the anomaly list);
//   - title 'fallback': today's empty wording (the screen's own key, passed as the fallback
//     line) stays the title, unchanged in meaning and words (BR263.2; every U46 place, BR462.1).
// Positive places: no clone left to link (BR263.1), no anomaly (BR326.2) and no unassigned
// project (U46 BR462.2) are good news.

/** The 36 places, in functional-spec.md section 3 order (required three first). */
export const EMPTY_PLACE_IDS = [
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
  // U32 (BR326.2, AC1.1.6): the anomaly list with nothing to show - good news, positive tone.
  'anomalies.none',
  // U46 (BR461.1; functional-spec.md section 3, rows 1-25 without the reused space.intents).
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
] as const;
export type EmptyPlaceId = (typeof EMPTY_PLACE_IDS)[number];

/** Prefix of the lazy chunk's wording keys (app-shell prefix, performance-design.md section 1). */
export const EMPTY_KEY_PREFIX = 'u1.shell.empty.';

export interface EmptyPlace {
  readonly id: EmptyPlaceId;
  /** 'own' -> titleKey is the title; 'fallback' -> today's wording is the title. */
  readonly title: 'own' | 'fallback';
  readonly titleKey: string | null;
  readonly descriptionKey: string;
  readonly positive: boolean;
}

/** The places with a new title of their own (BR263.1, BR263.2 people list). */
const OWN_TITLE: ReadonlySet<EmptyPlaceId> = new Set([
  'people.unresolved',
  'people.suggestions',
  'explorer.first',
  'people.list',
  'anomalies.none',
]);

/**
 * U32 (BR326.2): no anomaly found is good news too. U46 (BR462.2): so is no unassigned project
 * - every project sits in an organization.
 */
const POSITIVE: ReadonlySet<EmptyPlaceId> = new Set([
  'people.unresolved',
  'anomalies.none',
  'orgs.unassigned',
]);

function placeOf(id: EmptyPlaceId): EmptyPlace {
  const own = OWN_TITLE.has(id);
  return {
    id,
    title: own ? 'own' : 'fallback',
    titleKey: own ? `${EMPTY_KEY_PREFIX}${id}.title` : null,
    descriptionKey: `${EMPTY_KEY_PREFIX}${id}.description`,
    positive: POSITIVE.has(id),
  };
}

export const EMPTY_PLACES: readonly EmptyPlace[] = EMPTY_PLACE_IDS.map(placeOf);

const BY_ID = new Map<string, EmptyPlace>(EMPTY_PLACES.map((p) => [p.id, p]));

/** The place of an id, or null for an id that is not one of the 36 (NFR6.281). */
export function emptyPlace(id: string): EmptyPlace | null {
  return BY_ID.get(id) ?? null;
}

export interface EmptyStateContent {
  readonly title: string;
  readonly description: string;
  readonly positive: boolean;
}

/**
 * What EmptyStateKit draws at a place: the title (its own wording or today's fallback line),
 * the description and the tone. `wording` looks a key up in the chunk's message table of the
 * current language. null when the id is unknown or a wording is missing - the caller then keeps
 * the fallback line, so a gap never shows a raw key (NFR6.281).
 */
export function emptyStateContent(
  id: string,
  fallback: string,
  wording: (key: string) => string | undefined,
): EmptyStateContent | null {
  const place = emptyPlace(id);
  if (place === null) return null;
  const title = place.titleKey === null ? fallback : wording(place.titleKey);
  const description = wording(place.descriptionKey);
  if (!title || !description) return null;
  return { title, description, positive: place.positive };
}
