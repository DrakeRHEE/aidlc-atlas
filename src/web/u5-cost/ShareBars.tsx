// Share bars by model or agent (BR39.3, BR41.3, AC3.4.2, NFR7.12): a table whose rows hold the
// name, a decorative bar (aria-hidden, width from the number only), the amount and the
// percent as text, so nothing relies on colour; unpriced rows say so and come last. The
// difference between the parts and the total is shown under the table (BR39.2). U14
// (BR105.1): each bar has its model or agent colour, the same number rule as the U13 donut.
// U41 (BR414.1, BR414.4; AC9.8.2, AC9.8.4): the table is the "표로 보기" of its share
// container, so it is embedded with no head of its own (the container's h2 names it, and the
// table keeps that name as its label). The bar column is 60% of the table and the bar's path is
// the whole column on a faint track (no fixed 160 px); the name breaks anywhere in its cell.
import Box from '@cloudscape-design/components/box';
import Table from '@cloudscape-design/components/table';
import type { ShareRow } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { cellNode, NumberCell, NumberHeader } from '../app-shell/visual/index.ts';
import { EstimateAmount } from './EstimateAmount.tsx';
import { diffText, shareName } from './format.ts';
import { shareColors, type ShareSide } from './share-colors.ts';
import './u5.css';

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

/**
 * U41: the bar column's given width (BR414.4, BR415.1). Cloudscape's table does not keep a column
 * at exactly its given share, so the given width is set above the 60% the e2e measures (requester
 * code generation Q2 A).
 */
export const BAR_COLUMN_WIDTH = '70%';

/** U41: one decorative bar - the whole cell as its track, the fill as a share of it. */
export function ShareBar(props: { percent: number | null; color: string; testId: string }) {
  return (
    <div aria-hidden="true" className="u5-bar-track">
      <div
        data-testid={props.testId}
        style={{
          inlineSize: `${clampPercent(props.percent)}%`,
          blockSize: '12px',
          backgroundColor: props.color,
        }}
      />
    </div>
  );
}

export function ShareBars(props: ShareBarsProps) {
  const t = useT();
  // U14 (BR105.1): each bar in the donut's colour (share-colors.ts); U28: of its own side.
  const palette = shareColors(props.rows, props.side);
  const colours = new Map(props.rows.map((r, i) => [r, palette[i]!]));
  const diff = diffText(t, props.diffUsd, props.rows);
  return (
    <div data-testid={props.testId}>
      <Table<ShareRow>
        variant="embedded"
        ariaLabels={{ tableLabel: t(props.titleKey) }}
        items={[...props.rows]}
        trackBy="name"
        wrapLines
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
            cell: (r) => (
              <span data-testid="u5-share-name" className="u5-wrap">
                {shareName(t, r.name)}
              </span>
            ),
          },
          {
            id: 'bar',
            header: t('u5.share.column.bar'),
            width: BAR_COLUMN_WIDTH,
            cell: (r) => (
              <ShareBar percent={r.percent} color={colours.get(r)!} testId="u5-share-bar" />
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
