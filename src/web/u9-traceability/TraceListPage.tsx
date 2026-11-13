// U9 TraceListPage (route /trace, menu "추적"; BR93.4; AC1.4.1), reshaped by U20 into a
// master-detail (BR124.1-BR124.4; US7.1-US7.3): the Cloudscape table of every intent stays in
// the server's order, 50 rows a page. Each row gains a toggle control in the first cell
// (aria-expanded, aria-controls, Enter/Space) and a ROW CLICK now toggles the expansion -
// navigation stays on the intent link and on the full-detail link inside the expanded area
// (AC1.4.2 moved there). One row expands at a time; the expanded detail renders in a labelled
// region directly below the table (Cloudscape Table has no full-width row detail): the three
// TraceGauges, the broken count, the full-detail link and the existing TraceTree over that
// intent's C15 roots + C16 lazy nodes - exactly one C15 request per expansion, one again on
// re-expansion (no client cache, NFR1.202). A failed C15/C16 shows inside the region with
// [다시 시도]; the list stays (NFR6.202). Per-surface not-yet display (BR124.4): the ratio
// columns say "아직 추적 전" and the broken column is empty; the expanded area shows the waiting
// message instead of the gauges and no broken count; the tree nodes are unchanged. Expansion is
// screen state only - no address, no storage (NFR5.201).
// U26 (BR242.1-BR242.4, BR243.1-BR243.2; C46): a before-tracing row leads with a neutral text
// badge "도입 전" in front of the intent name (the name and the badge are the row's main marks);
// the three ratio cells show the plain "n/m" in secondary text with no progress bar, and the
// broken cell shows the count in secondary text (shown, not hidden - FR6.3). No other wording.
// Only the known value changes the row: any other value (traced, not-yet, none, or one this
// screen does not know) draws exactly as before, and the expanded detail is unchanged.
// U38 (BR381.2, BR381.4, BR384.1-BR384.5, BR385.2; AC6.4.2, AC6.4.3): the shared PageHeader is
// drawn apart from the table, so the page keeps its one h1 when the list fails; the list is the
// full-page table with an h2 header, its toggle and intent columns stay put while it scrolls
// sideways (first: 2). A row whose cells are all empty for one reason says that reason once, as
// a tinted badge beside the name - "추적 정보 없음" (trace.not-applicable) and "아직 추적 전"
// (trace.in-progress) - and its four value cells are the empty mark. The before-tracing row keeps
// its values (U26 BR242.2); only its badge becomes the tinted trace.deferred badge. The NFR Met
// cell is the one-line GaugeCell (same percent as the ProgressBar it replaces); the number
// columns are end-aligned number cells.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Spinner from '@cloudscape-design/components/spinner';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import { useCallback, useEffect, useState } from 'react';
import type { Envelope, TraceListRow, TraceView } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { navigate } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import {
  EmptyCell,
  GaugeCell,
  NumberCell,
  NumberHeader,
  StatusBadge,
  TraceGauge,
  type SemanticMeaning,
} from '../app-shell/visual/index.ts';
import { fetchTrace, fetchTraceList, fetchTraceNodes, traceTabHref, useLoad } from './api.ts';
import { TraceTree } from './TraceTree.tsx';

export const TRACE_PATH = '/trace';
export const LIST_PAGE_SIZE = 50;
const REGION_ID = 'u20-trace-detail-region';

const ratio = (t: Translate, g: { numerator: number; denominator: number } | undefined): string =>
  g ? t('u9.list.ratio', { n: g.numerator, m: g.denominator }) : '';

/** The selected row and how often it was opened (a new epoch asks C15 again, NFR1.202). */
interface Expansion {
  readonly key: string;
  readonly epoch: number;
}

