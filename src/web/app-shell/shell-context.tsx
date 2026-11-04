// Shell-wide state: the C1 read status (data mode, partial failures) and error notices.
// Pages report API errors here so they appear in one place with their requestId (NFR6.7).
// U2 (BR13.1, BR13.2, BR7.3): /status is asked every 10 s; when snapshotId changes,
// `dataVersion` goes up and pages fetch what they show again. After a data mode switch, a
// 404 for the item being viewed is kept as `missingAfterSwitch` (U2 shows a guide) instead of
// a generic error. Language and theme live here so every unit can read and change them.
// U7 (BR59.1): the split panel's open state, size and position live here too, because this
// provider is mounted once while each route re-mounts its ShellLayout.
import { applyMode, Mode } from '@cloudscape-design/global-styles';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { DataMode, Meta, ReadStatus } from '../../shared/contracts/index.ts';
import { ApiClientError, apiGet } from '../api/client.ts';
import type { Lang, UnitRegistration } from './registry.ts';

export const STATUS_POLL_MS = 10_000;
export const STATUS_FAST_POLL_MS = 1_000;

export type ThemeName = 'light' | 'dark';

/** U7 (BR59.1): the split panel's state; kept here so it survives route changes. */
export interface SplitPanelState {
  readonly open: boolean;
  /** Size in pixels chosen by the person (null = Cloudscape's default). */
  readonly size: number | null;
  readonly position: 'side' | 'bottom';
}

export interface SplitPanelControls {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
}

export interface ErrorNotice {
  readonly id: number;
  readonly messageKey: string;
  readonly requestId: string | null;
}

export interface ShellState {
  readonly registrations: readonly UnitRegistration[];
  /** Meta of the last /status answer; null until it arrives. */
  readonly statusMeta: Meta | null;
  /** U2: data of the last /status answer. */
  readonly status: ReadStatus | null;
  /** U2: increases whenever the snapshot changes; pages re-fetch on change. */
  readonly dataVersion: number;
  /** U2: the snapshot mode changed and the item being viewed is not in the new mode. */
  readonly missingAfterSwitch: boolean;
  readonly errors: readonly ErrorNotice[];
  readonly lang: Lang;
  readonly theme: ThemeName;
  reportError(err: unknown): void;
  dismissError(id: number): void;
  clearMissingAfterSwitch(): void;
  /** Asks /status now (after a reload or a settings change). */
  refreshStatus(): void;
  setLang(lang: Lang): void;
  setTheme(theme: ThemeName): void;
  /** U7: split panel state and its setters (useSplitPanel() for units). */
  readonly splitPanel: SplitPanelState;
  setSplitPanel(change: Partial<SplitPanelState>): void;
}

const ShellContext = createContext<ShellState | null>(null);

export function useShell(): ShellState {
  const value = useContext(ShellContext);
  if (!value) throw new Error('useShell must be used inside <ShellProvider>');
  return value;
}

/** U7 (BR59.1): opens and closes the registered split panel; the state outlives routes. */
export function useSplitPanel(): SplitPanelControls {
  const { splitPanel, setSplitPanel } = useShell();
  const open = useCallback(() => setSplitPanel({ open: true }), [setSplitPanel]);
  const close = useCallback(() => setSplitPanel({ open: false }), [setSplitPanel]);
  return useMemo(() => ({ isOpen: splitPanel.open, open, close }), [splitPanel.open, open, close]);
}

const INITIAL_SPLIT_PANEL: SplitPanelState = { open: false, size: null, position: 'side' };

let nextErrorId = 1;

export function ShellProvider(props: {
  registrations: readonly UnitRegistration[];
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  children: ReactNode;
}) {
  const [statusMeta, setStatusMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<ReadStatus | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [missingAfterSwitch, setMissing] = useState(false);
  const [errors, setErrors] = useState<ErrorNotice[]>([]);
  const [theme, setTheme] = useState<ThemeName>('light');
  const [splitPanel, setSplitPanelState] = useState<SplitPanelState>(INITIAL_SPLIT_PANEL);
  const setSplitPanel = useCallback((change: Partial<SplitPanelState>) => {
    setSplitPanelState((current) => ({ ...current, ...change }));
  }, []);
  const lastSnapshot = useRef<{ id: string; mode: DataMode } | null>(null);
  const switched = useRef(false);

  const reportError = useCallback((err: unknown) => {
    if (err instanceof ApiClientError && err.code === 'NOT_FOUND' && switched.current) {
      setMissing(true);
      return;
    }
    const notice: ErrorNotice =
      err instanceof ApiClientError
        ? { id: nextErrorId++, messageKey: err.messageKey, requestId: err.requestId }
        : { id: nextErrorId++, messageKey: 'u1.shell.error.unknown', requestId: null };
    if (!(err instanceof ApiClientError)) console.error(err);
    setErrors((list) => [...list, notice]);
  }, []);

  const dismissError = useCallback((id: number) => {
    setErrors((list) => list.filter((e) => e.id !== id));
  }, []);

  const clearMissingAfterSwitch = useCallback(() => {
    setMissing(false);
    switched.current = false;
  }, []);

  const [pollTick, setPollTick] = useState(0);
  const refreshStatus = useCallback(() => setPollTick((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    apiGet<ReadStatus>('/status').then(
      (res) => {
        if (!active) return;
        setStatusMeta(res.meta);
        setStatus(res.data);
        const previous = lastSnapshot.current;
        if (previous && previous.id !== res.meta.snapshotId) {
          if (previous.mode !== res.meta.dataMode) switched.current = true;
          setDataVersion((v) => v + 1);
        }
        lastSnapshot.current = { id: res.meta.snapshotId, mode: res.meta.dataMode };
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [reportError, pollTick]);

  // While a read runs or the saved mode differs from the snapshot's, ask every second so a
  // mode switch shows within NFR1.14's 3 s; otherwise every 10 s (C1).
  const settling =
    status !== null &&
    statusMeta !== null &&
    (status.state === 'reading' ||
      (status.state !== 'failed' && status.settingsDataMode !== statusMeta.dataMode));
  useEffect(() => {
    const timer = setInterval(refreshStatus, settling ? STATUS_FAST_POLL_MS : STATUS_POLL_MS);
    return () => clearInterval(timer);
  }, [refreshStatus, settling]);

  // BR13.6: Cloudscape global light/dark mode.
  useEffect(() => {
    applyMode(theme === 'dark' ? Mode.Dark : Mode.Light);
  }, [theme]);

  const { registrations, lang, onLangChange } = props;
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<ShellState>(
    () => ({
      registrations,
      statusMeta,
      status,
      dataVersion,
      missingAfterSwitch,
      errors,
      lang,
      theme,
      reportError,
      dismissError,
      clearMissingAfterSwitch,
      refreshStatus,
      setLang: onLangChange,
      setTheme,
      splitPanel,
      setSplitPanel,
    }),
    [
      registrations,
      statusMeta,
      status,
      dataVersion,
      missingAfterSwitch,
      errors,
      lang,
      theme,
      reportError,
      dismissError,
      clearMissingAfterSwitch,
      refreshStatus,
      onLangChange,
      splitPanel,
      setSplitPanel,
    ],
  );
  return <ShellContext.Provider value={value}>{props.children}</ShellContext.Provider>;
}
