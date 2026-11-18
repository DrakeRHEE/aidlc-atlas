// Intent list (BR5.2, BR5.4, BR5.6): server order, 20 per page, status as icon + text,
// start time in this computer's time zone. Record text is rendered only as React text (BR5.5).
// U38 (BR381.4, BR384.3, BR384.6; AC6.4.4): the list header is an h2 (the explorer's h1 is the
// page head now); the name column stays put while the table scrolls sideways; an empty cell is
// the one empty mark; the "소속" column wraps (wrapLines) and the other columns keep a minimum
// width, so every column fits beside the tree (320 px since U42) at 1440 px.
// U42 (BR424.1, requester FD Q3 B; performance-design.md PD-6): the page's notice (the first
// screen's empty-state kit, or the not-found line) goes into the table's filter place, so it is
// inside the table container right under the h2 head and above the first row. While a new list
// loads only the rows dim and only the table is busy; the notice keeps its colours.
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import {
  PAGE_SIZE,
  UNASSIGNED_ORG_KEY,
  type Envelope,
  type IntentSummary,
} from '../../shared/contracts/index.ts';
import { useEffect, useRef, type ReactNode } from 'react';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { followHandler, navigate } from '../app-shell/router.ts';
import { cellNode } from '../app-shell/visual/index.ts';
import { catalogLang, formatDateTime } from './format.ts';
import { scopeHref, type Scope } from './scope.ts';
import { StatusLabel } from './StatusLabel.tsx';

export interface IntentListProps {
  readonly scope: Scope;
  /** Latest list response; null before the first one arrives. */
  readonly response: Envelope<IntentSummary[]> | null;
  /** True while the response for the current scope has not arrived yet. */
  readonly loading: boolean;
  /** U19 (BR119.5): called when an intent is chosen (the page opens its detail panel). */
  readonly onSelect?: () => void;
  /** U42 (BR424.1): drawn in the table's filter place, between the head and the rows. */
  readonly notice?: ReactNode;
}

export function intentHref(intent: IntentSummary): string {
  return scopeHref({
    orgKey: intent.orgKey,
    projectKey: intent.projectKey,
    spaceKey: intent.spaceKey,
    intentKey: intent.intentKey,
  });
}

function useColumns(onSelect?: () => void): TableProps.ColumnDefinition<IntentSummary>[] {
  const t = useT();
  const lang = catalogLang(t);
  const orgName = (i: IntentSummary) =>
    i.orgKey === UNASSIGNED_ORG_KEY ? t('u1.tree.unassigned') : i.orgName;
  return [
    {
      id: 'name',
      header: t('u1.list.column.name'),
      minWidth: 140,
      cell: (i) => (
        <Link
          href={intentHref(i)}
          onFollow={(event) => {
            followHandler(intentHref(i))(event);
            onSelect?.();
          }}
          data-testid="intent-list-name-link"
        >
          {i.label}
        </Link>
      ),
      isRowHeader: true,
    },
    {
      id: 'scope',
      header: t('u1.list.column.scope'),
      minWidth: 80,
      cell: (i) => cellNode(i.scope),
    },
    {
      id: 'status',
      header: t('u1.list.column.status'),
      minWidth: 110,
      cell: (i) => <StatusLabel status={i.status} />,
    },
    {
      id: 'stage',
      header: t('u1.list.column.stage'),
      minWidth: 120,
      cell: (i) => cellNode(i.currentStage),
    },
    {
      id: 'started',
      header: t('u1.list.column.started'),
      minWidth: 140,
      cell: (i) => cellNode(formatDateTime(i.startedAt, '', lang)),
    },
    {
      id: 'context',
      header: t('u1.list.column.context'),
      cell: (i) => `${orgName(i)} › ${i.projectName} › ${i.spaceName}`,
    },
  ];
}

export function IntentList({ scope, response, loading, onSelect, notice }: IntentListProps) {
  const t = useT();
  const columns = useColumns(onSelect);
  // PD-6: the busy state belongs to the table, not to the notice in its filter place; the
  // Cloudscape Table takes no aria-busy property, so it is set on its table element.
  const root = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    root.current?.querySelector('table')?.setAttribute('aria-busy', String(loading));
  });
  const items = response?.data ?? [];
  const page = response?.meta.page ?? { page: scope.page, pageSize: PAGE_SIZE, total: 0 };
  const pagesCount = Math.max(1, Math.ceil(page.total / page.pageSize));
  const from = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const to = Math.min(page.total, page.page * page.pageSize);
  const emptyKey = scope.spaceKey ? 'u1.list.emptyTeam' : 'u1.list.empty';

  return (
    <div
      ref={root}
      className={loading && response ? 'u1-intent-list--dimmed' : undefined}
      data-testid="intent-list"
    >
      <Table
        variant="container"
        filter={notice}
        trackBy="intentKey"
        items={items}
        columnDefinitions={columns}
        stickyColumns={{ first: 1 }}
        wrapLines
        loading={loading && !response}
        loadingText={t('u1.list.loading')}
        // U46 (BR461.1, BR462.1): the empty-state kit; the list still picks the sentence.
        empty={
          <LazyEmptyState
            place="explorer.intents"
            fallback={t(emptyKey)}
            testId="intent-list-empty"
          />
        }
        header={
          <Header
            // U38 (BR381.2): an h2 under the explorer's page head (it was the page's h1, U10).
            variant="h2"
            counter={`(${page.total})`}
            description={
              page.total > PAGE_SIZE
                ? t('u1.list.range', { total: page.total, from, to })
                : undefined
            }
          >
            {t('u1.list.header')}
          </Header>
        }
        pagination={
          page.total > PAGE_SIZE ? (
            <div data-testid="intent-list-pagination">
              <Pagination
                currentPageIndex={page.page}
                pagesCount={pagesCount}
                onChange={({ detail }) =>
                  navigate(scopeHref({ ...scope, page: detail.currentPageIndex }))
                }
              />
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
