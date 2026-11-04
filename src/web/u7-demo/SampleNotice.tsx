// U7 sample mode notice (BR58.2, NFR2.37): in sample mode, when the current snapshot holds this
// app repository's own records (/demo/featured selfIncluded), one line under the top bar says
// that real work records (with real names) are mixed in. It is a shell notice (the Flashbar
// right under the top bar), registered through `useNotices`. Real mode, a missing answer or a
// failed request shows nothing and reports no error (NFR6.61).
import type { ShellNotice } from '../app-shell/registry.ts';
import { useT } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { useGuide } from './guide-state.tsx';

export function useSampleNotice(): readonly ShellNotice[] {
  const t = useT();
  const { statusMeta } = useShell();
  const { featured } = useGuide();
  const show =
    statusMeta?.dataMode === 'demo' &&
    featured?.targets?.mode === 'demo' &&
    featured.targets.selfIncluded;
  if (!show) return [];
  return [
    {
      id: 'u7-sample-self',
      type: 'info',
      content: <span data-testid="u7-sample-notice">{t('u7.notice.self')}</span>,
    },
  ];
}
