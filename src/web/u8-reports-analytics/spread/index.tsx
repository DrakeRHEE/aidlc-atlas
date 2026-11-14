// U21 plugin-spread tab body (W-reports fifth tab; BR131.2, BR131.4, AC10.1.1-AC10.1.2): one
// row per C39 answer row - organization, plugin, adoption rate, unknown count. The SCREEN
// formats the fraction and the percent from the server's three integers (review R-5):
// judgeable > 0 -> 'adopted/judgeable (p%)' with a whole-number percent, judgeable 0 ->
// '— (분모 0)'. Empty rows show the '합성된 플러그인 없음' state. This folder is the lazy
// `plugin-spread` chunk, reached only through SpreadTabBoundary's import().
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Table from '@cloudscape-design/components/table';
import type { PluginSpreadAnalytics, PluginSpreadRow } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { numberColumn } from '../../app-shell/visual/index.ts';

/** BR131.2: the rate cell text from the three integers (percent rounded to a whole number). */
export function spreadRateText(
  row: Pick<PluginSpreadRow, 'adopted' | 'judgeable'>,
  zeroText: string,
): string {
  if (row.judgeable <= 0) return zeroText;
  const percent = Math.round((row.adopted / row.judgeable) * 100);
  return `${row.adopted}/${row.judgeable} (${percent}%)`;
}

export function PluginSpreadTab({ data }: { data: PluginSpreadAnalytics }) {
  const t = useT();
  if (data.rows.length === 0) {
    return (
      <Container>
        {/* U46 (BR461.1): the empty-state kit, today's sentence as its title. */}
        <LazyEmptyState
          place="reports.spread"
          fallback={t('u8.spread.empty')}
          testId="u8-spread-empty"
        />
      </Container>
    );
  }
  return (
    <div data-testid="u8-spread-table">
      <Table<PluginSpreadRow>
        variant="container"
        header={<Header variant="h2">{t('u8.spread.title')}</Header>}
        items={[...data.rows]}
        trackBy={(row) => `${row.orgKey}|${row.plugin}`}
        columnDefinitions={[
          {
            id: 'org',
            header: t('u8.spread.org'),
            isRowHeader: true,
            cell: (row) => <span data-testid="u8-spread-org">{row.orgName}</span>,
          },
          {
            id: 'plugin',
            header: t('u8.spread.plugin'),
            cell: (row) => <span data-testid="u8-spread-plugin">{row.plugin}</span>,
          },
          // U38 (BR384.2): the rate "n/m (p%)" is an end-aligned number column.
          numberColumn({
            id: 'rate',
            header: t('u8.spread.rate'),
            cell: (row) => (
              <span data-testid="u8-spread-rate">{spreadRateText(row, t('u8.spread.zero'))}</span>
            ),
          }),
          {
            id: 'unknown',
            header: t('u8.spread.unknownHeader'),
            cell: (row) => (
              <span data-testid="u8-spread-unknown">
                {t('u8.spread.unknown', { count: row.unknownCount })}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
