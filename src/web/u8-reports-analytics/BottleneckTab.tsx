// Bottleneck tab (W36 step 2; BR64, AC5.5.1): approval waits by stage and by organization, the
// server's order (average wait) or the same rows by change requests (sort control).
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useState } from 'react';
import type { BottleneckAnalytics, BottleneckRow } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../app-shell/messages.ts';
import { numberColumn } from '../app-shell/visual/index.ts';
import { hoursText, orgText } from './format.ts';

type SortKey = 'wait' | 'changes';

const byChanges = (a: BottleneckRow, b: BottleneckRow): number =>
  b.changeRequests - a.changeRequests || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0);

function RowsTable(props: {
  t: Translate;
  rows: readonly BottleneckRow[];
  title: string;
  nameHeader: string;
  testId: string;
}) {
  const { t } = props;
  return (
    <div data-testid={props.testId}>
      <Table<BottleneckRow>
        variant="container"
        header={<Header variant="h2">{props.title}</Header>}
        items={[...props.rows]}
        trackBy="key"
        // U46 (BR461.1, BR463.2): one place drawn by both tables, told apart by the table id.
        empty={
          <LazyEmptyState
            place="reports.bottleneck"
            fallback={t('u8.bottleneck.empty')}
            testId={`${props.testId}-empty`}
          />
        }
        columnDefinitions={[
          {
            id: 'name',
            header: props.nameHeader,
            isRowHeader: true,
            cell: (r) => (
              <span data-testid="u8-bottleneck-name">
                {r.group === 'org' ? orgText(t, r.key, r.label) : r.label}
              </span>
            ),
          },
          // U38 (BR384.2, BR384.3): the five figures are end-aligned number columns; no average
          // wait is the one empty mark (it was a hand-written dash).
          numberColumn({
            id: 'avg',
            header: t('u8.bottleneck.avg'),
            cell: (r) => (r.avgWaitHours === null ? null : hoursText(t, r.avgWaitHours)),
          }),
          numberColumn({
            id: 'closed',
            header: t('u8.bottleneck.closed'),
            cell: (r) => r.closedWaits,
          }),
          numberColumn({ id: 'open', header: t('u8.bottleneck.open'), cell: (r) => r.openWaits }),
          numberColumn({
            id: 'other',
            header: t('u8.bottleneck.other'),
            cell: (r) => r.otherClosedWaits,
          }),
          numberColumn({
            id: 'changes',
            header: t('u8.bottleneck.changes'),
            cell: (r) => <span data-testid="u8-bottleneck-changes">{r.changeRequests}</span>,
          }),
        ]}
      />
    </div>
  );
}

export function BottleneckTab({ data, allTime }: { data: BottleneckAnalytics; allTime: boolean }) {
  const t = useT();
  const [sort, setSort] = useState<SortKey>('wait');
  const order = (rows: readonly BottleneckRow[]) =>
    sort === 'wait' ? rows : [...rows].sort(byChanges);
  return (
    <SpaceBetween size="l">
      <div data-testid="u8-bottleneck-sort">
        <SegmentedControl
          label={t('u8.bottleneck.sort')}
          selectedId={sort}
          options={[
            { id: 'wait', text: t('u8.bottleneck.sort.wait') },
            { id: 'changes', text: t('u8.bottleneck.sort.changes') },
          ]}
          onChange={({ detail }) => setSort(detail.selectedId as SortKey)}
        />
      </div>
      {allTime && <Box variant="small">{t('u8.bottleneck.allTime')}</Box>}
      <RowsTable
        t={t}
        rows={order(data.byStage)}
        title={t('u8.bottleneck.byStage')}
        nameHeader={t('u8.bottleneck.stage')}
        testId="u8-bottleneck-stage"
      />
      <RowsTable
        t={t}
        rows={order(data.byOrg)}
        title={t('u8.bottleneck.byOrg')}
        nameHeader={t('u8.bottleneck.org')}
        testId="u8-bottleneck-org"
      />
    </SpaceBetween>
  );
}
