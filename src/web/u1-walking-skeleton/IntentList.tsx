// Intent list (BR5.2, BR5.4, BR5.6): server order, 20 per page, status as icon + text,
// start time in this computer's time zone. Record text is rendered only as React text (BR5.5).
import Box from '@cloudscape-design/components/box';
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
import { useT } from '../app-shell/messages.ts';
import { followHandler, navigate } from '../app-shell/router.ts';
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
  const dash = t('u1.dash');
  const orgName = (i: IntentSummary) =>
    i.orgKey === UNASSIGNED_ORG_KEY ? t('u1.tree.unassigned') : i.orgName;
  return [
    {
      id: 'name',
      header: t('u1.list.column.name'),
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
    { id: 'scope', header: t('u1.list.column.scope'), cell: (i) => i.scope || dash },
    {
      id: 'status',
      header: t('u1.list.column.status'),
      cell: (i) => <StatusLabel status={i.status} />,
    },
    { id: 'stage', header: t('u1.list.column.stage'), cell: (i) => i.currentStage ?? dash },
    {
      id: 'started',
      header: t('u1.list.column.started'),
      cell: (i) => formatDateTime(i.startedAt, dash, lang),
    },
    {
      id: 'context',
      header: t('u1.list.column.context'),
      cell: (i) => `${orgName(i)} › ${i.projectName} › ${i.spaceName}`,
    },
  ];
}

export function IntentList({ scope, response, loading, onSelect }: IntentListProps) {
  const t = useT();
  const columns = useColumns(onSelect);
  const items = response?.data ?? [];
  const page = response?.meta.page ?? { page: scope.page, pageSize: PAGE_SIZE, total: 0 };
  const pagesCount = Math.max(1, Math.ceil(page.total / page.pageSize));
  const from = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const to = Math.min(page.total, page.page * page.pageSize);
  const emptyKey = scope.spaceKey ? 'u1.list.emptyTeam' : 'u1.list.empty';

  return (
    <div
      className={loading && response ? 'atlas-dimmed' : undefined}
      aria-busy={loading}
      data-testid="intent-list"
    >
      <Table
        variant="container"
        trackBy="intentKey"
        items={items}
        columnDefinitions={columns}
        loading={loading && !response}
        loadingText={t('u1.list.loading')}
        empty={
          <Box textAlign="center" color="inherit" data-testid="intent-list-empty">
            {t(emptyKey)}
          </Box>
        }
        header={
          <Header
            // U10 (BR83.4, axe page-has-heading-one): the list title is the explorer's
            // level-one heading; the tag changes, the look stays.
            headingTagOverride="h1"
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
