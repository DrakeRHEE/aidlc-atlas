// U32 scopes of the one organization list (BR322.2, BR322.3; performance-design.md sections 3-4,
// reliability-design.md section 2). Pure: no clock, no file system, no network.
//   - The scope index splits the sorted organization list once into `bySpace` and `byIntent`
//     (each bucket keeps the list order). A space target is in its space only; an intent or
//     stage target is in its intent and its intent's space, so the organization list is the sum
//     of the space lists and an intent list is part of its space list.
//   - readStateOf tells "0 found" from "could not read" per scope from the snapshot's source
//     summary and its read issues (the BR322.3 decision table).
//   - answerOf cuts the items at ANSWER_ITEMS_LIMIT; total and counts are the whole list's.
import {
  ANSWER_ITEMS_LIMIT,
  type Anomaly,
  type AnomalyCounts,
  type AnomalyList,
  type AnomalyReadState,
  type AnomalyScopeRef,
} from '../../../shared/contracts/index.ts';

export interface ScopeIndex {
  readonly all: readonly Anomaly[];
  readonly bySpace: ReadonlyMap<string, readonly Anomaly[]>;
  readonly byIntent: ReadonlyMap<string, readonly Anomaly[]>;
}

const NONE: readonly Anomaly[] = Object.freeze([]);

function push(map: Map<string, Anomaly[]>, key: string, item: Anomaly): void {
  const bucket = map.get(key);
  if (bucket === undefined) map.set(key, [item]);
  else bucket.push(item);
}

/** One pass over the sorted list; `spaceOfIntent` gives each intent key's space key. */
export function indexOf(
  all: readonly Anomaly[],
  spaceOfIntent: ReadonlyMap<string, string>,
): ScopeIndex {
  const bySpace = new Map<string, Anomaly[]>();
  const byIntent = new Map<string, Anomaly[]>();
  for (const item of all) {
    const { target } = item;
    if (target.kind === 'space') {
      push(bySpace, target.key, item);
      continue;
    }
    const intentKey = target.kind === 'intent' ? target.key : (target.intentKey ?? '');
    push(byIntent, intentKey, item);
    const spaceKey = spaceOfIntent.get(intentKey);
    if (spaceKey !== undefined) push(bySpace, spaceKey, item);
  }
  return { all, bySpace, byIntent };
}

export type ScopeKey =
  | { readonly kind: 'org' }
  | { readonly kind: 'space'; readonly key: string }
  | { readonly kind: 'intent'; readonly key: string };

/** BR322.2: the scope's part of the list (a key without anomalies gives an empty list). */
export function filterScope(index: ScopeIndex, scope: ScopeKey): readonly Anomaly[] {
  if (scope.kind === 'org') return index.all;
  const map = scope.kind === 'space' ? index.bySpace : index.byIntent;
  return map.get(scope.key) ?? NONE;
}

export function countsOf(items: readonly Anomaly[]): AnomalyCounts {
  let high = 0;
  let medium = 0;
  let low = 0;
  for (const a of items) {
    if (a.severity === 'high') high += 1;
    else if (a.severity === 'medium') medium += 1;
    else low += 1;
  }
  return { high, medium, low };
}

/** A workspace source of the snapshot (plugin folder sources are left out by the caller). */
export interface SourceFacts {
  readonly sourceId: string;
  readonly status: 'ok' | 'failed';
  readonly projectKey: string | null;
}

/** A read issue of the snapshot: its source and its workspace-relative path. */
export interface IssueFacts {
  readonly sourceId: string;
  readonly filePath: string;
}

/** Where a scope's records are: its project (source) and space folder, and its record folder. */
export type ScopePlace =
  | { readonly kind: 'org' }
  | { readonly kind: 'space'; readonly projectKey: string; readonly spaceName: string }
  | {
      readonly kind: 'intent';
      readonly projectKey: string;
      readonly spaceName: string;
      readonly dirName: string;
    };

/**
 * The issue's owner by path: a file inside aidlc/spaces/<space>/intents/<folder>/ belongs to
 * that intent (and its space), any other path under aidlc/spaces/<space>/ to the space, and
 * every other path to the whole source.
 */
function ownerOf(path: string): { space: string | null; intent: string | null } {
  const parts = path.split('/');
  if (parts[0] !== 'aidlc' || parts[1] !== 'spaces' || !parts[2] || parts.length < 4) {
    return { space: null, intent: null };
  }
  const intent = parts[3] === 'intents' && parts.length >= 6 ? (parts[4] ?? null) : null;
  return { space: parts[2], intent };
}

/**
 * BR322.3: the read state of one scope (the decision table, line by line). `stillReading` says
 * some source is still being read with no data yet (U31 first real-mode read): a scope that has
 * no source only for that reason is partial, not unreadable - its data may still arrive.
 */
export function readStateOf(
  place: ScopePlace,
  sources: readonly SourceFacts[],
  issues: readonly IssueFacts[],
  stillReading = false,
): AnomalyReadState {
  if (place.kind === 'org') {
    if (sources.length === 0) return stillReading ? 'partial' : 'unreadable';
    if (sources.every((s) => s.status === 'failed')) return 'unreadable';
    if (sources.some((s) => s.status === 'failed') || issues.length > 0) return 'partial';
    return 'complete';
  }
  const own = sources.filter((s) => s.projectKey === place.projectKey);
  if (own.length === 0) return stillReading ? 'partial' : 'unreadable';
  if (own.every((s) => s.status === 'failed')) return 'unreadable';
  const ids = new Set(own.map((s) => s.sourceId));
  const mine = issues.filter((i) => ids.has(i.sourceId));
  const hit = mine.some((i) => {
    const owner = ownerOf(i.filePath);
    if (place.kind === 'space') return owner.space === null || owner.space === place.spaceName;
    if (owner.space !== place.spaceName) return false;
    // The intent's own folder, or the space outside every intent folder.
    return owner.intent === null || owner.intent === place.dirName;
  });
  return hit ? 'partial' : 'complete';
}

/** C48 data of one scope; an unreadable scope has no items (BR322.3). */
export function answerOf(
  scope: AnomalyScopeRef,
  items: readonly Anomaly[],
  readState: AnomalyReadState,
): AnomalyList {
  if (readState === 'unreadable') {
    return { scope, items: [], total: 0, counts: { high: 0, medium: 0, low: 0 }, readState };
  }
  return {
    scope,
    items: items.length > ANSWER_ITEMS_LIMIT ? items.slice(0, ANSWER_ITEMS_LIMIT) : items,
    total: items.length,
    counts: countsOf(items),
    readState,
  };
}
