// U14 document title (BR99.2, NFR1.52, NFR6.52, performance-design.md section 4). The app
// shell is the one place that writes document.title: "<screen> — AIDLC Atlas" from the current
// route (the route's titleKey, else its menu text), and "<target> · <screen> — AIDLC Atlas"
// once a detail screen has told its name with useTitleTarget. A told name belongs to the path
// it was told on, so a route change drops it in the same render (no earlier name stays).
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useT } from './messages.ts';
import { useLocationState } from './router.ts';
import { useShell } from './shell-context.tsx';
import { documentTitle, screenKeyFor } from './title.ts';

interface TitleTarget {
  readonly pathname: string;
  readonly name: string;
}

interface TitleTargetState {
  readonly target: TitleTarget | null;
  setTarget(target: TitleTarget | null): void;
}

const TitleTargetContext = createContext<TitleTargetState | null>(null);

/** Holds the name a detail screen told; mounted once in App.tsx, outside the routed pages. */
export function TitleTargetProvider(props: { readonly children: ReactNode }) {
  const [target, setTargetState] = useState<TitleTarget | null>(null);
  const setTarget = useCallback((next: TitleTarget | null) => setTargetState(next), []);
  const value = useMemo(() => ({ target, setTarget }), [target, setTarget]);
  return <TitleTargetContext.Provider value={value}>{props.children}</TitleTargetContext.Provider>;
}

/**
 * A detail screen tells the shell its record name (null before it arrives or for a 404).
 * The name is plain record text; the shell assigns it to document.title as a string.
 */
export function useTitleTarget(name: string | null): void {
  const state = useContext(TitleTargetContext);
  const { pathname } = useLocationState();
  const setTarget = state?.setTarget;
  useEffect(() => {
    if (!setTarget) return undefined;
    setTarget(name === null || name.trim() === '' ? null : { pathname, name });
    return () => setTarget(null);
  }, [setTarget, name, pathname]);
}

/** Writes document.title in the same render as the route (and language) change. */
export function DocumentTitle() {
  const t = useT();
  const { registrations } = useShell();
  const { pathname } = useLocationState();
  const target = useContext(TitleTargetContext)?.target ?? null;
  const routes = useMemo(() => registrations.flatMap((r) => r.routes), [registrations]);
  const menu = useMemo(() => registrations.flatMap((r) => r.menu), [registrations]);
  const key = screenKeyFor(pathname, routes, menu);
  const name = target !== null && target.pathname === pathname ? target.name : null;
  const title = documentTitle(key === null ? null : t(key), name, t('u1.shell.appName'));
  useLayoutEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
