// U9 TraceListPage (route /trace, menu "추적"; BR93.4; AC1.4.1, AC1.4.2): a Cloudscape table of
// every intent in the server's order (most broken first, then by name), 50 rows a page. Columns:
// the intent ("✓ 완료" when complete), organization · project · team, top FR and sub FR linked
// ratios, NFR Met (number + ProgressBar with its value text) and the broken links. Rows without
// trace records say "추적 정보 없음" instead of numbers. A row click, or Enter on its link, opens
// /intents/<key>?tab=trace. A failed C17 shows an error and [다시 시도] on this page.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import { useCallback, useState } from 'react';
import type { TraceListRow } from '../../shared/contracts/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import { navigate } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { fetchTraceList, traceTabHref, useLoad } from './api.ts';

export const TRACE_PATH = '/trace';
export const LIST_PAGE_SIZE = 50;

const ratio = (t: Translate, g: { numerator: number; denominator: number } | undefined): string =>
  g ? t('u9.list.ratio', { n: g.numerator, m: g.denominator }) : '';

function columns(t: Translate): TableProps.ColumnDefinition<TraceListRow>[] {
  const none = (row: TraceListRow) =>
    row.hasTrace ? null : <Box color="text-body-secondary">{t('u9.none')}</Box>;
  return [
    {
      id: 'intent',
      header: t('u9.list.col.intent'),
      isRowHeader: true,
      cell: (row) => (
        <SpaceBetween direction="horizontal" size="xs">
          <Link
            href={traceTabHref(row.intentKey)}
            onFollow={(event) => {
              event.preventDefault();
              navigate(traceTabHref(row.intentKey));
            }}
            data-testid="u9-list-link"
          >
            {row.label}
          </Link>
          {row.completed && <span data-testid="u9-list-completed">{t('u9.list.completed')}</span>}
        </SpaceBetween>
      ),
    },
    {
      id: 'context',
      header: t('u9.list.col.context'),
      cell: (row) =>
        `${row.orgName ?? t('u9.list.unassigned')} · ${row.projectName} · ${row.spaceName}`,
    },
    {
      id: 'topFr',
      header: t('u9.list.col.topFr'),
      cell: (row) => none(row) ?? ratio(t, row.topFr),
    },
    {
      id: 'subFr',
      header: t('u9.list.col.subFr'),
      cell: (row) => none(row) ?? ratio(t, row.subFr),
    },
    {
      id: 'nfr',
      header: t('u9.list.col.nfr'),
      cell: (row) => {
        const empty = none(row);
        if (empty || !row.nfrMet) return empty;
        const { numerator, denominator } = row.nfrMet;
        const value = denominator === 0 ? 0 : Math.round((numerator / denominator) * 100);
        return (
          <ProgressBar
            value={value}
            additionalInfo={ratio(t, row.nfrMet)}
            ariaLabel={`${t('u9.list.col.nfr')} ${row.label}`}
          />
        );
      },
    },
    {
      id: 'broken',
      header: t('u9.list.col.broken'),
      cell: (row) => none(row) ?? String(row.brokenCount),
    },
  ];
}

export function TraceListPage() {
  const t = useT();
  const load = useCallback(() => fetchTraceList(), []);
  const list = useLoad('trace-list', load);
  const [page, setPage] = useState(1);
  const rows = list.phase === 'ready' ? list.value : [];
  const pages = Math.max(1, Math.ceil(rows.length / LIST_PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * LIST_PAGE_SIZE, current * LIST_PAGE_SIZE);
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u9.crumb.dashboard'), href: '/' },
        { text: t('u9.crumb.trace'), href: TRACE_PATH },
      ]}
    >
      <div data-testid="u9-list-page">
        <SpaceBetween size="m">
          <Header variant="h1" description={t('u9.list.description')}>
            {t('u9.list.title')}
          </Header>
          {list.phase === 'error' ? (
            <SpaceBetween direction="horizontal" size="s" alignItems="center">
              <Box color="text-status-error" data-testid="u9-list-error">
                {t('u9.error')}
              </Box>
              <Button onClick={list.retry} data-testid="u9-list-retry">
                {t('u9.retry')}
              </Button>
            </SpaceBetween>
          ) : (
            <Table
              data-testid="u9-list-table"
              variant="container"
              trackBy="intentKey"
              items={shown}
              loading={list.phase === 'loading'}
              loadingText={t('u9.loading')}
              empty={<Box>{t('u9.list.empty')}</Box>}
              ariaLabels={{ tableLabel: t('u9.list.table') }}
              columnDefinitions={columns(t)}
              onRowClick={({ detail }) => navigate(traceTabHref(detail.item.intentKey))}
              pagination={
                <Pagination
                  currentPageIndex={current}
                  pagesCount={pages}
                  onChange={({ detail }) => setPage(detail.currentPageIndex)}
                  ariaLabels={{
                    nextPageLabel: t('u9.page.next'),
                    previousPageLabel: t('u9.page.previous'),
                    pageLabel: (n) => t('u9.page.page', { n }),
                  }}
                />
              }
            />
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
