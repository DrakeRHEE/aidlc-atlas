// Share bars by model or agent (BR39.3, BR41.3, AC3.4.2, NFR7.12): a table whose rows hold the
// name, a decorative bar (aria-hidden, width from the number only), the amount and the
// percent as text, so nothing relies on colour; unpriced rows say so and come last. The
// difference between the parts and the total is shown under the table (BR39.2). U14
// (BR105.1): each bar has its model or agent colour, the same number rule as the U13 donut.
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import Table from '@cloudscape-design/components/table';
import type { ShareRow } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { cellNode, NumberCell, NumberHeader } from '../app-shell/visual/index.ts';
import { EstimateAmount } from './EstimateAmount.tsx';
import { diffText, shareName } from './format.ts';
import { shareColors, type ShareSide } from './share-colors.ts';

export interface ShareBarsProps {
  readonly titleKey: string;
  /** U28 (BR262.2): which palette the bars use - the same side as the matching donut. */
  readonly side: ShareSide;
  readonly rows: readonly ShareRow[];
  readonly diffUsd: string;
  readonly testId: string;
}

const clampPercent = (percent: number | null): number =>
  percent === null || !Number.isFinite(percent) ? 0 : Math.min(100, Math.max(0, percent));

export function ShareBars(props: ShareBarsProps) {
  const t = useT();
  // U14 (BR105.1): each bar in the donut's colour (share-colors.ts); U28: of its own side.
  const palette = shareColors(props.rows, props.side);
  const colours = new Map(props.rows.map((r, i) => [r, palette[i]]));
  const diff = diffText(t, props.diffUsd, props.rows);
  return (
    <div data-testid={props.testId}>
      <Table<ShareRow>
        variant="container"
        header={<Header variant="h2">{t(props.titleKey)}</Header>}
        items={[...props.rows]}
        trackBy="name"
        // U46 (BR461.1, BR463.2): one place drawn by both tables, told apart by the table id.
        empty={
          <LazyEmptyState
            place="cost.share"
            fallback={t('u5.share.empty')}
            testId={`${props.testId}-empty`}
          />
        }
        columnDefinitions={[
          {
            id: 'name',
            header: t('u5.share.column.name'),
            isRowHeader: true,
            cell: (r) => <span data-testid="u5-share-name">{shareName(t, r.name)}</span>,
          },
          {
            id: 'bar',
            header: t('u5.share.column.bar'),
            cell: (r) => (
              <div aria-hidden="true" style={{ inlineSize: '160px' }}>
                <div
                  data-testid="u5-share-bar"
                  style={{
                    inlineSize: `${clampPercent(r.percent)}%`,
                    blockSize: '12px',
                    backgroundColor: colours.get(r),
                  }}
                />
              </div>
            ),
          },
          // U38 (BR384.2, BR384.3): amount and share are end-aligned number cells (the bar cell
          // is not); a share without a percent is the one empty mark.
          {
            id: 'amount',
            header: <NumberHeader>{t('u5.share.column.amount')}</NumberHeader>,
            cell: (r) => (
              <NumberCell>
                <span data-testid="u5-share-amount">
                  {r.usd === null ? t('u5.unpriced') : <EstimateAmount usd={r.usd} />}
                  {r.usd !== null && r.partlyUnpriced ? ` ${t('u5.partlyUnpriced')}` : ''}
                </span>
              </NumberCell>
            ),
          },
          {
            id: 'percent',
            header: <NumberHeader>{t('u5.share.column.percent')}</NumberHeader>,
            cell: (r) => (
              <NumberCell>
                <span data-testid="u5-share-percent">
                  {cellNode(
                    r.percent === null
                      ? null
                      : t('u5.share.percent', { percent: r.percent.toFixed(1) }),
                  )}
                </span>
              </NumberCell>
            ),
          },
        ]}
      />
      {diff !== null && (
        <Box variant="small" data-testid={`${props.testId}-diff`}>
          {diff}
        </Box>
      )}
    </div>
  );
}
