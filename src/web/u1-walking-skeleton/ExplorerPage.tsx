// Explorer screen (W4; U19 master-detail, BR119-BR120): the hierarchy tree in a resizable
// left pane of the body, the intent list for the chosen scope to its right, and the chosen
// target's summary in the shared split panel (ExplorerPanelBoundary, registered in
// register.ts). The sidebar holds only the menu (BR119.1). A user selection always calls
// open('u1-explorer'); URL restores and history moves open the panel only while the demo
// guide is not the active owner (BR119.5). F6 moves the focus between the tree and the panel
// (BR120.2) through one page-level keydown - no global listener.
// U38 (BR381.2, AC6.1.1): the page head (the shared PageHeader h1 and its one-line description)
// sits above the tree and the list; the list's own header is an h2 now.
// U42 (BR424.1, BR424.2; requester FD Q3 B, Q4 A): the first-screen notice and the not-found
// line move into the intent table container (its filter place), so nothing floats above the
// table; the tree pane starts at 320 px with a divider (u1.css). F6 and the panel are unchanged.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Spinner from '@cloudscape-design/components/spinner';
import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { useLocationState } from '../app-shell/router.ts';
import { useSplitPanel } from '../app-shell/shell-context.tsx';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import {
  EXPLORER_PANEL_OWNER,
  setExplorerPanelState,
  setExplorerPanelPending,
  clearExplorerPanelState,
  shouldOpenOnRestore,
  verifyExplorerSelection,
  type ExplorerPanelData,
} from './explorer-panel-state.ts';
import { ExplorerTree, type TreeData } from './ExplorerTree.tsx';
import { IntentList } from './IntentList.tsx';
import { parseScope, scopeHref, type Scope } from './scope.ts';
import { useExplorerData } from './use-explorer-data.ts';
import './u1.css';

/**
 * BR5.3: All > organization > project > team > intent, one step per chosen level. U3 (BR23.2)
 * puts the dashboard in front, since the explorer is now reached from it.
 */
function useCrumbs(scope: Scope, tree: TreeData | null, intentLabel: string | null): Crumb[] {
  const t = useT();
  const crumbs: Crumb[] = [
    { text: t('u1.breadcrumb.dashboard'), href: '/' },
    { text: t('u1.breadcrumb.all'), href: scopeHref({}) },
  ];
  const { orgKey, projectKey, spaceKey, intentKey } = scope;
  if (!orgKey) return crumbs;
  const org = tree?.orgs.find((o) => o.orgKey === orgKey);
  const orgText =
    orgKey === UNASSIGNED_ORG_KEY ? t('u1.tree.unassigned') : (org?.displayName ?? orgKey);
  crumbs.push({ text: orgText, href: scopeHref({ orgKey }) });
  if (!projectKey) return crumbs;
  const project = tree?.projectsByOrg[orgKey]?.find((p) => p.projectKey === projectKey);
  crumbs.push({ text: project?.name ?? projectKey, href: scopeHref({ orgKey, projectKey }) });
  if (!spaceKey) return crumbs;
  const space = tree?.spacesByProject[projectKey]?.find((s) => s.spaceKey === spaceKey);
  crumbs.push({ text: space?.name ?? spaceKey, href: scopeHref({ orgKey, projectKey, spaceKey }) });
  if (!intentKey) return crumbs;
  crumbs.push({
    text: intentLabel ?? intentKey.split('/').pop() ?? intentKey,
    href: scopeHref({ orgKey, projectKey, spaceKey, intentKey }),
  });
  return crumbs;
}

/** The scope the tree's selection mark sits on (an intent keeps its team node, BR119.5). */
function treeSelectionHref(scope: Scope): string | null {
  const { orgKey, projectKey, spaceKey } = scope;
  if (spaceKey) return scopeHref({ orgKey, projectKey, spaceKey });
  if (projectKey) return scopeHref({ orgKey, projectKey });
  if (orgKey) return scopeHref({ orgKey });
  return null;
}

function TreePane(props: {
  data: ReturnType<typeof useExplorerData>;
  scope: Scope;
  onSelect: () => void;
}) {
  const t = useT();
  const { data, scope, onSelect } = props;
  return (
    <div className="u1-explorer-tree-pane" data-testid="explorer-tree-pane">
      {data.tree ? (
        <ExplorerTree data={data.tree} scope={scope} onSelect={onSelect} />
      ) : data.treeFailed ? (
        // Failure isolation (mockups 11): the tree slot shows the error; the list stays.
        <SpaceBetween size="xs">
          <Box data-testid="explorer-tree-failed">{t('u1.tree.failed')}</Box>
          <Button onClick={data.retryTree} data-testid="explorer-tree-retry">
            {t('u1.tree.retry')}
          </Button>
        </SpaceBetween>
      ) : (
        <Box padding="l">
          <Spinner /> {t('u1.tree.loading')}
        </Box>
      )}
    </div>
  );
}

