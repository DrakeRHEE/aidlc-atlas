// U2 shell notices (Flashbar = screen reader alert region, NFR7.4): first run (BR13.4),
// switching / switch failed (BR7.3), read failures with the last success time (BR11.3),
// "already reading" (BR11.2), recovered settings files (BR6.4) and the item missing after a
// mode switch (BR13.2).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useT } from '../app-shell/messages.ts';
import type { ShellNotice } from '../app-shell/registry.ts';
import { navigate } from '../app-shell/router.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { requestReload, saveSettings } from './api.ts';
import { ReadingRowsPlace } from './read-settings/load.ts';
import { formatTime, setU2State, switchStateOf, useU2State } from './store.ts';

export function useU2Notices(): readonly ShellNotice[] {
  const t = useT();
  const {
    status,
    statusMeta,
    lang,
    missingAfterSwitch,
    clearMissingAfterSwitch,
    refreshStatus,
    reportError,
  } = useShell();
  const u2 = useU2State();
  const items: ShellNotice[] = [];
  const dismissLabel = t('u2.notice.dismiss');
  const switchState = switchStateOf(status, statusMeta, u2);
  const differs = switchState.switching || switchState.failed;

  if (u2.busy) {
    items.push({
      id: 'u2-busy',
      type: 'info',
      content: <span data-testid="u2-notice-busy">{t('u2.notice.busy')}</span>,
      dismissible: true,
      dismissLabel,
      onDismiss: () => setU2State({ busy: false }),
    });
  }
  if (switchState.switching) {
    items.push({
      id: 'u2-switching',
      type: 'info',
      loading: true,
      content: <span data-testid="u2-notice-switching">{t('u2.notice.switching')}</span>,
    });
  }
  if (switchState.failed && statusMeta) {
    items.push({
      id: 'u2-switch-failed',
      type: 'error',
      content: (
        <span data-testid="u2-notice-switch-failed">
          {t('u2.notice.switchFailed', { mode: t(`u2.mode.${statusMeta.dataMode}`) })}
        </span>
      ),
      action: (
        <Button
          data-testid="u2-notice-switch-retry"
          onClick={() => requestReload().then(refreshStatus, (err: unknown) => reportError(err))}
        >
          {t('u2.top.retry')}
        </Button>
      ),
    });
  }
  const failedAfterSuccess =
    status?.state === 'failed' &&
    status.lastFailureAt !== null &&
    (status.lastSuccessAt === null || status.lastFailureAt > status.lastSuccessAt);
  if (failedAfterSuccess && !differs && status) {
    const time = formatTime(status.lastSuccessAt, lang) ?? t('u2.never');
    items.push({
      id: 'u2-read-failed',
      type: 'error',
      content: (
        <span data-testid="u2-notice-read-failed">
          {t(u2.startedByButton ? 'u2.notice.buttonFailed' : 'u2.notice.autoFailed', { time })}
        </span>
      ),
    });
  }
  const recovered = u2.settings?.recoveredSections ?? [];
  if (recovered.length > 0 && !u2.recoveredDismissed) {
    items.push({
      id: 'u2-recovered',
      type: 'warning',
      content: (
        <span data-testid="u2-notice-recovered">
          {t('u2.notice.recovered', { files: recovered.map((s) => `${s}.json`).join(', ') })}
        </span>
      ),
      dismissible: true,
      dismissLabel,
      onDismiss: () => setU2State({ recoveredDismissed: true }),
    });
  }
  const firstRun =
    statusMeta?.dataMode === 'real' &&
    status?.settingsDataMode === 'real' &&
    u2.sources !== null &&
    u2.sources.length === 0;
  if (firstRun) {
    items.push({
      id: 'u2-first-run',
      type: 'info',
      header: <span data-testid="u2-first-run">{t('u2.notice.firstRun.header')}</span>,
      content: (
        <SpaceBetween size="s">
          <Box variant="p" color="inherit">
            {t('u2.notice.firstRun.body')}
          </Box>
          <SpaceBetween size="xs" direction="horizontal">
            <Button data-testid="u2-first-run-settings" onClick={() => navigate('/settings')}>
              {t('u2.notice.firstRun.settings')}
            </Button>
            <Button
              data-testid="u2-first-run-demo"
              onClick={() =>
                saveSettings({ dataMode: 'demo' }).then(
                  (res) => {
                    if (res) setU2State({ settings: res.data });
                    refreshStatus();
                  },
                  (err: unknown) => reportError(err),
                )
              }
            >
              {t('u2.notice.firstRun.demo')}
            </Button>
          </SpaceBetween>
        </SpaceBetween>
      ),
    });
  }
  // U31 (BR317.2, NFR8.312): sources still being read, or shown from the read cache before the
  // first read. The frame and its one line are here; the progress rows load lazily.
  const progress = status?.progress ?? [];
  const reading = (statusMeta?.staleSources ?? []).filter((s) => s.cause !== 'failed');
  if (progress.length > 0 || reading.length > 0) {
    let shownAt: string | null = null;
    for (const s of reading) if (shownAt === null || s.lastGoodAt < shownAt) shownAt = s.lastGoodAt;
    items.push({
      id: 'u2-reading',
      type: 'info',
      header: <span data-testid="u2-notice-reading">{t('u2.notice.reading')}</span>,
      content: <ReadingRowsPlace progress={progress} shownAt={shownAt} />,
    });
  }
  if (missingAfterSwitch) {
    items.push({
      id: 'u2-missing',
      type: 'warning',
      content: <span data-testid="u2-notice-missing">{t('u2.notice.missing')}</span>,
      action: (
        <Button
          data-testid="u2-notice-to-list"
          onClick={() => {
            clearMissingAfterSwitch();
            // U3 moved the intent list (explorer) from '/' to '/explore'.
            navigate('/explore');
          }}
        >
          {t('u2.notice.toList')}
        </Button>
      ),
    });
  }
  return items;
}
