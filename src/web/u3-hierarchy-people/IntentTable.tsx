// Intent table of the team detail and the filtered intent list: U1's columns (name, plan,
// status, current stage, start time, belongs to) plus the C13 slot columns that are filled.
// U14 (BR100.1, BR101.1, BR101.2): the name opens the intent detail (C27, summary tab); the
// "belongs to" cell is three links (organization › project › team) to that scope of the
// explorer; a complete row's current stage shows "✓ 완료 · 끝난 단계 n / m" from C29; the start
// time is relative with the absolute time on focus and hover. Record text is text only.
import Link from '@cloudscape-design/components/link';
import type { TableProps } from '@cloudscape-design/components/table';
import {
  UNASSIGNED_ORG_KEY,
  type IntentProgress,
  type IntentSummary,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { RelativeTime } from '../app-shell/visual/index.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import { StatusLabel } from '../u1-walking-skeleton/StatusLabel.tsx';
import { intentDetailPath } from './paths.ts';
import { ProgressCell } from './ProgressCell.tsx';
import { useSlotColumns, type SlotId } from './slots.tsx';

function PathLinks({ intent, orgName }: { intent: IntentSummary; orgName: string }) {
  const parts = [
    { text: orgName, href: scopeHref({ orgKey: intent.orgKey }), id: 'org' },
    {
      text: intent.projectName,
      href: scopeHref({ orgKey: intent.orgKey, projectKey: intent.projectKey }),
      id: 'project',
    },
    {
      text: intent.spaceName,
      href: scopeHref({
        orgKey: intent.orgKey,
        projectKey: intent.projectKey,
        spaceKey: intent.spaceKey,
      }),
      id: 'space',
    },
  ];
  return (
    <span data-testid="u3-intent-path">
      {parts.map((part, i) => (
        <span key={part.id}>
          {i > 0 && ' › '}
          <Link
            href={part.href}
            onFollow={followHandler(part.href)}
            data-testid={`u3-intent-path-${part.id}`}
          >
            {part.text}
          </Link>
        </span>
      ))}
    </span>
  );
}

export function useIntentColumns(
  slotIds: readonly SlotId[],
  options: { context?: boolean; progress?: ReadonlyMap<string, IntentProgress> } = {},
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
  const progress = options.progress;
  const columns: TableProps.ColumnDefinition<IntentSummary>[] = [
    {
      id: 'name',
      header: t('u1.list.column.name'),
      cell: (i) => (
        <Link
          href={intentDetailPath(i.intentKey)}
          onFollow={followHandler(intentDetailPath(i.intentKey))}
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
    {
      id: 'stage',
      header: t('u1.list.column.stage'),
      cell: (i) => <ProgressCell row={i} progress={progress?.get(i.intentKey)} />,
    },
    {
      id: 'started',
      header: t('u1.list.column.started'),
      cell: (i) => <RelativeTime instant={i.startedAt} testid="u3-intent-started" />,
    },
  ];
  if (options.context !== false) {
    columns.push({
      id: 'context',
      header: t('u1.list.column.context'),
      cell: (i) => <PathLinks intent={i} orgName={orgName(i)} />,
    });
  }
  return [...columns, ...slots];
}
