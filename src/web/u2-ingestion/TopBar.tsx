// U2 top-bar controls (BR13.1, BR7.3, BR13.5, BR13.6, NFR6.19, NFR7.3): data mode switch with
// switching / switch-failed text, language, theme, last read time, unreadable records and
// the re-read button. Native controls styled for the dark bar, so contrast stays AA in both
// themes and everything works with the keyboard alone. The data mode text itself is the
// shell's (U1), which always shows the snapshot's mode.
import { useCallback, useEffect } from 'react';
import { useT } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { ApiClientError } from '../api/client.ts';
import { fetchSettings, fetchSources, requestReload, saveSettings } from './api.ts';
import { formatTime, setU2State, switchStateOf, useU2State } from './store.ts';
import './u2.css';

/** Loads the saved settings once (language, theme) and the source list when it may matter. */
function usePreferenceLoader(): void {
  const { setLang, setTheme, reportError, status, dataVersion } = useShell();
  useEffect(() => {
    let active = true;
    fetchSettings().then(
      (res) => {
        if (!active) return;
        setU2State({ settings: res.data });
        setLang(res.data.language);
        setTheme(res.data.theme);
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [setLang, setTheme, reportError]);

  const realMode = status?.settingsDataMode === 'real';
  useEffect(() => {
    if (!realMode) return undefined;
    let active = true;
    fetchSources().then(
      (res) => {
        if (active) setU2State({ sources: res.data });
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [realMode, dataVersion, reportError]);
}

export function U2TopBar() {
  const t = useT();
  const shell = useShell();
  const { status, statusMeta, lang, theme, setLang, setTheme, reportError, refreshStatus } = shell;
  usePreferenceLoader();

  const save = useCallback(
    (change: Parameters<typeof saveSettings>[0]) =>
      saveSettings(change).then(
        (res) => {
          if (res) setU2State({ settings: res.data });
          refreshStatus();
        },
        (err: unknown) => reportError(err),
      ),
    [refreshStatus, reportError],
  );

  const reload = useCallback(() => {
    setU2State({ startedByButton: true, busy: false });
    requestReload().then(
      () => refreshStatus(),
      (err: unknown) => {
        if (err instanceof ApiClientError && err.code === 'READ_IN_PROGRESS')
          setU2State({ busy: true });
        else reportError(err);
      },
    );
  }, [refreshStatus, reportError]);

  const u2 = useU2State();
  const settingsMode = u2.pendingMode ?? status?.settingsDataMode ?? statusMeta?.dataMode ?? 'demo';
  const switchState = switchStateOf(status, statusMeta, u2);
  // The pending switch ends once a snapshot of that mode is shown.
  useEffect(() => {
    if (u2.pendingMode !== null && statusMeta?.dataMode === u2.pendingMode) {
      setU2State({ pendingMode: null, switchRequestedAt: null });
    }
  }, [u2.pendingMode, statusMeta?.dataMode]);
  const lastRead = formatTime(status?.lastSuccessAt ?? null, lang);
  const unreadable = status?.unreadableLines ?? 0;

  return (
    <div className="u2-top" data-testid="u2-top-bar">
      <button
        type="button"
        role="switch"
        aria-checked={settingsMode === 'real'}
        aria-label={t('u2.top.mode.switchLabel')}
        className="u2-top__control"
        data-testid="top-bar-mode-switch"
        onClick={() => {
          const next = settingsMode === 'real' ? 'demo' : 'real';
          setU2State({
            startedByButton: false,
            pendingMode: next,
            switchRequestedAt: new Date().toISOString(),
          });
          void save({ dataMode: next });
        }}
      >
        <span className="u2-top__switch" aria-hidden="true" data-on={settingsMode === 'real'} />
        {t('u2.top.mode.switch')}
      </button>
      {switchState.switching && (
        <span className="u2-top__text" data-testid="top-bar-switching">
          {t('u2.top.switching')}
        </span>
      )}
      {switchState.failed && (
        <>
          <span className="u2-top__text u2-top__text--warn" data-testid="top-bar-switch-failed">
            {t('u2.top.switchFailed')}
          </span>
          <button
            type="button"
            className="u2-top__control"
            data-testid="top-bar-switch-retry"
            onClick={reload}
          >
            {t('u2.top.retry')}
          </button>
        </>
      )}
      <span role="group" aria-label={t('u2.top.language')} className="u2-top__group">
        {(['ko', 'en'] as const).map((code) => (
          <button
            key={code}
            type="button"
            className="u2-top__control"
            aria-pressed={lang === code}
            data-testid={`top-bar-lang-${code}`}
            onClick={() => {
              setLang(code);
              void save({ language: code });
            }}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </span>
      <button
        type="button"
        className="u2-top__control"
        aria-pressed={theme === 'dark'}
        aria-label={t('u2.top.theme.label')}
        data-testid="top-bar-theme"
        onClick={() => {
          const next = theme === 'dark' ? 'light' : 'dark';
          setTheme(next);
          void save({ theme: next });
        }}
      >
        {t('u2.top.theme.dark')}
      </button>
      <span className="u2-top__text" data-testid="top-bar-last-read">
        {lastRead ? t('u2.top.lastRead', { time: lastRead }) : t('u2.top.lastRead.none')}
      </span>
      {unreadable > 0 && (
        <span className="u2-top__text u2-top__text--warn" data-testid="top-bar-unreadable">
          {t('u2.top.unreadable', { count: unreadable })}
        </span>
      )}
      <button
        type="button"
        className="u2-top__control"
        data-testid="top-bar-reload"
        onClick={reload}
      >
        {t('u2.top.reload')}
      </button>
    </div>
  );
}
