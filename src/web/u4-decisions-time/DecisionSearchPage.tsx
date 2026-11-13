// Decision search S6 (W19; BR32, US2.11, NFR1.43): eight filters (words, person, organization,
// project, team, stage, kind, dates) kept in the address query, results newest first 20 per
// page, and a result opens the intent detail with that event open (?event=, BR32.2). Record
// text is text only; the answer shows its first 120 characters.
// U38 (BR381.2, BR384.1, BR384.3): the title is the shared PageHeader with a one-line
// description; the result table stays the container variant (it is the result under the search
// form, not a list screen); a hit without an answer shows the one empty mark.
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Form from '@cloudscape-design/components/form';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useState } from 'react';
import {
  DECISION_FILTER_KEYS,
  DECISION_LETTERS,
  DECISION_PAGE_SIZE,
  type DecisionHit,
} from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { followHandler, navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { cellNode } from '../app-shell/visual/index.ts';
import { fetchFacets, fetchPeople } from '../u3-hierarchy-people/api.ts';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchSearch } from './api.ts';
import { DecisionKind } from './DecisionKind.tsx';
import {
  localDateTime,
  paginationLabels,
  personWithBasis,
  stageText,
  visualLang,
} from './format.ts';
import { decisionsHref, intentDetailHref } from './paths.ts';

type FilterKey = (typeof DECISION_FILTER_KEYS)[number];
type Filters = Record<FilterKey, string>;

const ANSWER_PREVIEW = 120;
const NONE = '';

function filtersOf(params: URLSearchParams): Filters {
  return Object.fromEntries(DECISION_FILTER_KEYS.map((k) => [k, params.get(k) ?? ''])) as Filters;
}

function preview(text: string | null): string {
  if (!text) return '';
  const flat = text.split('\\n').join(' ');
  return flat.length > ANSWER_PREVIEW ? `${flat.slice(0, ANSWER_PREVIEW)}…` : flat;
}

function SelectFilter(props: {
  label: string;
  value: string;
  options: readonly SelectProps.Option[];
  onChange(value: string): void;
  testId: string;
}) {
  const t = useT();
  const all: SelectProps.Option[] = [{ value: NONE, label: t('u4.feed.all') }, ...props.options];
  return (
    <FormField label={props.label}>
      <Select
        selectedOption={
          all.find((o) => o.value === props.value) ?? { value: props.value, label: props.value }
        }
        options={all}
        filteringType="auto"
        onChange={({ detail }) => props.onChange(detail.selectedOption.value ?? NONE)}
        data-testid={props.testId}
      />
    </FormField>
  );
}

