// Team detail S3 (BR20.3, US2.5): the team name with its project (same-name teams of other
// projects stay apart, FR2.6), the organization, and the intent list (20 per page) with the
// C13 columns elapsed, cost and participants when a unit fills them.
// U38 (BR381.2): the title is the shared PageHeader; its description line is unchanged.
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback } from 'react';
import { PAGE_SIZE, UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, navigate, routeParam, useLocationState } from '../app-shell/router.ts';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import { fetchSpace } from './api.ts';
import { useTitleTarget } from '../app-shell/document-title.tsx';
import { useIntentColumns } from './IntentTable.tsx';
import { orgExplorerHref, projectHref } from './paths.ts';
import { useIntentProgress } from './ProgressCell.tsx';
import { NumberSlot } from './slots.tsx';
import { useRequest } from './use-request.ts';

const NO_INTENTS: readonly never[] = [];

export function SpaceDetailPage() {
  const t = useT();
  const { pathname, params } = useLocationState();
  const spaceKey = routeParam(pathname, 1);
  const pageParam = Number(params.get('page'));
  const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;
  const load = useCallback(() => fetchSpace(spaceKey ?? '', page), [spaceKey, page]);
  const request = useRequest(spaceKey === null ? null : `space:${spaceKey}:${page}`, load);
  const space = request.stale?.data ?? null;
  // U14: the completed rows' progress (C29) and the team name in the document title.
  const progress = useIntentProgress(space?.intents ?? NO_INTENTS);
  useTitleTarget(request.notFound ? null : (request.value?.data.name ?? null));
  const columns = useIntentColumns(
    ['space.intentList.elapsed', 'space.intentList.cost', 'space.intentList.participants'],
    { context: false, progress },
  );
  const meta = request.stale?.meta.page ?? { page, pageSize: PAGE_SIZE, total: 0 };
  const orgText = space
    ? space.orgKey === UNASSIGNED_ORG_KEY
      ? t('u3.unassigned')
      : space.orgName
    : '';
  const crumbs: Crumb[] = [{ text: t('u3.crumb.dashboard'), href: '/' }];
  if (space) {
    crumbs.push({ text: orgText, href: orgExplorerHref(space.orgKey) });
    crumbs.push({ text: space.projectName, href: projectHref(space.projectKey) });
    crumbs.push({ text: space.name, href: pathname });
  }
  const pagesCount = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  return (
    <ShellLayout breadcrumbs={crumbs}>
      <div data-testid="space-detail">
        {request.notFound || spaceKey === null ? (
          <Box data-testid="u3-not-found">{t('u3.notFound')}</Box>
        ) : space === null ? (
          <Box>{t('u3.loading')}</Box>
        ) : (
          <SpaceBetween size="l">
            <PageHeader
              title={
                <span data-testid="space-title">
                  {space.name} ({space.projectName})
                </span>
              }
              description={
                <SpaceBetween direction="horizontal" size="m">
                  <span>
                    {t('u3.space.project')}:{' '}
                    <Link
                      href={projectHref(space.projectKey)}
                      onFollow={followHandler(projectHref(space.projectKey))}
                      data-testid="space-project-link"
                    >
                      {space.projectName}
                    </Link>
                  </span>
                  <span data-testid="space-org">
                    {t('u3.space.org')}: {orgText}
                  </span>
                </SpaceBetween>
              }
            />
            {/* U32 (C59): the team's anomalies, under the header and above the intent table. */}
            <NumberSlot id="space-detail.briefing" context={{ spaceKey: space.spaceKey }} />
            <div data-testid="space-intents">
              <Table
                variant="container"
                trackBy="intentKey"
                items={[...space.intents]}
                columnDefinitions={columns}
                loading={request.loading && request.value === null && space.intents.length === 0}
                loadingText={t('u3.loading')}
                header={<Header counter={`(${meta.total})`}>{t('u3.space.intents')}</Header>}
                // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
                empty={
                  <LazyEmptyState
                    place="space.intents"
                    fallback={t('u3.space.empty')}
                    testId="space-empty"
                  />
                }
                pagination={
                  meta.total > PAGE_SIZE ? (
                    <Pagination
                      currentPageIndex={meta.page}
                      pagesCount={pagesCount}
                      onChange={({ detail }) =>
                        navigate(`${pathname}?page=${detail.currentPageIndex}`)
                      }
                    />
                  ) : undefined
                }
              />
            </div>
          </SpaceBetween>
        )}
      </div>
    </ShellLayout>
  );
}
