// U19 explorer panel store (BR119.2, BR121.2, performance-design.md section 3): a small
// external store holding the VERIFIED selection and the data slices the detail panel needs -
// written by ExplorerPage from answers it already has, read by ExplorerDetailPanel and by the
// split panel registration's useAvailable. The panel never re-requests what the page fetched.
// ExplorerPage clears the store on unmount and replaces it on scope change, so leaving /explore
// makes useAvailable() false and no stale slice ever counts as available. Memory only (NFR5.191).
import { useSyncExternalStore } from 'react';
import type {
  Envelope,
  IntentDetail,
  IntentSummary,
  SpaceSummary,
} from '../../shared/contracts/index.ts';
import type { TreeData } from './ExplorerTree.tsx';
import type { Scope } from './scope.ts';

/** The owner id of the explorer's split panel registration (opaque to the shell). */
export const EXPLORER_PANEL_OWNER = 'u1-explorer';

export type ExplorerPanelLevel = 'org' | 'project' | 'space' | 'intent';

/** A selection that exists in the loaded data (a not-found key is no selection, BR121.2). */
export interface ExplorerPanelSelection {
  readonly level: ExplorerPanelLevel;
  readonly key: string;
  readonly name: string;
}

/** The functional-spec section 2 slices, all reused from answers the page already holds. */
export interface ExplorerPanelData {
  readonly selection: ExplorerPanelSelection;
  /** Org: projectsByOrg[orgKey].length (tree). */
  readonly projectCount?: number;
  /** Org: sum of spacesByProject over the org's projects; project: that project's count. */
  readonly spaceCount?: number;
  /** Org / project: the body list's meta.page.total (null while that answer is loading). */
  readonly intentTotal?: number | null;
  /** Project: the tree's SpaceSummary[] (name + intentCount). */
  readonly spaces?: readonly SpaceSummary[];
  /** Space: that team's intentCount from the tree. */
  readonly spaceIntentCount?: number;
  /** Space: the first rows of the body list (the list IS that team's intents). */
  readonly intents?: readonly IntentSummary[];
  /** Intent: the already-fetched detail (IntentDetailHeader reuses it). */
  readonly detail?: IntentDetail;
}

let state: ExplorerPanelData | null = null;
// A selection whose data is still loading (review fix, Major 1): the explorer must stay
// available through that gap, or the shell hands the panel to the other owner mid-selection.
let pending = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function getExplorerPanelState(): ExplorerPanelData | null {
  return state;
}

/** Replaces the store (ExplorerPage's effect passes a memoized value, so no-ops are free). */
export function setExplorerPanelState(next: ExplorerPanelData | null): void {
  if (next === state) return;
  state = next;
  notify();
}

/** Marks a selection whose data is still loading (keeps the explorer available, BR121.2). */
export function setExplorerPanelPending(next: boolean): void {
  if (next === pending) return;
  pending = next;
  notify();
}

export function clearExplorerPanelState(): void {
  if (state === null && !pending) return;
  state = null;
  pending = false;
  notify();
}

export function subscribeExplorerPanelState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current store value (null = no verified selection). */
export function useExplorerPanelState(): ExplorerPanelData | null {
  return useSyncExternalStore(subscribeExplorerPanelState, getExplorerPanelState);
}

/**
 * BR121.2: the explorer side is available while a verified selection exists OR one is still
 * loading (the gap between a user selection and its data must not hand the panel over).
 * Never throws; outside /explore the store is empty, so this is false on every other screen.
 */
export function useExplorerPanelAvailable(): boolean {
  return useSyncExternalStore(subscribeExplorerPanelState, () => state !== null || pending);
}

/** True while a selection's data is loading (the panel shows its loading state then). */
export function useExplorerPanelPending(): boolean {
  return useSyncExternalStore(subscribeExplorerPanelState, () => pending);
}

