// Organization comparison tab (W36 step 4; BR66, AC5.7.1): one table of all time - intents,
// completion rate, average elapsed time and plugin adoption with the unknown lines; a missing
// rate says why ('—' with no catalog or everything unknown).
import Header from '@cloudscape-design/components/header';
import Table from '@cloudscape-design/components/table';
import type { OrgComparisonAnalytics, OrgComparisonRow } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../app-shell/messages.ts';
import { numberColumn } from '../app-shell/visual/index.ts';
import { hoursText, oneDecimal, orgText } from './format.ts';

function adoptionText(t: Translate, r: OrgComparisonRow): string {
  if (r.pluginAdoptionRate === null) {
    return r.pluginLinesUnknown > 0 ? t('u8.org.allUnknown') : t('u8.org.noCatalog');
  }
  const rate = t('u8.org.percent', { value: oneDecimal(r.pluginAdoptionRate) });
  return r.pluginLinesUnknown > 0
    ? `${rate} · ${t('u8.org.unknownLines', { count: r.pluginLinesUnknown })}`
    : rate;
}

export function OrgComparisonTab({ data }: { data: OrgComparisonAnalytics }) {
  const t = useT();
  return (
    <div data-testid="u8-org-comparison">
      <Table<OrgComparisonRow>
        variant="container"
        header={<Header variant="h2">{t('u8.org.title')}</Header>}
        items={[...data.rows]}
        trackBy="orgKey"
        // U46 (BR461.1): the empty-state kit, today's sentence as its title.
        empty={
          <LazyEmptyState place="reports.org" fallback={t('u8.org.empty')} testId="u8-org-empty" />
        }
        columnDefinitions={[
          {
            id: 'org',
            header: t('u8.table.org'),
            isRowHeader: true,
            cell: (r) => (
              <span data-testid="u8-org-comparison-name">{orgText(t, r.orgKey, r.orgName)}</span>
            ),
          },
          // U38 (BR384.2, BR384.3): the four figures are end-aligned number columns; a missing
          // rate or elapsed time is the one empty mark (it was u8.org.none).
          numberColumn({ id: 'intents', header: t('u8.org.intents'), cell: (r) => r.intentCount }),
          numberColumn({
            id: 'completed',
            header: t('u8.org.completed'),
            cell: (r) => r.completedCount,
          }),
          numberColumn({
            id: 'rate',
            header: t('u8.org.rate'),
            cell: (r) =>
              r.completionRate === null
                ? null
                : t('u8.org.percent', { value: oneDecimal(r.completionRate) }),
          }),
          numberColumn({
            id: 'elapsed',
            header: t('u8.org.avgElapsed'),
            cell: (r) => (r.avgElapsedHours === null ? null : hoursText(t, r.avgElapsedHours)),
          }),
          {
            id: 'adoption',
            header: t('u8.org.adoption'),
            cell: (r) => <span data-testid="u8-org-adoption">{adoptionText(t, r)}</span>,
          },
        ]}
      />
    </div>
  );
}
