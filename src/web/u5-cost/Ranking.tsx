// Intent cost ranking (BR40.2, AC3.4.1): 20 per page with in-progress and unknown-price words
// beside the amount; a row opens the intent detail.
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import Table from '@cloudscape-design/components/table';
import type { Page, RankRow } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { NumberCell, NumberHeader } from '../app-shell/visual/index.ts';
import { EstimateAmount } from './EstimateAmount.tsx';
import { paginationLabels } from './format.ts';
import { intentHref } from './paths.ts';

export function Ranking(props: {
  rows: readonly RankRow[];
  page: Page;
  onPage(page: number): void;
}) {
  const t = useT();
  const pagesCount = Math.max(1, Math.ceil(props.page.total / props.page.pageSize));
  return (
    <div data-testid="u5-ranking">
      <Table<RankRow>
        variant="container"
        header={<Header variant="h2">{t('u5.ranking.title')}</Header>}
        items={[...props.rows]}
        trackBy="intentKey"
        // U38 (BR381.4): the rank and intent columns stay put while the table scrolls sideways.
        stickyColumns={{ first: 2 }}
        pagination={
          <Pagination
            currentPageIndex={props.page.page}
            pagesCount={pagesCount}
            ariaLabels={paginationLabels(t)}
            onChange={({ detail }) => props.onPage(detail.currentPageIndex)}
          />
        }
        columnDefinitions={[
          // U38 (BR384.2): rank and cost are end-aligned number cells.
          {
            id: 'rank',
            header: <NumberHeader>{t('u5.ranking.column.rank')}</NumberHeader>,
            cell: (r) => <NumberCell>{r.rank}</NumberCell>,
          },
          {
            id: 'intent',
            header: t('u5.ranking.column.intent'),
            isRowHeader: true,
            cell: (r) => {
              const href = intentHref(r.intentKey);
              return (
                <Link href={href} onFollow={followHandler(href)} data-testid="u5-ranking-link">
                  {r.label}
                </Link>
              );
            },
          },
          { id: 'context', header: t('u5.ranking.column.context'), cell: (r) => r.context },
          {
            id: 'cost',
            header: <NumberHeader>{t('u5.ranking.column.cost')}</NumberHeader>,
            cell: (r) => (
              <NumberCell>
                <span data-testid="u5-ranking-cost">
                  <EstimateAmount usd={r.usd} />
                  {r.inProgress ? ` ${t('u5.inProgress')}` : ''}
                  {r.hasUnpriced ? ` ${t('u5.partlyUnpriced')}` : ''}
                </span>
              </NumberCell>
            ),
          },
        ]}
      />
    </div>
  );
}
