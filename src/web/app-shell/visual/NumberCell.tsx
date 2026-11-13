// U38 table cells (BR384.2, BR384.3; AC6.4.1; SG-25, SG-26; frontend-components.md section 7):
// NumberCell and NumberHeader wrap a number column's cell and header text in the end-aligned,
// tabular-figure block (atlas-num-cell; Cloudscape column definitions have no horizontal
// alignment), and EmptyCell is the one empty mark "—" with the hidden "값 없음" / "no value" for
// screen readers. cellNode(value) gives a cell's value, or EmptyCell when it has none. Text is
// React text only (NFR2.381).
import type { TableProps } from '@cloudscape-design/components/table';
import type { ReactNode } from 'react';
import { useT } from '../messages.ts';
import { EMPTY_CELL, EMPTY_CELL_LABEL_KEY, isEmptyCell, NUMBER_CELL_CLASS } from './table-cells.ts';
import './visual-kit.css';

/** The empty mark: "—" seen, "값 없음" heard (BR384.3, NFR3.385). */
export function EmptyCell() {
  const t = useT();
  return (
    <span data-testid="empty-cell">
      <span aria-hidden="true">{EMPTY_CELL}</span>
      <span className="atlas-visually-hidden">{t(EMPTY_CELL_LABEL_KEY)}</span>
    </span>
  );
}

/** A cell's value as given, or EmptyCell for null, undefined, '' and non-finite numbers. */
export function cellNode(value: string | number | null | undefined): ReactNode {
  return isEmptyCell(value) ? <EmptyCell /> : value;
}

/** A number column's cell: end-aligned, tabular figures (BR384.2). */
export function NumberCell({ children }: { children: ReactNode }) {
  return (
    <span className={NUMBER_CELL_CLASS} data-testid="number-cell">
      {children}
    </span>
  );
}

/** A number column's header text, end-aligned like its cells (BR384.2). */
export function NumberHeader({ children }: { children: ReactNode }) {
  return (
    <span className={NUMBER_CELL_CLASS} data-testid="number-header">
      {children}
    </span>
  );
}

/** A number cell whose value may be missing: NumberCell(value) or NumberCell(EmptyCell). */
export function numberCell(value: string | number | null | undefined): ReactNode {
  return <NumberCell>{cellNode(value)}</NumberCell>;
}

/**
 * A number column: the same column definition with its header in NumberHeader and every cell in
 * NumberCell, a cell without a value (null, undefined, '') shown as the empty mark.
 */
export function numberColumn<T>(
  column: TableProps.ColumnDefinition<T>,
): TableProps.ColumnDefinition<T> {
  return {
    ...column,
    header: <NumberHeader>{column.header}</NumberHeader>,
    cell: (item) => {
      const value = column.cell(item);
      return (
        <NumberCell>
          {value === null || value === undefined || value === '' ? <EmptyCell /> : value}
        </NumberCell>
      );
    },
  };
}
