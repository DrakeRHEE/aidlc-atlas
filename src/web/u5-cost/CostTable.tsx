// The totals table (BR40.1, BR41.4): one row per item one level below the scope. The name is a
// link (Tab, Enter): organization, project and team rows open that scope with the same
// period, intent rows open the intent detail; stage rows are plain text. Names are text only.
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Table from '@cloudscape-design/components/table';
import { UNASSIGNED_ORG_KEY, type CostRow } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { NumberCell, NumberHeader, numberCell } from '../app-shell/visual/index.ts';
import { EstimateAmount } from './EstimateAmount.tsx';

export interface CostTableProps {
  readonly rows: readonly CostRow[];
  /** Where a row's name goes; null = not a link (stage rows). */
  hrefOf(row: CostRow): string | null;
}

export function CostTable(props: CostTableProps) {
  const t = useT();
  const label = (row: CostRow): string =>
    row.kind === 'org' && row.key === UNASSIGNED_ORG_KEY ? t('u5.unassigned') : row.label;
  return (
    <div data-testid="u5-table">
      <Table<CostRow>
        variant="container"
        header={<Header variant="h2">{t('u5.table.title')}</Header>}
        items={[...props.rows]}
        trackBy="key"
        // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
        empty={
          <LazyEmptyState
            place="cost.table"
            fallback={t('u5.table.empty')}
            testId="u5-table-empty"
          />
        }
        columnDefinitions={[
          {
            id: 'name',
            // The rows' kind names the column (조직 / 프로젝트 / 팀 / 인텐트 / 단계).
            header: props.rows[0] ? t(`u5.kind.${props.rows[0].kind}`) : t('u5.table.column.name'),
            isRowHeader: true,
            cell: (row) => {
              const href = props.hrefOf(row);
              return href === null ? (
                label(row)
              ) : (
                <Link href={href} onFollow={followHandler(href)} data-testid="u5-table-link">
                  {label(row)}
                </Link>
              );
            },
          },
          // U38 (BR384.2, BR384.3): cost and excluded are end-aligned number cells; no excluded
          // intent is the one empty mark ("가격 모름"-style reason texts stay values).
          {
            id: 'cost',
            header: <NumberHeader>{t('u5.table.column.cost')}</NumberHeader>,
            cell: (row) => (
              <NumberCell>
                <span data-testid="u5-table-cost">
                  {row.usd === null ? t('u5.noInfo') : <EstimateAmount usd={row.usd} />}
                  {row.inProgress ? ` ${t('u5.inProgress')}` : ''}
                  {row.hasUnpriced ? ` ${t('u5.partlyUnpriced')}` : ''}
                </span>
              </NumberCell>
            ),
          },
          {
            id: 'excluded',
            header: <NumberHeader>{t('u5.table.column.excluded')}</NumberHeader>,
            cell: (row) =>
              numberCell(
                row.excludedIntentCount > 0
                  ? t('u5.table.excluded', { count: row.excludedIntentCount })
                  : null,
              ),
          },
        ]}
      />
    </div>
  );
}
