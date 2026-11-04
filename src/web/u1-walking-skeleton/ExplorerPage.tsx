// Explorer screen (W4): tree on the left, breadcrumb path, and either the intent list for
// the chosen scope or the chosen intent's detail header. First screen = all intents (Q3).
import Box from '@cloudscape-design/components/box';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Spinner from '@cloudscape-design/components/spinner';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler, useLocationState } from '../app-shell/router.ts';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import { ExplorerTree, type TreeData } from './ExplorerTree.tsx';
import { IntentDetailHeader } from './IntentDetailHeader.tsx';
import { IntentList } from './IntentList.tsx';
import { parseScope, scopeHref, type Scope } from './scope.ts';
import { useExplorerData } from './use-explorer-data.ts';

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

function Content({ scope, data }: { scope: Scope; data: ReturnType<typeof useExplorerData> }) {
  const t = useT();
  if (data.tree !== null && data.tree.orgs.length === 0) {
    return (
      <Box variant="h2" textAlign="center" padding="xxl" data-testid="explorer-no-demo">
        {t('u1.noDemo')}
      </Box>
    );
  }
  if (scope.intentKey) {
    if (data.detail) {
      // U4: the full intent detail (timeline, graph, feed, outputs) is its own screen.
      const detailHref = `/intents/${encodeURIComponent(data.detail.intentKey)}`;
      return (
        <SpaceBetween size="s">
          <Link
            href={detailHref}
            onFollow={followHandler(detailHref)}
            data-testid="explorer-intent-detail-link"
          >
            {t('u1.summary.intentDetail')}
          </Link>
          <IntentDetailHeader intent={data.detail} />
        </SpaceBetween>
      );
    }
    if (data.detailLoading) return <Spinner size="large" />;
    return null;
  }
  return (
    <SpaceBetween size="s">
      <DetailLinks scope={scope} />
      <IntentList scope={scope} response={data.list} loading={data.listLoading} />
    </SpaceBetween>
  );
}

/** U3 (BR23.2): the chosen project or team links to its detail screen. */
function DetailLinks({ scope }: { scope: Scope }) {
  const t = useT();
  if (!scope.projectKey) return null;
  const projectHref = `/projects/${encodeURIComponent(scope.projectKey)}`;
  const spaceHref = scope.spaceKey ? `/spaces/${encodeURIComponent(scope.spaceKey)}` : null;
  return (
    <SpaceBetween direction="horizontal" size="m">
      <Link
        href={projectHref}
        onFollow={followHandler(projectHref)}
        data-testid="explorer-project-detail-link"
      >
        {t('u1.summary.projectDetail')}
      </Link>
      {spaceHref && (
        <Link
          href={spaceHref}
          onFollow={followHandler(spaceHref)}
          data-testid="explorer-space-detail-link"
        >
          {t('u1.summary.spaceDetail')}
        </Link>
      )}
    </SpaceBetween>
  );
}

export function ExplorerPage() {
  const t = useT();
  const { params } = useLocationState();
  const scope = parseScope(params);
  const data = useExplorerData(scope);
  const crumbs = useCrumbs(scope, data.tree, data.detail?.label ?? null);
  return (
    <ShellLayout
      breadcrumbs={crumbs}
      navigation={
        data.tree ? (
          <ExplorerTree data={data.tree} scope={scope} />
        ) : (
          <Box padding="l">
            <Spinner /> {t('u1.tree.loading')}
          </Box>
        )
      }
    >
      <Content scope={scope} data={data} />
    </ShellLayout>
  );
}
