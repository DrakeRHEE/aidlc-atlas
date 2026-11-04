// BR5.6: status shown as icon + text, never by color alone.
import StatusIndicator, {
  type StatusIndicatorProps,
} from '@cloudscape-design/components/status-indicator';
import { toStatusGroup, type StatusGroup } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';

const INDICATOR: Readonly<Record<StatusGroup, StatusIndicatorProps.Type>> = {
  'in-progress': 'in-progress',
  complete: 'success',
  archived: 'stopped',
  other: 'info',
};

export function StatusLabel({ status }: { status: string }) {
  const t = useT();
  const group = toStatusGroup(status);
  return (
    <StatusIndicator type={INDICATOR[group]}>
      {t(`u1.status.${group}`, { value: status })}
    </StatusIndicator>
  );
}
