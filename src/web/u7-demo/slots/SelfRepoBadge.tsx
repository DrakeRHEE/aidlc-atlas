// U7 slot project.header.badges (C13, BR58.2, NFR2.37): in sample mode, the project read from
// this app repository itself (source demo:self in the context's sourceIds) gets the text badge
// '이 앱의 실제 작업 기록'. No request: the project page passes its sources.
import Badge from '@cloudscape-design/components/badge';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';
import { useShell } from '../../app-shell/shell-context.tsx';

export const SELF_SOURCE_ID = 'demo:self';

export function SelfRepoBadge({ context }: SlotProps) {
  const t = useT();
  const { statusMeta } = useShell();
  const sourceIds = (context.sourceIds ?? '').split(',');
  if (statusMeta?.dataMode !== 'demo' || !sourceIds.includes(SELF_SOURCE_ID)) return null;
  return (
    <span data-testid="u7-self-badge">
      <Badge color="blue">{t('u7.badge.self')}</Badge>
    </span>
  );
}
