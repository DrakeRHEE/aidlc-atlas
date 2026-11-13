// Intent list S4 (W15; BR21.1, BR21.2, US2.6): seven filters whose choices come from
// /intents/facets, kept in the address query (back, reload and links keep them), 20 per page
// with "1-20 of 48", an empty result with [Clear filters], and [Back to page 1] for a page
// past the last one. A start-date range whose start is after its end is a field error and
// no request is sent. U14 (BR100.2, BR101.1): the filters fold into one section (closed with
// no filter set) and the complete rows of the page show their stage progress (C29).
// U38 (BR381.2, BR381.4, BR384.1): the shared PageHeader (h1 + description) comes first and is
// drawn apart from the table, so it stays while the list loads; the filter section stays between
// it and the table; the table is the full-page variant with an h2 header ("목록", count and
// range), and its name column stays put while it scrolls sideways.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import DateRangePicker, {
  type DateRangePickerProps,
} from '@cloudscape-design/components/date-range-picker';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Pagination from '@cloudscape-design/components/pagination';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useState, type ReactNode } from 'react';
import {
  INTENT_STATUS_FILTERS,
  PAGE_SIZE,
  type FacetOption,
  type IntentFacets,
  type IntentStatusFilter,
  type IntentSummary,
} from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import {
  fetchFacets,
  fetchFilteredIntents,
  FILTER_KEYS,
  type FilterKey,
  type IntentQuery,
} from './api.ts';
import { useIntentColumns } from './IntentTable.tsx';
import { activeFilterCount } from './list-model.ts';
import { intentsHref, INTENTS_PATH } from './paths.ts';
import { useIntentProgress } from './ProgressCell.tsx';
import { useRequest } from './use-request.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NO_INTENTS: readonly IntentSummary[] = [];

export interface ParsedFilters {
  readonly filters: Partial<Record<FilterKey, string>>;
  readonly page: number;
  /** from > to: the field error of BR21.1 (no request is sent). */
  readonly dateError: boolean;
}

/** Reads the filters from the address query (only known keys and valid values). */
export function parseFilters(params: URLSearchParams): ParsedFilters {
  const filters: Partial<Record<FilterKey, string>> = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (!value) continue;
    if ((key === 'from' || key === 'to') && !DATE.test(value)) continue;
    if (key === 'status' && !(INTENT_STATUS_FILTERS as readonly string[]).includes(value)) continue;
    filters[key] = value;
  }
  const page = Number(params.get('page'));
  const dateError =
    filters.from !== undefined && filters.to !== undefined && filters.from > filters.to;
  return { filters, page: Number.isInteger(page) && page > 1 ? page : 1, dateError };
}

function hrefWith(filters: Partial<Record<FilterKey, string>>, page = 1): string {
  const query: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) query[key] = value;
  }
  if (page > 1) query.page = String(page);
  return intentsHref(query);
}

function FilterSelect(props: {
  testId: string;
  label: string;
  value: string | undefined;
  options: readonly FacetOption[];
  onChange: (value: string | undefined) => void;
}) {
  const t = useT();
  const all: SelectProps.Option = { value: '', label: t('u3.filter.any') };
  const options: SelectProps.Option[] = [
    all,
    ...props.options.map((o) => ({
      value: o.value,
      label: o.label,
      ...(o.context ? { description: o.context } : {}),
    })),
  ];
  const selected = options.find((o) => o.value === (props.value ?? '')) ?? all;
  return (
    <FormField label={props.label}>
      <div data-testid={props.testId}>
        <Select
          selectedOption={selected}
          options={options}
          filteringType={options.length > 8 ? 'auto' : 'none'}
          onChange={({ detail }) => props.onChange(detail.selectedOption.value || undefined)}
        />
      </div>
    </FormField>
  );
}

function Filters(props: { facets: IntentFacets | null; parsed: ParsedFilters }) {
  const t = useT();
  const { filters } = props.parsed;
  const facets = props.facets;
  const set = (key: FilterKey) => (value: string | undefined) =>
    navigate(hrefWith({ ...filters, [key]: value }));
  const values = (list: readonly string[] | undefined): FacetOption[] =>
    (list ?? []).map((v) => ({ value: v, label: v }));
  const statusOptions = (facets?.statuses ?? []).map((s: IntentStatusFilter) => ({
    value: s,
    label: t(`u3.filter.status.${s}`),
  }));
  const range: DateRangePickerProps.Value | null =
    filters.from || filters.to
      ? { type: 'absolute', startDate: filters.from ?? '', endDate: filters.to ?? '' }
      : null;
  return (
    <FilterSection activeCount={activeFilterCount(filters)}>
      <ColumnLayout columns={4} minColumnWidth={180}>
        <FilterSelect
          testId="filter-org"
          label={t('u3.filter.org')}
          value={filters.orgKey}
          options={facets?.orgs ?? []}
          onChange={set('orgKey')}
        />
        <FilterSelect
          testId="filter-project"
          label={t('u3.filter.project')}
          value={filters.projectKey}
          options={facets?.projects ?? []}
          onChange={set('projectKey')}
        />
        <FilterSelect
          testId="filter-space"
          label={t('u3.filter.space')}
          value={filters.spaceKey}
          options={facets?.spaces ?? []}
          onChange={set('spaceKey')}
        />
        <FilterSelect
          testId="filter-status"
          label={t('u3.filter.status')}
          value={filters.status}
          options={statusOptions}
          onChange={set('status')}
        />
        <FilterSelect
          testId="filter-scope"
          label={t('u3.filter.scope')}
          value={filters.scope}
          options={values(facets?.scopes)}
          onChange={set('scope')}
        />
        <FilterSelect
          testId="filter-harness"
          label={t('u3.filter.harness')}
          value={filters.harness}
          options={values(facets?.harnesses)}
          onChange={set('harness')}
        />
        <FormField
          label={t('u3.filter.dates')}
          errorText={props.parsed.dateError ? t('u3.filter.dateError') : undefined}
        >
          <div data-testid="filter-dates">
            <DateRangePicker
              value={range}
              dateOnly
              rangeSelectorMode="absolute-only"
              relativeOptions={[]}
              placeholder={t('u3.filter.datePlaceholder')}
              isValidRange={(value) =>
                value?.type === 'absolute' && value.startDate > value.endDate
                  ? { valid: false, errorMessage: t('u3.filter.dateError') }
                  : { valid: true }
              }
              onChange={({ detail }) => {
                const v = detail.value;
                navigate(
                  hrefWith({
                    ...filters,
                    from:
                      v?.type === 'absolute' ? v.startDate.slice(0, 10) || undefined : undefined,
                    to: v?.type === 'absolute' ? v.endDate.slice(0, 10) || undefined : undefined,
                  }),
                );
              }}
            />
          </div>
        </FormField>
      </ColumnLayout>
    </FilterSection>
  );
}

