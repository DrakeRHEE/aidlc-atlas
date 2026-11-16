// U39 screen-test helpers (unit-test-instructions.md): a controllable matchMedia for the top
// bar's narrow query, delegating every other query to the one in place (the setup shim's 1920 px
// desktop), so Cloudscape's own queries keep answering as before. Each use resets the hook's
// kept media list first; restore() puts the earlier matchMedia back.
import { act } from '@testing-library/react';
import {
  resetTopBarNarrowForTests,
  TOP_BAR_NARROW_QUERY,
} from '../../../src/web/app-shell/use-top-bar-narrow.ts';

export interface NarrowControl {
  /** Changes the answer and fires `change` on the narrow list (inside act). */
  set(next: boolean): void;
  /** Fires `change` without changing the answer (a resize inside one band). */
  fire(): void;
  /** How many listeners the narrow list holds now. */
  listenerCount(): number;
  /** How many times matchMedia was asked the narrow query. */
  queryCount(): number;
  restore(): void;
}

export function fakeTopBarWidth(narrow: boolean): NarrowControl {
  resetTopBarNarrowForTests();
  const earlier = window.matchMedia;
  let matches = narrow;
  const listeners = new Set<() => void>();
  const list = {
    get matches() {
      return matches;
    },
    media: TOP_BAR_NARROW_QUERY,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
  let queries = 0;
  window.matchMedia = ((query: string) => {
    if (query !== TOP_BAR_NARROW_QUERY) return earlier(query);
    queries += 1;
    return list;
  }) as typeof window.matchMedia;
  const fire = () => act(() => listeners.forEach((listener) => listener()));
  return {
    set(next) {
      matches = next;
      fire();
    },
    fire,
    listenerCount: () => listeners.size,
    queryCount: () => queries,
    restore() {
      window.matchMedia = earlier;
      resetTopBarNarrowForTests();
    },
  };
}
