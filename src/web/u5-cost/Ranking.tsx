// Intent cost ranking (BR40.2, AC3.4.1): 20 per page with in-progress and unknown-price words
// beside the amount; a row opens the intent detail.
// U41 (BR415.1, NFR3.417; requester FD Q4 A, mockups section 10): rank · intent (its project ·
// team context as a small secondary line under the link, so the context column is gone) · share
// (a decorative bar on the 60% column - the ShareBars bar in the neutral data colour - and the
// share of the period total as text, cost-view.ts) · cost. The two sticky columns and the pages
// stay; a long name breaks anywhere inside its cell.
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Pagination from '@cloudscape-design/components/pagination';
import Table from '@cloudscape-design/components/table';
import type { Page, RankRow } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { cellNode, NumberCell, NumberHeader } from '../app-shell/visual/index.ts';
import { rankingShare } from './cost-view.ts';
import { EstimateAmount } from './EstimateAmount.tsx';
import { BAR_COLORS, paginationLabels } from './format.ts';
import { intentHref } from './paths.ts';
import { BAR_COLUMN_WIDTH, ShareBar } from './ShareBars.tsx';

function ShareCell({ row, totalUsd }: { row: RankRow; totalUsd: string }) {
  const share = rankingShare(row.usd, totalUsd);
  return (
    <div className="u5-ranking-share">
      {share.fill !== null && (
        <ShareBar percent={share.fill} color={BAR_COLORS.bar} testId="u5-ranking-bar" />
      )}
      <Box variant="small" data-testid="u5-ranking-share">
        {cellNode(share.fill === null ? null : share.text)}
      </Box>
    </div>
  );
}

export function Ranking(props: {
  rows: readonly RankRow[];
  page: Page;
  /** U41: the period total, the share's denominator. */
  totalUsd: string;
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
        wrapLines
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
                <div className="u5-wrap">
                  <Link href={href} onFollow={followHandler(href)} data-testid="u5-ranking-link">
                    {r.label}
                  </Link>
                  <Box
                    variant="small"
                    color="text-body-secondary"
                    display="block"
                    data-testid="u5-ranking-context"
                  >
                    {r.context}
                  </Box>
                </div>
              );
            },
          },
          {
            id: 'share',
            header: t('u5.ranking.column.share'),
            width: BAR_COLUMN_WIDTH,
            cell: (r) => <ShareCell row={r} totalUsd={props.totalUsd} />,
          },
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