/**
 * U14 (BR100.2, AC8.1.2): the filters fold into one section, closed when the address sets no
 * filter and open when it sets any; its header says how many are set ("필터 · 2개 적용"). The
 * person's own open or close holds while this screen stays (also when the filters change).
 */
function FilterSection(props: { activeCount: number; children: ReactNode }) {
  const t = useT();
  const [chosen, setChosen] = useState<boolean | null>(null);
  const expanded = chosen ?? props.activeCount > 0;
  return (
    <div data-testid="u3-filter-section">
      <ExpandableSection
        variant="container"
        headerText={
          props.activeCount > 0
            ? t('u3.filter.sectionApplied', { count: props.activeCount })
            : t('u3.filter.section')
        }
        expanded={expanded}
        onChange={({ detail }) => setChosen(detail.expanded)}
      >
        {props.children}
      </ExpandableSection>
    </div>
  );
}

export function IntentListPage() {
  const t = useT();
  const { params } = useLocationState();
  const parsed = parseFilters(params);
  const queryKey = JSON.stringify([parsed.filters, parsed.page]);
  const loadFacets = useCallback(() => fetchFacets(), []);
  const facets = useRequest('facets', loadFacets);
  // The query key is the request identity; the request is rebuilt from it.
  const loadList = useCallback(() => {
    const [filters, page] = JSON.parse(queryKey) as [Omit<IntentQuery, 'page'>, number];
    return fetchFilteredIntents({ ...filters, page });
  }, [queryKey]);
  const list = useRequest(parsed.dateError ? null : `intents:${queryKey}`, loadList);
  const response = list.stale;
  const meta = response?.meta.page ?? { page: parsed.page, pageSize: PAGE_SIZE, total: 0 };
  const items = parsed.dateError ? NO_INTENTS : (response?.data ?? NO_INTENTS);
  // U14 (BR101.1): the progress of the complete rows on this page, once the page is here.
  const progress = useIntentProgress(list.loading ? NO_INTENTS : items);
  const columns = useIntentColumns(['intentList.cost'], { progress });
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);
  const beyond = !list.loading && meta.total > 0 && items.length === 0;
  const pagesCount = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u3.crumb.dashboard'), href: '/' },
        { text: t('u3.crumb.intents'), href: INTENTS_PATH },
      ]}
    >
      <SpaceBetween size="l">
        <PageHeader title={t('u3.intents.title')} description={t('u3.intents.description')} />
        <Filters facets={facets.value?.data ?? null} parsed={parsed} />
        <div data-testid="u3-intent-list" aria-busy={list.loading}>
          <Table
            variant="full-page"
            trackBy="intentKey"
            items={[...items]}
            columnDefinitions={columns}
            stickyColumns={{ first: 1 }}
            loading={list.loading && response === null}
            loadingText={t('u3.loading')}
            header={
              <Header
                variant="h2"
                counter={`(${meta.total})`}
                description={
                  meta.total > 0 && !beyond ? (
                    <span data-testid="u3-intent-range">
                      {t('u3.intents.range', { total: meta.total, from, to })}
                    </span>
                  ) : undefined
                }
              >
                {t('u3.intents.listHeader')}
              </Header>
            }
            empty={
              beyond ? (
                <Box textAlign="center" data-testid="u3-intent-beyond">
                  <SpaceBetween size="s">
                    <span>{t('u3.intents.beyond')}</span>
                    <Button
                      onClick={() => navigate(hrefWith(parsed.filters))}
                      data-testid="u3-intent-first-page"
                    >
                      {t('u3.intents.firstPage')}
                    </Button>
                  </SpaceBetween>
                </Box>
              ) : (
                // U28 (BR263.2, BR263.4): the empty-state kit; [Clear filters] becomes its
                // action (`empty-state-action`) and keeps `u3-intent-clear` on the fallback line.
                <LazyEmptyState
                  place="intents.list"
                  fallback={t('u3.intents.empty')}
                  action={{
                    label: t('u3.filter.clear'),
                    onClick: () => navigate(INTENTS_PATH),
                    fallbackTestId: 'u3-intent-clear',
                  }}
                  testId="u3-intent-empty"
                />
              )
            }
            pagination={
              meta.total > PAGE_SIZE ? (
                <div data-testid="u3-intent-pagination">
                  <Pagination
                    currentPageIndex={meta.page}
                    pagesCount={pagesCount}
                    onChange={({ detail }) =>
                      navigate(hrefWith(parsed.filters, detail.currentPageIndex))
                    }
                  />
                </div>
              ) : undefined
            }
          />
        </div>
      </SpaceBetween>
    </ShellLayout>
  );
}
