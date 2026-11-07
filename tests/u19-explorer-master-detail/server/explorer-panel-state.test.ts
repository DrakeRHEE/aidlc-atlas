// U19 explorer panel store and selection verification (BR119.2, BR119.3, BR121.2): the pure
// store operations (set, no-op set, clear, subscribe) and every verifyExplorerSelection branch
// over the functional-spec section 2 sources. Runs in the node project (no DOM).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Envelope, IntentDetail, IntentSummary } from '../../../src/shared/contracts/index.ts';
import {
  clearExplorerPanelState,
  getExplorerPanelState,
  setExplorerPanelState,
  subscribeExplorerPanelState,
  verifyExplorerSelection,
  PANEL_INTENT_ROWS,
  type ExplorerPanelData,
  type ExplorerVerificationInput,
} from '../../../src/web/u1-walking-skeleton/explorer-panel-state.ts';
import type { TreeData } from '../../../src/web/u1-walking-skeleton/ExplorerTree.tsx';
import { demoData, intent } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';

afterEach(() => clearExplorerPanelState());

const data = demoData();
const PLATFORM = 'github.com/demo-platform';
const ORDERS = `${PLATFORM}/orders`;
const PAYMENTS = `${ORDERS}/payments`;

function tree(): TreeData {
  const projectsByOrg: Record<string, typeof data.projects> = {};
  for (const org of data.orgs)
    projectsByOrg[org.orgKey] = data.projects.filter((p) => p.orgKey === org.orgKey);
  const spacesByProject: Record<string, typeof data.spaces> = {};
  for (const project of data.projects)
    spacesByProject[project.projectKey] = data.spaces
      .filter((s) => s.projectKey === project.projectKey)
      .map((s) => ({ ...s, intentCount: 4 }));
  return { orgs: data.orgs, projectsByOrg, spacesByProject };
}

const summaries: IntentSummary[] = data.intents.map(({ phaseProgress: _p, ...rest }) => rest);
const listOf = (rows: IntentSummary[], total: number): Envelope<IntentSummary[]> => ({
  data: rows,
  meta: {
    dataMode: 'demo',
    snapshotId: 's',
    readAt: 'now',
    partial: false,
    failedSources: [],
    page: { page: 1, pageSize: 20, total },
  },
});

function input(overrides: Partial<ExplorerVerificationInput>): ExplorerVerificationInput {
  return {
    scope: { page: 1 },
    tree: tree(),
    list: listOf(summaries, 42),
    listLoading: false,
    detail: null,
    detailLoading: false,
    detailNotFound: false,
    unassignedLabel: '미분류',
    ...overrides,
  };
}

describe('U19 verifyExplorerSelection (BR119.2, BR119.3)', () => {
  it('is none without keys and loading while the tree has not arrived', () => {
    expect(verifyExplorerSelection(input({}))).toEqual({ kind: 'none' });
    expect(
      verifyExplorerSelection(input({ scope: { orgKey: PLATFORM, page: 1 }, tree: null })),
    ).toEqual({ kind: 'loading' });
  });

  it('verifies an org against the tree: project count, team aggregate, list total', () => {
    const result = verifyExplorerSelection(input({ scope: { orgKey: PLATFORM, page: 1 } }));
    expect(result).toMatchObject({
      kind: 'selected',
      data: {
        selection: { level: 'org', key: PLATFORM, name: 'demo-platform' },
        projectCount: 1,
        spaceCount: 2,
        intentTotal: 42,
      },
    });
    // The unassigned organization takes the message label.
    const unassigned = verifyExplorerSelection(input({ scope: { orgKey: 'unassigned', page: 1 } }));
    expect(unassigned.kind === 'selected' && unassigned.data.selection.name).toBe('미분류');
    // The list total is null while the list answer still loads (card skeleton).
    const loading = verifyExplorerSelection(
      input({ scope: { orgKey: PLATFORM, page: 1 }, listLoading: true }),
    );
    expect(loading.kind === 'selected' && loading.data.intentTotal).toBeNull();
  });

  it('verifies a project: team count, teams list, list total; unknown key is not-found', () => {
    const result = verifyExplorerSelection(
      input({ scope: { orgKey: PLATFORM, projectKey: ORDERS, page: 1 } }),
    );
    expect(result).toMatchObject({
      kind: 'selected',
      data: {
        selection: { level: 'project', key: ORDERS, name: 'orders' },
        spaceCount: 2,
        intentTotal: 42,
      },
    });
    expect(result.kind === 'selected' && result.data.spaces?.map((s) => s.name)).toEqual([
      'payments',
      'default',
    ]);
    expect(
      verifyExplorerSelection(input({ scope: { projectKey: 'github.com/x/none', page: 1 } })),
    ).toEqual({ kind: 'not-found' });
  });

  it('verifies a team: the tree intentCount and the first list rows only when loaded', () => {
    const many = Array.from({ length: 15 }, (_, i) =>
      intent(data.spaces[0]!, 'demo-platform', `job-${i}`),
    ).map(({ phaseProgress: _p, ...rest }) => rest);
    const result = verifyExplorerSelection(
      input({ scope: { spaceKey: PAYMENTS, page: 1 }, list: listOf(many, 15) }),
    );
    expect(result).toMatchObject({
      kind: 'selected',
      data: { selection: { level: 'space', key: PAYMENTS }, spaceIntentCount: 4 },
    });
    expect(result.kind === 'selected' && result.data.intents).toHaveLength(PANEL_INTENT_ROWS);
    const loading = verifyExplorerSelection(
      input({ scope: { spaceKey: PAYMENTS, page: 1 }, listLoading: true }),
    );
    expect(loading.kind === 'selected' && loading.data.intents).toBeUndefined();
    expect(
      verifyExplorerSelection(input({ scope: { spaceKey: 'github.com/x/none/d', page: 1 } })),
    ).toEqual({ kind: 'not-found' });
  });

  it('verifies an intent through the fetched detail; 404 is not-found, pending is loading', () => {
    const detail: IntentDetail = data.intents[0]!;
    const selected = verifyExplorerSelection(
      input({ scope: { intentKey: detail.intentKey, page: 1 }, detail }),
    );
    expect(selected).toMatchObject({
      kind: 'selected',
      data: { selection: { level: 'intent', key: detail.intentKey, name: detail.label }, detail },
    });
    expect(
      verifyExplorerSelection(
        input({ scope: { intentKey: 'gone', page: 1 }, detailNotFound: true }),
      ),
    ).toEqual({ kind: 'not-found' });
    expect(
      verifyExplorerSelection(
        input({ scope: { intentKey: 'gone', page: 1 }, detailLoading: true }),
      ),
    ).toEqual({ kind: 'loading' });
    // A stale detail of another intent never verifies the new key.
    expect(
      verifyExplorerSelection(input({ scope: { intentKey: 'other', page: 1 }, detail })),
    ).toEqual({ kind: 'loading' });
  });
});

describe('U19 explorer panel store', () => {
  const sample: ExplorerPanelData = {
    selection: { level: 'org', key: 'k', name: 'n' },
  };

  it('sets, notifies subscribers once per change and skips no-op sets', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeExplorerPanelState(listener);
    setExplorerPanelState(sample);
    expect(getExplorerPanelState()).toBe(sample);
    expect(listener).toHaveBeenCalledTimes(1);
    setExplorerPanelState(sample);
    expect(listener).toHaveBeenCalledTimes(1);
    clearExplorerPanelState();
    expect(getExplorerPanelState()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    setExplorerPanelState(sample);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
