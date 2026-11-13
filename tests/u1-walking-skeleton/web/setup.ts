// Shared setup for the jsdom (web) test project.
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom does not implement matchMedia; Cloudscape queries it for motion and viewport. U21
// (BR132.2): the shell reads '(min-width: 1600px)' once at mount for its navigation start
// state, so this shim emulates a 1920px desktop - a min-width query up to that answers true
// (the navigation starts open, as every earlier web test assumed), everything else (motion
// queries) stays false. A U21 width test injects its own matchMedia to cover both branches.
const DESKTOP_WIDTH = 1920;
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: (() => {
      const min = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
      return min !== null && Number(min[1]) <= DESKTOP_WIDTH;
    })(),
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  });
}

// jsdom does not implement the CSS namespace either. Cloudscape's Flashbar focuses a new flash
// through `CSS.escape` from a debounced timer, which can fire while a later test of the same file
// runs; on CI (Node 24, U38 push) that surfaced as an unhandled "CSS is not defined" error and
// failed the run although every test passed. The shim escapes like the CSS.escape algorithm for
// the plain ids Cloudscape uses (anything outside [A-Za-z0-9_-] gets a backslash).
if (typeof globalThis.CSS === 'undefined') {
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: {
      escape: (value: string): string => String(value).replace(/[^A-Za-z0-9_-]/g, (c) => `\\${c}`),
      supports: (): boolean => false,
    },
  });
}

afterEach(() => {
  cleanup();
});