export function DecisionSearchPage() {
  const t = useT();
  const { params } = useLocationState();
  const applied = filtersOf(params);
  const pageParam = Number(params.get('page'));
  const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;
  const [draft, setDraft] = useState<Filters>(applied);
  const [synced, setSynced] = useState(params.toString());
  if (synced !== params.toString()) {
    // The address changed (back / forward or a link): the form follows it.
    setSynced(params.toString());
    setDraft(applied);
  }
  const query = new URLSearchParams(Object.entries(applied).filter(([, v]) => v !== ''));
  query.set('page', String(page));
  const queryText = query.toString();
  const load = useCallback(() => fetchSearch(queryText), [queryText]);
  const request = useRequest(`search:${queryText}`, load);
  const loadFacets = useCallback(() => fetchFacets(), []);
  const facets = useRequest('u4-facets', loadFacets).stale?.data ?? null;
  const loadPeople = useCallback(() => fetchPeople(1, 1), []);
  const people = useRequest('u4-people', loadPeople).stale?.data.people ?? [];

  const set = (key: FilterKey) => (value: string) => setDraft((d) => ({ ...d, [key]: value }));
  const submit = () => navigate(decisionsHref({ ...draft }));
  const hits: readonly DecisionHit[] = request.stale?.data ?? [];
  const total = request.stale?.meta.page?.total ?? 0;
  const pagesCount = Math.max(1, Math.ceil(total / DECISION_PAGE_SIZE));
  const opt = (value: string, label: string): SelectProps.Option => ({ value, label });

  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u4.crumb.dashboard'), href: '/' },
        { text: t('u4.crumb.decisions'), href: '/decisions' },
      ]}
    >
      <div data-testid="u4-search">
        <SpaceBetween size="l">
          <PageHeader title={t('u4.search.title')} description={t('u4.search.description')} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <Container>
              <Form
                actions={
                  <SpaceBetween direction="horizontal" size="xs">
                    <Button
                      formAction="none"
                      onClick={() => navigate(decisionsHref())}
                      data-testid="u4-search-reset"
                    >
                      {t('u4.search.reset')}
                    </Button>
                    <Button variant="primary" data-testid="u4-search-submit">
                      {t('u4.search.submit')}
                    </Button>
                  </SpaceBetween>
                }
              >
                <ColumnLayout columns={4}>
                  <FormField label={t('u4.search.q')}>
                    <Input
                      value={draft.q}
                      onChange={({ detail }) => set('q')(detail.value)}
                      placeholder={t('u4.search.qPlaceholder')}
                      data-testid="u4-search-q"
                    />
                  </FormField>
                  <SelectFilter
                    label={t('u4.search.person')}
                    value={draft.personId}
                    options={people.map((p) => opt(p.personId, p.displayName))}
                    onChange={set('personId')}
                    testId="u4-search-person"
                  />
                  <SelectFilter
                    label={t('u4.search.org')}
                    value={draft.orgKey}
                    options={(facets?.orgs ?? []).map((o) => opt(o.value, o.label))}
                    onChange={set('orgKey')}
                    testId="u4-search-org"
                  />
                  <SelectFilter
                    label={t('u4.search.project')}
                    value={draft.projectKey}
                    options={(facets?.projects ?? []).map((o) => opt(o.value, o.label))}
                    onChange={set('projectKey')}
                    testId="u4-search-project"
                  />
                  <SelectFilter
                    label={t('u4.search.space')}
                    value={draft.spaceKey}
                    options={(facets?.spaces ?? []).map((o) =>
                      opt(o.value, o.context ? `${o.label} (${o.context})` : o.label),
                    )}
                    onChange={set('spaceKey')}
                    testId="u4-search-space"
                  />
                  <FormField label={t('u4.search.stage')}>
                    <Input
                      value={draft.stage}
                      onChange={({ detail }) => set('stage')(detail.value)}
                      data-testid="u4-search-stage"
                    />
                  </FormField>
                  <SelectFilter
                    label={t('u4.search.kind')}
                    value={draft.kind}
                    options={DECISION_LETTERS.map((l) => opt(l, `${l} ${t(`u4.letter.${l}`)}`))}
                    onChange={set('kind')}
                    testId="u4-search-kind"
                  />
                  <SpaceBetween direction="horizontal" size="xs">
                    <FormField label={t('u4.search.from')}>
                      <Input
                        value={draft.from}
                        placeholder="YYYY-MM-DD"
                        onChange={({ detail }) => set('from')(detail.value)}
                        data-testid="u4-search-from"
                      />
                    </FormField>
                    <FormField label={t('u4.search.to')}>
                      <Input
                        value={draft.to}
                        placeholder="YYYY-MM-DD"
                        onChange={({ detail }) => set('to')(detail.value)}
                        data-testid="u4-search-to"
                      />
                    </FormField>
                  </SpaceBetween>
                </ColumnLayout>
              </Form>
            </Container>
          </form>
          <div data-testid="u4-search-results" aria-busy={request.loading}>
            <Table
              items={[...hits]}
              trackBy="eventId"
              loading={request.stale === null && request.loading}
              loadingText={t('u4.loading')}
              header={
                <Header counter={`(${total})`}>{t('u4.search.total', { count: total })}</Header>
              }
              // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
              empty={
                <LazyEmptyState
                  place="decisions.search"
                  fallback={t('u4.search.empty')}
                  testId="u4-search-empty"
                />
              }
              pagination={
                <Pagination
                  ariaLabels={paginationLabels(t)}
                  currentPageIndex={page}
                  pagesCount={pagesCount}
                  onChange={({ detail }) =>
                    navigate(decisionsHref({ ...applied, page: String(detail.currentPageIndex) }))
                  }
                />
              }
              columnDefinitions={[
                {
                  id: 'time',
                  header: t('u4.search.column.time'),
                  cell: (h) => localDateTime(h.occurredAt, visualLang(t)),
                },
                {
                  id: 'person',
                  header: t('u4.search.column.person'),
                  cell: (h) => personWithBasis(t, h),
                },
                {
                  id: 'decision',
                  header: t('u4.search.column.decision'),
                  cell: (h) => {
                    const href = intentDetailHref(h.intentKey, { event: h.eventId });
                    return (
                      // U14 (BR102.1): the kind badge with its full name is the link text.
                      <Link href={href} onFollow={followHandler(href)} data-testid="u4-search-hit">
                        <DecisionKind event={h} />
                      </Link>
                    );
                  },
                  isRowHeader: true,
                },
                {
                  id: 'stage',
                  header: t('u4.search.column.stage'),
                  cell: (h) => stageText(t, h.stage, h.unit),
                },
                {
                  id: 'where',
                  header: t('u4.search.column.where'),
                  cell: (h) =>
                    `${h.context.orgName} › ${h.context.projectName} › ${h.context.spaceName} › ${h.context.intentLabel}`,
                },
                {
                  id: 'answer',
                  header: t('u4.search.column.answer'),
                  // U38 (BR384.3): no answer text is the one empty mark.
                  cell: (h) => cellNode(preview(h.answerText ?? h.feedback)),
                },
              ]}
            />
          </div>
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
