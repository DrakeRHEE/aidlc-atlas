// U14 shared "now" (BR101.2, NFR1.53, performance-design.md section 3): one 60-second tick for
// the whole app, so relative times ("3시간 전") move on together and no cell keeps a timer of
// its own. App.tsx mounts NowProvider once inside ShellProvider (ShellLayout re-mounts on every
// route change, so it cannot live there). Tests pass a fixed `value` and no timer runs.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export const NOW_TICK_MS = 60_000;

/** Outside a NowProvider (a part drawn on its own): the clock when this module loaded. */
const NowContext = createContext<number>(Date.now());

export function NowProvider(props: { readonly value?: number; readonly children: ReactNode }) {
  const fixed = props.value;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (fixed !== undefined) return undefined;
    const timer = setInterval(() => setNow(Date.now()), NOW_TICK_MS);
    return () => clearInterval(timer);
  }, [fixed]);
  return <NowContext.Provider value={fixed ?? now}>{props.children}</NowContext.Provider>;
}

/** The shared now in milliseconds. */
export function useNow(): number {
  return useContext(NowContext);
}
