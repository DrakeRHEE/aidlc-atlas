// U7 demo guide state (BR56.1-BR56.4, BR57.1, NFR6.57, NFR1.62, NFR7.16): one provider the
// app shell mounts once around the routed pages (registration `provider`). The top bar, the
// split panel and the badge re-mount with every route's ShellLayout, so everything that must
// survive a route change lives here and those components only read it:
//   - the scene index, the /demo/featured answer of the current dataVersion, the scene waiting
//     for that answer (the double-navigation guard), the previous data mode and whether the
//     panel was open a moment ago (focus moves only when it opens or closes);
//   - the current highlight (cancelled when the scene changes or the panel closes) and the
//     screen reader announcement;
//   - the audience role (browser storage, or memory when storage is unavailable).
// Requests (NFR1.62): /demo/featured once per dataVersion while the sample mode notice needs
// it or while the panel is open; never in real mode with the panel closed. A failed request is
// not reported as a shell error: the notice simply stays hidden, the panel shows the sentence.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import type { FeaturedTargets, RoleId } from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { useT } from '../app-shell/messages.ts';
import { navigate } from '../app-shell/router.ts';
import { useShell, useSplitPanel } from '../app-shell/shell-context.tsx';
import { fetchFeatured } from './api.ts';
import { startHighlight, type HighlightHandle } from './highlight.ts';
import { ROLE_HOMES, readStoredRole, replaceLocation, writeStoredRole } from './role.ts';
import { SCENE_COUNT, SCENES, sceneHref } from './scenes.ts';

export type HighlightStatus = 'idle' | 'searching' | 'found' | 'missing';

/** The /demo/featured answer of one snapshot (or the message key of its failure). */
export interface FeaturedEntry {
  /** `${dataVersion}|${dataMode}` of the snapshot it was asked for. */
  readonly key: string;
  readonly targets: FeaturedTargets | null;
  readonly errorKey: string | null;
}

export interface GuideState {
  readonly isOpen: boolean;
  readonly sceneIndex: number;
  /** The answer of the current dataVersion; null while it is being asked. */
  readonly featured: FeaturedEntry | null;
  readonly highlight: HighlightStatus;
  readonly announcement: string;
  readonly role: RoleId;
  start(): void;
  next(): void;
  prev(): void;
  close(): void;
  /** [시연 중]: moves the focus to the panel title. */
  focusPanel(): void;
  setRole(role: RoleId): void;
  /** Focuses the title when the panel opened before the title mounted (once). */
  focusTitleIfRequested(): void;
  /** On a re-mounted panel: focuses the control that had the focus before the move. */
  restorePanelFocus(panelRoot: HTMLElement | null): void;
  /** Callback refs: the provider keeps the elements, which re-mount with every route. */
  setStartButton(element: HTMLButtonElement | null): void;
  setTitle(element: HTMLHeadingElement | null): void;
}

const GuideContext = createContext<GuideState | null>(null);

export function useGuide(): GuideState {
  const value = useContext(GuideContext);
  if (!value) throw new Error('useGuide must be used inside <GuideProvider>');
  return value;
}

/** data-testid of the guide panel's root (GuidePanel.tsx). */
export const PANEL_TEST_ID = 'u7-guide-panel';
/** How long a focus to restore waits for the panel to re-mount. */
const RESTORE_FOCUS_MS = 1_000;

const errorKeyOf = (err: unknown): string =>
  err instanceof ApiClientError ? err.messageKey : 'u1.shell.error.unknown';

/** The stored answer when it belongs to the current snapshot. */
const currentEntry = (
  entry: RefObject<FeaturedEntry | null>,
  key: RefObject<string>,
): FeaturedEntry | null => (entry.current?.key === key.current ? entry.current : null);

/** Re-announces the same text too: empty first, then the text (NFR7.16). */
function useAnnouncement(): [string, (text: string) => void] {
  const [text, setText] = useState('');
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );
  const announce = useCallback((next: string) => {
    setText('');
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setText(next);
    }, 50);
  }, []);
  return [text, announce];
}

