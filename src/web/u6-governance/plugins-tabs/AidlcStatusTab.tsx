// AI-DLC adoption tab (mockups 4.2; BR127.1, BR128.1, AC5.1.1-AC5.1.9, AC5.4.1): rows are
// projects (organization, then name; 50 a page from the server), columns are AI-DLC plugin
// names (the union of the catalog and the compose stamps), and each cell holds the two axes and
// the type add-on per harness. The demo selector `u6-status-table` stays on THIS table, so
// scene 7 and the existing project links reach it. There is no install, compose or enable
// control anywhere (FR5.6).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import Pagination from '@cloudscape-design/components/pagination';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import TextFilter from '@cloudscape-design/components/text-filter';
import { useCallback, useMemo, useState } from 'react';
import {
  PLUGIN_STATUS_PAGE_SIZE,
  UNASSIGNED_ORG_KEY,
  type PluginStatusRow,
} from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { followHandler, navigate } from '../../app-shell/router.ts';
import Link from '@cloudscape-design/components/link';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { fetchStatus, statusQueryString } from '../api.ts';
import { unknownSummary } from '../format.ts';
import { pluginsHref, projectHref, type PluginsLocation } from '../paths.ts';
import { AdoptionCell } from './AdoptionCell.tsx';

export function AidlcStatusTab({ location }: { location: PluginsLocation }) {
  const t = useT();
  const [filter, setFilter] = useState('');
  const queryKey = statusQueryString({
    kind: 'aidlc',
    orgKey: location.orgKey,
    projectKey: location.projectKey,
    page: location.page,
  });
  const load = useCallback(
    () =>
      fetchStatus({
        kind: 'aidlc',
        orgKey: location.orgKey,
        projectKey: location.projectKey,
        page: location.page,
      }),
    [location.orgKey, location.projectKey, location.page],
  );
  const status = useRequest(`u6:aidlc-status:${queryKey}`, load);
  const answer = status.value ?? status.stale;
  const entries = useMemo(() => answer?.data.entries ?? [], [answer]);
  const shown = useMemo(() => {
    const words = filter.trim().toLowerCase();
    return entries
      .map((e, index) => ({ ...e, index }))
      .filter((e) => words === '' || e.name.toLowerCase().includes(words));
  }, [entries, filter]);

  if (!answer) return <Box data-testid="u6-adoption-loading">{t('u6.loading')}</Box>;
  const { data, meta } = answer;
  const go = (change: Partial<PluginsLocation>): void =>
    navigate(pluginsHref({ ...location, tab: 'status', page: 1, ...change }));
  const summary = unknownSummary(t, meta.unknownByReason);

  if (data.entries.length === 0) {
    return (
      // U46 (BR461.1): the empty-state kit, today's sentence as its title.
      <LazyEmptyState
        place="governance.adoption"
        fallback={t('u6.adoption.empty')}
        testId="u6-adoption-empty"
      />
    );
  }

  const columns: TableProps.ColumnDefinition<PluginStatusRow>[] = [
    {
      id: 'project',
      header: t('u6.status.col.project'),
      isRowHeader: true,
      cell: (row) => (
        <SpaceBetween size="xxxs">
          <Link
            href={projectHref(row.projectKey)}
            onFollow={followHandler(projectHref(row.projectKey))}
            data-testid="u6-status-project"
          >
            {row.label}
          </Link>
          <Box variant="small">
            {row.orgKey === UNASSIGNED_ORG_KEY ? t('u6.unassigned') : row.orgName}
          </Box>
        </SpaceBetween>
      ),
    },
    ...shown.map((entry): TableProps.ColumnDefinition<PluginStatusRow> => ({
      id: entry.catalogId,
      header: entry.name,
      cell: (row) => (
        <AdoptionCell
          projectKey={row.projectKey}
          catalogId={entry.catalogId}
          lines={row.cells[entry.index] ?? []}
        />
      ),
    })),
  ];
  const projectName = location.projectKey
    ? (data.rows.find((r) => r.projectKey === location.projectKey)?.label ?? location.projectKey)
    : null;

  return (
    <SpaceBetween size="m">
      <Box variant="small" data-testid="u6-status-note">
        {t('u6.status.note')}
      </Box>
      {summary !== null && <Box data-testid="u6-status-unknown-summary">{summary}</Box>}
      {projectName !== null && (
        <SpaceBetween direction="horizontal" size="xs" alignItems="center">
          <Box data-testid="u6-status-project-filter">
            {t('u6.status.project', { name: projectName })}
          </Box>
          <Button
            variant="inline-link"
            onClick={() => go({ projectKey: undefined })}
            data-testid="u6-status-all-projects"
          >
            {t('u6.status.allProjects')}
          </Button>
        </SpaceBetween>
      )}
      <Table
        data-testid="u6-status-table"
        variant="container"
        stickyHeader
        wrapLines
        items={[...data.rows]}
        trackBy="projectKey"
        columnDefinitions={columns}
        // U46 (BR461.1): the empty-state kit, today's sentence as its title.
        empty={
          <LazyEmptyState
            place="governance.statusProjects"
            fallback={t('u6.status.noProjects')}
            testId="u6-status-no-projects"
          />
        }
        header={<Header variant="h2">{t('u6.adoption.title')}</Header>}
        filter={
          <TextFilter
            filteringText={filter}
            filteringPlaceholder={t('u6.status.filter')}
            filteringAriaLabel={t('u6.status.filterLabel')}
            onChange={({ detail }) => setFilter(detail.filteringText)}
            data-testid="u6-status-filter"
          />
        }
        pagination={
          <Pagination
            currentPageIndex={meta.page.page}
            pagesCount={Math.max(1, Math.ceil(meta.page.totalRows / PLUGIN_STATUS_PAGE_SIZE))}
            onChange={({ detail }) => go({ page: detail.currentPageIndex })}
            ariaLabels={{
              nextPageLabel: `${t('u6.status.pagination')} +1`,
              previousPageLabel: `${t('u6.status.pagination')} -1`,
              pageLabel: (n) => `${t('u6.status.pagination')} ${n}`,
            }}
            data-testid="u6-status-pagination"
          />
        }
      />
    </SpaceBetween>
  );
}