export function ExplorerPage() {
  const t = useT();
  const { params } = useLocationState();
  const scope = parseScope(params);
  const data = useExplorerData(scope);
  const panel = useSplitPanel();
  const { activeOwner, setTitle } = panel;
  const pageRef = useRef<HTMLDivElement | null>(null);

  const verification = useMemo(
    () =>
      verifyExplorerSelection({
        scope,
        tree: data.tree,
        list: data.list,
        listLoading: data.listLoading,
        detail: data.detail,
        detailLoading: data.detailLoading,
        detailNotFound: data.detailNotFound,
        unassignedLabel: t('u1.tree.unassigned'),
      }),
    // parseScope builds a new object per render; its keys are the real inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      scope.orgKey,
      scope.projectKey,
      scope.spaceKey,
      scope.intentKey,
      data.tree,
      data.list,
      data.listLoading,
      data.detail,
      data.detailLoading,
      data.detailNotFound,
      t,
    ],
  );
  const panelData: ExplorerPanelData | null =
    verification.kind === 'selected' ? verification.data : null;

  // The shared store: the panel and useAvailable read it; cleared when this page unmounts
  // (performance-design.md section 3 - no stale slice ever counts as available).
  useEffect(() => {
    setExplorerPanelState(panelData);
    // Review fix (Major 1, symptom A): a selection whose data is still loading keeps the
    // explorer available, so the shell never hands the panel over mid-selection.
    setExplorerPanelPending(verification.kind === 'loading');
  }, [panelData, verification.kind]);
  useEffect(() => () => clearExplorerPanelState(), []);

  // The per-owner panel header: "조직 · <name>" per level (BR119.2); cleared on unmount.
  useEffect(() => {
    setTitle(
      EXPLORER_PANEL_OWNER,
      panelData
        ? t(`u1.panel.title.${panelData.selection.level}`, { name: panelData.selection.name })
        : null,
    );
  }, [panelData, setTitle, t]);
  useEffect(() => () => setTitle(EXPLORER_PANEL_OWNER, null), [setTitle]);

  // BR119.5: URL restores (keyed first load, back/forward) open the panel alongside the
  // restored selection, but never steal it from the owner in front (review fix, Major 1:
  // the rule reads the panel state, not another unit's id - a stale foreign activeOwner on
  // a CLOSED panel no longer blocks restores after the tour ends). User selections call
  // open('u1-explorer') directly in their click handlers instead.
  const openedFor = useRef<string | null>(null);
  const selectionKey = panelData ? `${panelData.selection.level}:${panelData.selection.key}` : null;
  const { open, isOpen } = panel;
  useEffect(() => {
    if (selectionKey === null) {
      openedFor.current = null;
      return;
    }
    if (openedFor.current === selectionKey) return;
    openedFor.current = selectionKey;
    if (shouldOpenOnRestore(isOpen, activeOwner, EXPLORER_PANEL_OWNER)) open(EXPLORER_PANEL_OWNER);
  }, [selectionKey, activeOwner, isOpen, open]);

  const onUserSelect = () => open(EXPLORER_PANEL_OWNER);

  // BR120.2 (F6): tree -> panel root, inside the panel -> the selected tree item. One
  // page-level keydown; it unmounts with the page. Keys never go into selectors (NFR2.192):
  // the tree link is found by comparing href attributes.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'F6' || event.defaultPrevented) return;
    const root = pageRef.current;
    if (!(event.target instanceof HTMLElement) || root === null) return;
    const panelRoot = root.querySelector<HTMLElement>('[data-testid="explorer-panel-root"]');
    if (event.target.closest('[data-testid="explorer-panel-root"]')) {
      const wanted = treeSelectionHref(scope);
      if (wanted === null) return;
      for (const anchor of root.querySelectorAll<HTMLElement>('[data-testid="explorer-tree"] a')) {
        if (anchor.getAttribute('href') === wanted) {
          event.preventDefault();
          anchor.focus();
          return;
        }
      }
      return;
    }
    if (event.target.closest('[data-testid="explorer-tree"]') && panelRoot !== null) {
      event.preventDefault();
      panelRoot.focus();
    }
  };

  const crumbs = useCrumbs(scope, data.tree, data.detail?.label ?? null);
  const noDemo = data.tree !== null && data.tree.orgs.length === 0;
  // U42 (BR424.1, PD-6): the not-found line or the first screen's empty-state kit sits inside the
  // intent table container, under its head. With nothing chosen and no intent at all, the table's
  // own empty state says it and the first-screen kit is not drawn on top of it.
  const listEmpty = data.list !== null && data.list.data.length === 0;
  let notice;
  if (verification.kind === 'not-found') {
    notice = <Box data-testid="explorer-not-found">{t('u1.panel.notFound')}</Box>;
  } else if (verification.kind === 'none' && !listEmpty) {
    // U28 (BR263.1): the explorer's first screen draws the empty-state kit.
    notice = (
      <LazyEmptyState
        place="explorer.first"
        fallback={t('u1.panel.noSelection')}
        testId="explorer-no-selection"
      />
    );
  }
  return (
    <div className="u1-explorer-keys" ref={pageRef} onKeyDown={onKeyDown}>
      <ShellLayout breadcrumbs={crumbs}>
        <SpaceBetween size="l">
          <PageHeader title={t('u1.menu.explorer')} description={t('u1.explorer.description')} />
          {noDemo ? (
            // U46 (BR461.1, NFR3.463): the empty-state kit; its title is no heading, so the page
            // keeps the one h1 of its PageHeader (the old h2 is gone).
            <LazyEmptyState
              place="explorer.noDemo"
              fallback={t('u1.noDemo')}
              testId="explorer-no-demo"
            />
          ) : (
            <div className="u1-explorer-body">
              <TreePane data={data} scope={scope} onSelect={onUserSelect} />
              <div className="u1-explorer-main">
                <IntentList
                  scope={scope}
                  response={data.list}
                  loading={data.listLoading}
                  onSelect={onUserSelect}
                  notice={notice}
                />
              </div>
            </div>
          )}
        </SpaceBetween>
      </ShellLayout>
    </div>
  );
}
