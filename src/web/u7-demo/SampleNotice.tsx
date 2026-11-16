// U7 sample mode notice (BR58.2, NFR2.37): in sample mode, when the current snapshot holds this
// app repository's own records (/demo/featured selfIncluded), the person is told that real work
// records (with real names) are mixed in. Real mode, a missing answer or a failed request shows
// nothing and reports no error (NFR6.61).
// U39 (BR392.1-BR392.4, SC-2, SC-6): the full-width Flashbar line is gone. The same condition
// draws the top bar's info button (SampleInfoButton, the notice in a popover, always there) and,
// until this browser closed it once, an inline notice the shell draws as a dismissible Alert at
// the top of the content. Closing writes the browser flag and closes it in GuideProvider's state,
// so a failed write still keeps it closed on every screen of this app run.
import type { ShellNotice } from '../app-shell/registry.ts';
import { useT } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { useGuide } from './guide-state.tsx';

/** BR392.1: sample mode, a sample featured answer and this repository among the sources. */
export function useSampleNoticeShown(): boolean {
  const { statusMeta } = useShell();
  const { featured } = useGuide();
  return (
    statusMeta?.dataMode === 'demo' &&
    featured?.targets?.mode === 'demo' &&
    featured.targets.selfIncluded
  );
}

export function useSampleNotice(): readonly ShellNotice[] {
  const t = useT();
  const shown = useSampleNoticeShown();
  const { sampleNoticeDismissed, dismissSampleNotice } = useGuide();
  if (!shown || sampleNoticeDismissed) return [];
  return [
    {
      id: 'u7-sample-self',
      type: 'info',
      placement: 'inline',
      dismissible: true,
      onDismiss: dismissSampleNotice,
      content: (
        <>
          <div data-testid="u7-sample-notice">{t('u7.notice.self')}</div>
          <div data-testid="u7-sample-notice-hint">{t('u7.notice.reopenHint')}</div>
        </>
      ),
    },
  ];
}
