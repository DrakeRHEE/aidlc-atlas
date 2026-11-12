// U2 top-bar controls (BR13.1, BR7.3, BR13.5, BR13.6, NFR6.19, NFR7.3): data mode switch with
// switching / switch-failed text, language, theme, last read time, unreadable records and
// the re-read button. Native controls styled for the dark bar, so contrast stays AA in both
// themes and everything works with the keyboard alone. The data mode text itself is the
// shell's (U1), which always shows the snapshot's mode. U14 (BR99.1): language, theme and
// re-read moved into the [설정] menu; the last read time and the unreadable count stay as
// small text beside it.
import ButtonDropdown, {
  type ButtonDropdownProps,
} from '@cloudscape-design/components/button-dropdown';
import Icon from '@cloudscape-design/components/icon';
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
  const { status, statusMeta, lang, setLang, setTheme, reportError, refreshStatus } = shell;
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
      <SettingsMenu
        reading={status?.state === 'reading'}
        lastReadText={
          lastRead ? t('u2.top.lastRead', { time: lastRead }) : t('u2.top.lastRead.none')
        }
        onLanguage={(code) => {
          setLang(code);
          void save({ language: code });
        }}
        onTheme={(next) => {
          setTheme(next);
          void save({ theme: next });
        }}
        onReload={reload}
      />
      {unreadable > 0 && (
        <span
          className="u2-top__text u2-top__text--small u2-top__text--warn"
          data-testid="top-bar-unreadable"
        >
          {t('u2.top.unreadable', { count: unreadable })}
        </span>
      )}
    </div>
  );
}

/**
 * U14 (BR99.1, NFR3.51): [설정] - one Cloudscape ButtonDropdown with three groups: the
 * language (a checked item for the current one), the dark theme (one
 * checked item, the same two values and saving as the earlier toggle) and [다시 읽기]
 * (disabled with its reason while a read runs). The item ids are the earlier test ids
 * (Cloudscape puts them on the item's li). U21 (BR132.1, NFR3.212): the last-read line moved
 * here from the bar as the [다시 읽기] item's secondaryText - the wording and the fallback are
 * unchanged ('마지막 읽기 …' / '아직 읽지 않음'); `description` is deprecated with no effect in
 * the installed version, and `dataAttributes` reserves the testid key, so the moved tests read
 * the text inside the OPEN menu. Choosing an item does what the earlier buttons did;
 * Cloudscape closes the menu and returns the focus to [설정] (also on Esc). The menu opens
 * inside the top bar (no expandToViewport): opened over the viewport it would be drawn on
 * <body> outside every landmark (axe "region"); the top bar clips nothing, so it is not cut.
 */
function SettingsMenu(props: {
  reading: boolean;
  /** U21: the last-read line, drawn below the [다시 읽기] label (BR132.1). */
  lastReadText: string;
  onLanguage: (code: 'ko' | 'en') => void;
  onTheme: (theme: 'light' | 'dark') => void;
  onReload: () => void;
}) {
  const t = useT();
  const { lang, theme } = useShell();
  const items: ButtonDropdownProps.Items = [
    {
      text: t('u2.top.language'),
      items: [
        {
          itemType: 'checkbox',
          id: 'top-bar-lang-ko',
          text: '한국어',
          lang: 'ko',
          checked: lang === 'ko',
        },
        {
          itemType: 'checkbox',
          id: 'top-bar-lang-en',
          text: 'English',
          lang: 'en',
          checked: lang === 'en',
        },
      ],
    },
    {
      text: t('u2.top.theme.group'),
      items: [
        {
          itemType: 'checkbox',
          id: 'top-bar-theme',
          text: t('u2.top.theme.label'),
          checked: theme === 'dark',
        },
      ],
    },
    {
      text: t('u2.top.records'),
      items: [
        {
          id: 'top-bar-reload',
          text: t('u2.top.reload'),
          secondaryText: props.lastReadText,
          disabled: props.reading,
          ...(props.reading ? { disabledReason: t('u2.top.reloading') } : {}),
        },
      ],
    },
  ];
  return (
    <div className="u2-top__settings" data-testid="top-bar-settings">
      <ButtonDropdown
        items={items}
        onItemClick={({ detail }) => {
          if (detail.id === 'top-bar-lang-ko') props.onLanguage('ko');
          else if (detail.id === 'top-bar-lang-en') props.onLanguage('en');
          else if (detail.id === 'top-bar-theme')
            props.onTheme(theme === 'dark' ? 'light' : 'dark');
          else if (detail.id === 'top-bar-reload') props.onReload();
        }}
      >
        {/* U37 (BR375.3, Q4 A): the settings icon (decoration) replaces the gear emoji; the
            accessible name stays "설정". iconName applies to icon-only variants only, so the
            Icon goes beside the text. */}
        <Icon name="settings" /> {t('u2.top.settings')}
      </ButtonDropdown>
    </div>
  );
}
