// In-house tool status table (W27; BR47.1, AC4.2.1-AC4.2.4, NFR1.55, NFR6.56): rows = projects (organization,
// then name), columns = catalog entries (name order), 50 projects per page from the server, an
// organization filter and a project filter kept in the address, an entry-name filter on the
// screen, and one line above the table with the unknown counts. There is no install, enable or
// apply button anywhere (the app only reads committed settings).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import TextFilter from '@cloudscape-design/components/text-filter';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PLUGIN_STATUS_PAGE_SIZE,
  UNASSIGNED_ORG_KEY,
  type PluginStatusRow,
} from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { followHandler, navigate } from '../../app-shell/router.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { fetchOrgs, fetchStatus, statusQueryString } from '../api.ts';
import { unknownSummary } from '../format.ts';
import { pluginsHref, projectHref, type PluginsLocation } from '../paths.ts';
import { StatusCell } from '../StatusCell.tsx';

interface OrgOption {
  readonly value: string;
  readonly label: string;
}

function useOrgOptions(): OrgOption[] {
  const t = useT();
  const { reportError } = useShell();
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  useEffect(() => {
    let active = true;
    fetchOrgs().then(
      (res) => {
        if (!active) return;
        setOrgs(
          res.data.map((o) => ({
            value: o.orgKey,
            label: o.orgKey === UNASSIGNED_ORG_KEY ? t('u6.unassigned') : o.displayName,
          })),
        );
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [reportError, t]);
  return orgs;
}

export function InternalStatusTable({ location }: { location: PluginsLocation }) {
  const t = useT();
  const [filter, setFilter] = useState('');
  const query = { orgKey: location.orgKey, projectKey: location.projectKey, page: location.page };
  const queryKey = statusQueryString(query);
  const load = useCallback(
    () =>
      fetchStatus({
        orgKey: location.orgKey,
        projectKey: location.projectKey,
        page: location.page,
      }),
    [location.orgKey, location.projectKey, location.page],
  );
  const status = useRequest(`u6:status:${queryKey}`, load);
  const orgs = useOrgOptions();
  const answer = status.value ?? status.stale;

  const entries = useMemo(() => answer?.data.entries ?? [], [answer]);
  const shown = useMemo(() => {
    const words = filter.trim().toLowerCase();
    return entries
      .map((e, index) => ({ ...e, index }))
      .filter((e) => words === '' || e.name.toLowerCase().includes(words));
  }, [entries, filter]);

  if (!answer) return <Box data-testid="u6-status-loading">{t('u6.loading')}</Box>;
  const { data, meta } = answer;
  const go = (change: Partial<PluginsLocation>): void =>
    navigate(pluginsHref({ ...location, tab: 'internal', page: 1, ...change }));
  const summary = unknownSummary(t, meta.unknownByReason);

  if (data.entries.length === 0) {
    return (
      // U46 (BR461.1, BR463.2, NFR3.464): the empty-state kit, and the catalog link right
      // under it as the link it was.
      <SpaceBetween size="s" data-testid="u6-status-empty">
        <LazyEmptyState place="governance.statusInternal" fallback={t('u6.status.empty')} />
        <Link
          href={pluginsHref({ tab: 'internal' })}
          onFollow={followHandler(pluginsHref({ tab: 'internal' }))}
          data-testid="u6-status-to-catalog"
        >
          {t('u6.status.toCatalog')}
        </Link>
      </SpaceBetween>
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
        <StatusCell
          projectKey={row.projectKey}
          catalogId={entry.catalogId}
          lines={row.cells[entry.index] ?? []}
        />
      ),
    })),
  ];
  const selectedOrg = orgs.find((o) => o.value === location.orgKey) ?? null;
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
        data-testid="u6-internal-status-table"
        variant="container"
        stickyHeader
        wrapLines
        items={[...data.rows]}
        trackBy="projectKey"
        columnDefinitions={columns}
        // U46 (BR461.1): the same place as the AI-DLC adoption table (the same sentence).
        empty={
          <LazyEmptyState
            place="governance.statusProjects"
            fallback={t('u6.status.noProjects')}
            testId="u6-status-no-projects"
          />
        }
        header={<Header variant="h2">{t('u6.internal.statusTitle')}</Header>}
        filter={
          <SpaceBetween direction="horizontal" size="s">
            <div data-testid="u6-status-org">
              <Select
                selectedOption={selectedOrg ?? { value: '', label: t('u6.status.allOrgs') }}
                onChange={({ detail }) => go({ orgKey: detail.selectedOption.value || undefined })}
                options={[{ value: '', label: t('u6.status.allOrgs') }, ...orgs]}
                ariaLabel={t('u6.status.org')}
              />
            </div>
            <TextFilter
              filteringText={filter}
              filteringPlaceholder={t('u6.status.filter')}
              filteringAriaLabel={t('u6.status.filterLabel')}
              onChange={({ detail }) => setFilter(detail.filteringText)}
              data-testid="u6-status-filter"
            />
          </SpaceBetween>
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