/** BR57.1: the role, kept in browser storage (or in memory when storage is unavailable). */
function useRole(): [RoleId, (role: RoleId) => void] {
  const [role, setRoleState] = useState<RoleId>(() => readStoredRole() ?? 'none');
  const redirected = useRef(false);
  useEffect(() => {
    // Once per page load: opening the app at '/' goes to the stored role's first screen.
    if (redirected.current) return;
    redirected.current = true;
    const home = ROLE_HOMES[role];
    if (home && home !== '/' && window.location.pathname === '/' && window.location.search === '') {
      replaceLocation(home);
    }
  }, [role]);
  const setRole = useCallback((next: RoleId) => {
    setRoleState(next);
    writeStoredRole(next);
    const home = ROLE_HOMES[next];
    if (home) navigate(home);
  }, []);
  return [role, setRole];
}

export function GuideProvider(props: { readonly children: ReactNode }) {
  const t = useT();
  const { statusMeta, dataVersion } = useShell();
  const panel = useSplitPanel();
  const isOpen = panel.isOpen;
  const mode = statusMeta?.dataMode ?? null;

  const [sceneIndex, setSceneIndex] = useState(0);
  const [featured, setFeatured] = useState<FeaturedEntry | null>(null);
  const [fetchTick, setFetchTick] = useState(0);
  const [highlight, setHighlight] = useState<HighlightStatus>('idle');
  const [announcement, announce] = useAnnouncement();
  const [role, setRole] = useRole();

  // The answer belongs to one snapshot of one mode (a mode switch always brings a new one).
  const dataKey = `${dataVersion}|${mode ?? ''}`;
  const featuredRef = useRef<FeaturedEntry | null>(null);
  const dataKeyRef = useRef(dataKey);
  const sceneRef = useRef(0);
  /** The scene to go to once the featured answer of this dataVersion arrives. */
  const pendingScene = useRef<number | null>(null);
  const handle = useRef<HighlightHandle | null>(null);
  const previousMode = useRef<string | null>(null);
  const wasOpen = useRef(false);
  const focusRequest = useRef(false);
  /** data-testid of the panel control to focus again after the scene's screen re-mounted. */
  const restoreFocus = useRef<string | null>(null);
  const restoreTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (restoreTimer.current !== null) window.clearTimeout(restoreTimer.current);
    },
    [],
  );
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const stopHighlight = useCallback(() => {
    handle.current?.cancel();
    handle.current = null;
  }, []);

  /** Shows scene `index`: its screen (when this mode has its target) and its highlight. */
  const go = useCallback(
    (index: number) => {
      stopHighlight();
      setHighlight('idle');
      const scene = SCENES[index];
      if (!scene) return;
      const entry = currentEntry(featuredRef, dataKeyRef);
      if (scene.needs !== 'none' && entry === null) {
        pendingScene.current = index;
        return;
      }
      const href = sceneHref(scene, entry?.targets ?? null);
      if (href === null) return;
      navigate(href);
      setHighlight('searching');
      handle.current = startHighlight(scene.highlight, {
        onFound: () => {
          setHighlight('found');
          announce(t('u7.panel.highlighted', { name: t(scene.highlightLabelKey) }));
        },
        onMissing: () => {
          handle.current = null;
          setHighlight('missing');
        },
      });
    },
    [announce, stopHighlight, t],
  );
  const goRef = useRef(go);
  useLayoutEffect(() => {
    goRef.current = go;
    dataKeyRef.current = dataKey;
  });

  // The featured answer of the current snapshot, when something needs it (NFR1.62).
  const need = isOpen || mode === 'demo';
  const modeKnown = mode !== null;
  useEffect(() => {
    if (!need || !modeKnown) return undefined;
    if (featuredRef.current?.key === dataKey) return undefined;
    let active = true;
    const apply = (entry: FeaturedEntry): void => {
      if (!active) return;
      featuredRef.current = entry;
      setFeatured(entry);
      const waiting = pendingScene.current;
      pendingScene.current = null;
      if (waiting !== null) goRef.current(waiting);
    };
    fetchFeatured().then(
      (res) => apply({ key: dataKey, targets: res.data, errorKey: null }),
      (err: unknown) => apply({ key: dataKey, targets: null, errorKey: errorKeyOf(err) }),
    );
    return () => {
      active = false;
    };
  }, [need, modeKnown, dataKey, fetchTick]);

  // NFR6.57: a finished mode switch (not the first /status answer) keeps the scene and goes to
  // its screen again once, when the new mode's featured answer (asked above, once) arrives.
  useEffect(() => {
    const previous = previousMode.current;
    previousMode.current = mode;
    if (previous === null || mode === null || previous === mode || !wasOpen.current) return;
    stopHighlight();
    setHighlight('idle');
    if (currentEntry(featuredRef, dataKeyRef) !== null) goRef.current(sceneRef.current);
    else pendingScene.current = sceneRef.current;
  }, [mode, stopHighlight]);

  // Focus (NFR7.16): to the panel title only when the panel opens, back to [시연 시작] when it
  // closes (Esc, [닫기], [끝내기] or the panel's own close button).
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      if (titleRef.current) titleRef.current.focus();
      else focusRequest.current = true;
    }
    if (!isOpen && wasOpen.current) {
      stopHighlight();
      setHighlight('idle');
      pendingScene.current = null;
      focusRequest.current = false;
      startButtonRef.current?.focus();
    }
    wasOpen.current = isOpen;
  }, [isOpen, stopHighlight]);

  useEffect(() => stopHighlight, [stopHighlight]);

  const start = useCallback(() => {
    sceneRef.current = 0;
    setSceneIndex(0);
    if (featuredRef.current?.errorKey) {
      featuredRef.current = null;
      setFeatured(null);
      setFetchTick((n) => n + 1);
    }
    goRef.current(0);
    panel.open();
  }, [panel]);

  const move = useCallback((delta: number) => {
    const next = Math.min(Math.max(sceneRef.current + delta, 0), SCENE_COUNT - 1);
    if (next === sceneRef.current) return;
    // The scene's screen re-mounts the layout and the panel with it: the panel control that
    // had the focus gets it back in the new panel (keyboard users keep their place).
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(`[data-testid="${PANEL_TEST_ID}"]`)) {
      restoreFocus.current = active.dataset.testid ?? null;
      // One timer per request: a newer move restarts it, so an older timer never clears it.
      if (restoreTimer.current !== null) window.clearTimeout(restoreTimer.current);
      restoreTimer.current = window.setTimeout(() => {
        restoreTimer.current = null;
        restoreFocus.current = null;
      }, RESTORE_FOCUS_MS);
    }
    sceneRef.current = next;
    setSceneIndex(next);
    goRef.current(next);
  }, []);

  const restorePanelFocus = useCallback((panelRoot: HTMLElement | null) => {
    const id = restoreFocus.current;
    restoreFocus.current = null;
    if (!id || !panelRoot) return;
    const target =
      panelRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`) ??
      panelRoot.querySelector<HTMLElement>(
        '[data-testid="u7-guide-next"], [data-testid="u7-guide-finish"]',
      );
    target?.focus();
  }, []);

  const focusPanel = useCallback(() => titleRef.current?.focus(), []);
  const focusTitleIfRequested = useCallback(() => {
    if (!focusRequest.current) return;
    focusRequest.current = false;
    titleRef.current?.focus();
  }, []);
  const setStartButton = useCallback((element: HTMLButtonElement | null) => {
    startButtonRef.current = element;
  }, []);
  const setTitle = useCallback((element: HTMLHeadingElement | null) => {
    titleRef.current = element;
  }, []);

  const value = useMemo<GuideState>(
    () => ({
      isOpen,
      sceneIndex,
      featured: featured?.key === dataKey ? featured : null,
      highlight,
      announcement,
      role,
      start,
      next: () => move(1),
      prev: () => move(-1),
      close: panel.close,
      focusPanel,
      setRole,
      focusTitleIfRequested,
      restorePanelFocus,
      setStartButton,
      setTitle,
    }),
    [
      isOpen,
      sceneIndex,
      featured,
      dataKey,
      highlight,
      announcement,
      role,
      start,
      move,
      panel.close,
      setRole,
      focusPanel,
      focusTitleIfRequested,
      restorePanelFocus,
      setStartButton,
      setTitle,
    ],
  );
  return <GuideContext.Provider value={value}>{props.children}</GuideContext.Provider>;
}
