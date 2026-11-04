// Intent table of the team detail and the filtered intent list: U1's columns (name, plan,
// status, current stage, start time, belongs to) plus the C13 slot columns that are filled.
// The name opens the intent detail in the explorer (BR22.2). Record text is text only.
import Link from '@cloudscape-design/components/link';
import type { TableProps } from '@cloudscape-design/components/table';
import { UNASSIGNED_ORG_KEY, type IntentSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { formatDateTime } from '../u1-walking-skeleton/format.ts';
import { intentHref } from '../u1-walking-skeleton/IntentList.tsx';
import { StatusLabel } from '../u1-walking-skeleton/StatusLabel.tsx';
import { useSlotColumns, type SlotId } from './slots.tsx';

export function useIntentColumns(
  slotIds: readonly SlotId[],
  options: { context?: boolean } = {},
): TableProps.ColumnDefinition<IntentSummary>[] {
  const t = useT();
  const dash = t('u1.dash');
  const slots = useSlotColumns<IntentSummary>(slotIds, (i) => ({
    intentKey: i.intentKey,
    spaceKey: i.spaceKey,
    projectKey: i.projectKey,
  }));
  const orgName = (i: IntentSummary) =>
    i.orgKey === UNASSIGNED_ORG_KEY ? t('u1.tree.unassigned') : i.orgName;
  const columns: TableProps.ColumnDefinition<IntentSummary>[] = [
    {
      id: 'name',
      header: t('u1.list.column.name'),
      cell: (i) => (
        <Link
          href={intentHref(i)}
          onFollow={followHandler(intentHref(i))}
          data-testid="u3-intent-name-link"
        >
          {i.label}
        </Link>
      ),
      isRowHeader: true,
    },
    { id: 'scope', header: t('u1.list.column.scope'), cell: (i) => i.scope || dash },
    {
      id: 'status',
      header: t('u1.list.column.status'),
      cell: (i) => <StatusLabel status={i.status} />,
    },
    { id: 'stage', header: t('u1.list.column.stage'), cell: (i) => i.currentStage ?? dash },
    {
      id: 'started',
      header: t('u1.list.column.started'),
      cell: (i) => formatDateTime(i.startedAt, dash),
    },
  ];
  if (options.context !== false) {
    columns.push({
      id: 'context',
      header: t('u1.list.column.context'),
      cell: (i) => `${orgName(i)} › ${i.projectName} › ${i.spaceName}`,
    });
  }
  return [...columns, ...slots];
}