/**
 * BR119.5 (review fix, Major 1): whether a URL restore / history move may open the panel.
 * Generic rule - no other unit's id is named (NFR11.191): a restore never steals the panel
 * while it is OPEN under a different owner (a running tour in front); a closed panel, or one
 * this unit already owns, is opened alongside the restored selection (AC1.2.1, AC1.2.2).
 * A stale foreign activeOwner left behind by a closed panel does not block the restore.
 */
export function shouldOpenOnRestore(
  panelOpen: boolean,
  activeOwner: string | null,
  own: string,
): boolean {
  return !(panelOpen && activeOwner !== null && activeOwner !== own);
}

export type ExplorerVerification =
  | { readonly kind: 'none' }
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'selected'; readonly data: ExplorerPanelData };

export interface ExplorerVerificationInput {
  readonly scope: Scope;
  readonly tree: TreeData | null;
  /** The latest body list answer (may belong to the previous scope while loading). */
  readonly list: Envelope<IntentSummary[]> | null;
  readonly listLoading: boolean;
  readonly detail: IntentDetail | null;
  readonly detailLoading: boolean;
  readonly detailNotFound: boolean;
  /** The display name of the unassigned organization (message, BR5.1). */
  readonly unassignedLabel: string;
}

/** How many intents the space-level panel lists (functional-spec section 2). */
export const PANEL_INTENT_ROWS = 10;

const LIST_SLICES = (input: ExplorerVerificationInput) => ({
  intentTotal: input.listLoading ? null : (input.list?.meta.page?.total ?? null),
});

/**
 * BR119.2, BR121.2: verifies the URL keys against the loaded data and assembles the panel's
 * data slices (functional-spec section 2 - every value reused from answers the page holds).
 * The deepest key decides the level; a key the data does not hold is `not-found` (no selection).
 */
export function verifyExplorerSelection(input: ExplorerVerificationInput): ExplorerVerification {
  const { scope, tree } = input;
  if (scope.intentKey) {
    if (input.detail && input.detail.intentKey === scope.intentKey) {
      return {
        kind: 'selected',
        data: {
          selection: { level: 'intent', key: scope.intentKey, name: input.detail.label },
          detail: input.detail,
        },
      };
    }
    if (input.detailNotFound) return { kind: 'not-found' };
    return { kind: 'loading' };
  }
  if (!scope.orgKey && !scope.projectKey && !scope.spaceKey) return { kind: 'none' };
  if (tree === null) return { kind: 'loading' };
  if (scope.spaceKey) {
    const space = Object.values(tree.spacesByProject)
      .flat()
      .find((s) => s.spaceKey === scope.spaceKey);
    if (!space) return { kind: 'not-found' };
    return {
      kind: 'selected',
      data: {
        selection: { level: 'space', key: space.spaceKey, name: space.name },
        spaceIntentCount: space.intentCount,
        ...(input.listLoading
          ? {}
          : { intents: (input.list?.data ?? []).slice(0, PANEL_INTENT_ROWS) }),
      },
    };
  }
  if (scope.projectKey) {
    const project = Object.values(tree.projectsByOrg)
      .flat()
      .find((p) => p.projectKey === scope.projectKey);
    if (!project) return { kind: 'not-found' };
    const spaces = tree.spacesByProject[project.projectKey] ?? [];
    return {
      kind: 'selected',
      data: {
        selection: { level: 'project', key: project.projectKey, name: project.name },
        spaceCount: spaces.length,
        spaces,
        ...LIST_SLICES(input),
      },
    };
  }
  const org = tree.orgs.find((o) => o.orgKey === scope.orgKey);
  if (!org) return { kind: 'not-found' };
  const projects = tree.projectsByOrg[org.orgKey] ?? [];
  return {
    kind: 'selected',
    data: {
      selection: {
        level: 'org',
        key: org.orgKey,
        name: org.isUnassigned ? input.unassignedLabel : org.displayName,
      },
      projectCount: projects.length,
      spaceCount: projects.reduce(
        (sum, p) => sum + (tree.spacesByProject[p.projectKey]?.length ?? 0),
        0,
      ),
      ...LIST_SLICES(input),
    },
  };
}