function columns(
  t: Translate,
  expandedKey: string | null,
  onToggle: (intentKey: string) => void,
): TableProps.ColumnDefinition<TraceListRow>[] {
  // U38 (BR384.4): a row without trace or not yet traced says its reason once (the badge beside
  // the name, rowReason) and its four value cells are the empty mark. BR124.4's "아직 추적 전"
  // stays the not-yet row's words, now in that one badge.
  const emptyRow = (row: TraceListRow) => rowReason(row) !== null;
  // BR242.2: before-tracing ratio cells - the plain ratio in secondary text, never a bar.
  const beforeRatio = (
    row: TraceListRow,
    g: { numerator: number; denominator: number } | undefined,
  ) =>
    row.traceState === 'before-tracing' ? (
      <Box color="text-body-secondary" data-testid="u26-before-ratio">
        {ratio(t, g)}
      </Box>
    ) : null;
  const ratioCell = (
    row: TraceListRow,
    g: { numerator: number; denominator: number } | undefined,
  ) => (
    <NumberCell>
      {emptyRow(row) || !g ? <EmptyCell /> : (beforeRatio(row, g) ?? ratio(t, g))}
    </NumberCell>
  );
  return [
    {
      id: 'toggle',
      header: t('u9.list.col.toggle'),
      cell: (row) => {
        const expanded = expandedKey === row.intentKey;
        return (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={expanded ? REGION_ID : undefined}
            aria-label={t('u9.list.toggle', { intent: row.label })}
            data-testid="u20-row-toggle"
            onClick={(event) => {
              // The row click itself also toggles (BR124.1); stop it here so one press is one toggle.
              event.stopPropagation();
              onToggle(row.intentKey);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 'var(--atlas-space-xxs) var(--atlas-space-xxs)',
            }}
          >
            <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
          </button>
        );
      },
    },
    {
      id: 'intent',
      header: t('u9.list.col.intent'),
      isRowHeader: true,
      cell: (row) => (
        <SpaceBetween direction="horizontal" size="xs">
          {/* BR242.1: the badge leads, in front of the name; BR242.3: the badge text only.
              U38 (BR385.2): the tinted trace.deferred status badge. */}
          {row.traceState === 'before-tracing' && (
            <span data-testid="u26-before-badge">
              <StatusBadge meaning="trace.deferred" text={t('u9.state.beforeTracing')} />
            </span>
          )}
          {/* U38 (BR384.4): the one reason of an all-empty row. */}
          {rowReason(row) !== null && (
            <span data-testid="u38-row-reason">
              <StatusBadge meaning={rowReason(row)!.meaning} text={t(rowReason(row)!.key)} />
            </span>
          )}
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
      header: <NumberHeader>{t('u9.list.col.topFr')}</NumberHeader>,
      cell: (row) => ratioCell(row, row.topFr),
    },
    {
      id: 'subFr',
      header: <NumberHeader>{t('u9.list.col.subFr')}</NumberHeader>,
      cell: (row) => ratioCell(row, row.subFr),
    },
    {
      id: 'nfr',
      header: t('u9.list.col.nfr'),
      // U38 (BR384.5): the one-line gauge cell, named like the ProgressBar it replaces.
      cell: (row) => {
        if (emptyRow(row) || !row.nfrMet) return <EmptyCell />;
        const before = beforeRatio(row, row.nfrMet);
        if (before) return before;
        return (
          <GaugeCell
            numerator={row.nfrMet.numerator}
            denominator={row.nfrMet.denominator}
            label={`${t('u9.list.col.nfr')} ${row.label}`}
          />
        );
      },
    },
    {
      id: 'broken',
      header: <NumberHeader>{t('u9.list.col.broken')}</NumberHeader>,
      // U26 BR242.2: before-tracing shows the count in plain secondary text (no emphasis, no
      // badge). U38 (BR384.4): no trace and not-yet rows show the empty mark.
      cell: (row) => (
        <NumberCell>
          {emptyRow(row) ? (
            <EmptyCell />
          ) : row.traceState === 'before-tracing' ? (
            <Box color="text-body-secondary" data-testid="u26-before-broken">
              {String(row.brokenCount)}
            </Box>
          ) : (
            String(row.brokenCount)
          )}
        </NumberCell>
      ),
    },
  ];
}

/**
 * U38 (BR384.4): the one reason of a row whose value cells are all empty for it - no trace at all
 * (trace.not-applicable, "추적 정보 없음") or not traced yet (trace.in-progress, "아직 추적 전") -
 * or null for a row with values (traced, before-tracing, or a state this screen does not know).
 */
export function rowReason(
  row: Pick<TraceListRow, 'hasTrace' | 'traceState'>,
): { meaning: SemanticMeaning; key: string } | null {
  if (!row.hasTrace) return { meaning: 'trace.not-applicable', key: 'u9.none' };
  if (row.traceState === 'not-yet') return { meaning: 'trace.in-progress', key: 'u9.state.notYet' };
  return null;
}

/** One expansion's C15 answer: exactly one request per epoch, one again on retry. */
function useExpandedTrace(intentKey: string, epoch: number) {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    key: string;
    answer: Envelope<TraceView> | null;
    failed: boolean;
  } | null>(null);
  const key = `${intentKey}#${epoch}#${tick}`;
  useEffect(() => {
    // No setState here before the answer: a stale `state.key !== key` already reads as loading.
    let active = true;
    fetchTrace(intentKey).then(
      (answer) => {
        if (active) setState({ key, answer, failed: false });
      },
      () => {
        if (active) setState({ key, answer: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
    // One request per expansion epoch and retry tick (NFR1.202).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const retry = useCallback(() => setTick((n) => n + 1), []);
  if (state === null || state.key !== key) return { phase: 'loading' as const, retry };
  if (state.failed || !state.answer) return { phase: 'error' as const, retry };
  return { phase: 'ready' as const, view: state.answer.data, retry };
}

/** The labelled region below the table (BR124.1): gauges, full-detail link and the chain tree. */
function ExpandedDetail({ intentKey, epoch }: { intentKey: string; epoch: number }) {
  const t = useT();
  const trace = useExpandedTrace(intentKey, epoch);
  const loadChildren = useCallback(
    (path: string, offset: number) => fetchTraceNodes(intentKey, path, offset).then((r) => r.data),
    [intentKey],
  );
  const href = traceTabHref(intentKey);
  const detailLink = (
    <Link
      href={href}
      onFollow={(event) => {
        event.preventDefault();
        navigate(href);
      }}
      data-testid="u20-detail-link"
    >
      {t('u9.detail.link')}
    </Link>
  );
  if (trace.phase === 'loading') {
    return (
      <Box data-testid="u20-detail-loading">
        <Spinner /> {t('u9.loading')}
      </Box>
    );
  }
  if (trace.phase === 'error') {
    // NFR6.202: the failure stays inside the region; the list above is untouched.
    return (
      <SpaceBetween direction="horizontal" size="s" alignItems="center">
        <Box color="text-status-error" data-testid="u20-detail-error">
          {t('u9.error')}
        </Box>
        <Button onClick={trace.retry} data-testid="u20-detail-retry">
          {t('u9.retry')}
        </Button>
      </SpaceBetween>
    );
  }
  const view = trace.view;
  if (!view.hasTrace) {
    return (
      <SpaceBetween size="s">
        <Box color="text-body-secondary" data-testid="u20-detail-none">
          {t('u9.none.detail')}
        </Box>
        {detailLink}
      </SpaceBetween>
    );
  }
  const notYet = view.traceState === 'not-yet';
  const { topFr, subFr, nfr } = view.gauges;
  return (
    <SpaceBetween size="m">
      {notYet ? (
        // BR124.4: the waiting message instead of the three gauges, and no broken count.
        <Box data-testid="u20-detail-not-yet">{t('u9.state.notYet.detail')}</Box>
      ) : (
        <SpaceBetween size="s">
          <div data-testid="u20-detail-gauges">
            <ColumnLayout columns={3} minColumnWidth={200}>
              <TraceGauge
                title={t('u9.gauge.topFr')}
                numerator={topFr.numerator}
                denominator={topFr.denominator}
                caption={t('u9.gauge.frCaption')}
              />
              <TraceGauge
                title={t('u9.gauge.subFr')}
                numerator={subFr.numerator}
                denominator={subFr.denominator}
                caption={t('u9.gauge.frCaption')}
              />
              <TraceGauge
                title={t('u9.gauge.nfr')}
                numerator={nfr.numerator}
                denominator={nfr.denominator}
                caption={t('u9.gauge.nfrCaption')}
              />
            </ColumnLayout>
          </div>
          <Box color="text-body-secondary" data-testid="u20-detail-broken">
            {t('u9.badge.broken', { n: view.brokenCount })}
          </Box>
        </SpaceBetween>
      )}
      {detailLink}
      {/* BR124.1-BR124.2: the existing tree, keyboard behaviour unchanged; nodes unchanged even
          while not-yet (node statuses are not counts). */}
      <TraceTree roots={view.roots} loadChildren={loadChildren} />
    </SpaceBetween>
  );
}

export function TraceListPage() {
  const t = useT();
  const load = useCallback(() => fetchTraceList(), []);
  const list = useLoad('trace-list', load);
  const [page, setPage] = useState(1);
  const [expansion, setExpansion] = useState<Expansion | null>(null);
  const toggle = useCallback((intentKey: string) => {
    // One row at a time: re-selecting collapses, another row swaps (BR124.1). A new epoch on
    // every open asks C15 again (NFR1.202). Screen state only (NFR5.201).
    setExpansion((previous) =>
      previous?.key === intentKey ? null : { key: intentKey, epoch: (previous?.epoch ?? 0) + 1 },
    );
  }, []);
  const rows = list.phase === 'ready' ? list.value : [];
  const pages = Math.max(1, Math.ceil(rows.length / LIST_PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * LIST_PAGE_SIZE, current * LIST_PAGE_SIZE);
  const expandedRow = expansion ? rows.find((r) => r.intentKey === expansion.key) : undefined;
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u9.crumb.dashboard'), href: '/' },
        { text: t('u9.crumb.trace'), href: TRACE_PATH },
      ]}
    >
      <div data-testid="u9-list-page">
        <SpaceBetween size="l">
          <PageHeader title={t('u9.list.title')} description={t('u9.list.description')} />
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
            <>
              <Table
                data-testid="u9-list-table"
                variant="full-page"
                header={<Header variant="h2">{t('u9.list.table')}</Header>}
                stickyColumns={{ first: 2 }}
                trackBy="intentKey"
                items={shown}
                loading={list.phase === 'loading'}
                loadingText={t('u9.loading')}
                // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
                empty={
                  <LazyEmptyState
                    place="trace.list"
                    fallback={t('u9.list.empty')}
                    testId="u9-list-empty"
                  />
                }
                ariaLabels={{ tableLabel: t('u9.list.table') }}
                columnDefinitions={columns(t, expansion?.key ?? null, toggle)}
                onRowClick={({ detail }) => toggle(detail.item.intentKey)}
                pagination={
                  <Pagination
                    currentPageIndex={current}
                    pagesCount={pages}
                    onChange={({ detail }) => {
                      setPage(detail.currentPageIndex);
                      setExpansion(null);
                    }}
                    ariaLabels={{
                      nextPageLabel: t('u9.page.next'),
                      previousPageLabel: t('u9.page.previous'),
                      pageLabel: (n) => t('u9.page.page', { n }),
                    }}
                  />
                }
              />
              {expansion && expandedRow && (
                <section
                  id={REGION_ID}
                  aria-label={`${t('u9.detail.region')}: ${expandedRow.label}`}
                  data-testid="u20-trace-detail"
                >
                  <SpaceBetween size="s">
                    <Header variant="h2">{expandedRow.label}</Header>
                    <ExpandedDetail intentKey={expansion.key} epoch={expansion.epoch} />
                  </SpaceBetween>
                </section>
              )}
            </>
          )}
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
