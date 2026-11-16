// U21 shell navigation start state (BR132.2; NFR1.215, NFR6.212): the width is read from
// matchMedia('(min-width: 1600px)') exactly ONCE at mount (lazy initializer), no resize
// listener is registered, a narrow width starts the navigation collapsed, a wide one open, and
// a missing or throwing matchMedia falls back to open (render never fails).
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { initialNavigationOpen } from '../../../src/web/app-shell/ShellLayout.tsx';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake } from '../../u2-ingestion/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const WIDTH_QUERY = '(min-width: 1600px)';
const realMatchMedia = window.matchMedia;

interface SpyHandle {
  readonly media: ReturnType<typeof vi.fn<(query: string) => MediaQueryList>>;
  readonly listeners: ReturnType<typeof vi.fn>;
}

/**
 * Replaces matchMedia with a spy answering `matches` for the width query, false otherwise. U39:
 * every listener call records the query of its list, because the top bar's own narrow judgement
 * ('(max-width: 1023.98px)', BR391.1) subscribes to ITS list; the navigation's list must still
 * get none.
 */
function spyMatchMedia(matches: boolean): SpyHandle {
  const listeners = vi.fn();
  const media = vi.fn((query: string): MediaQueryList => ({
    matches: query === WIDTH_QUERY ? matches : false,
    media: query,
    onchange: null,
    addListener: () => listeners(query),
    removeListener: () => undefined,
    addEventListener: () => listeners(query),
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));
  window.matchMedia = media as unknown as typeof window.matchMedia;
  return { media, listeners };
}

beforeEach(() => {
  resetU2State();
  const handlers = fakeHandlers(makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
});

/** The shell menu links are accessible only while the navigation drawer is open. */
const menuLinkCount = () => screen.queryAllByRole('link', { name: '설정' }).length;

describe('U21 shell width judgement (BR132.2)', () => {
  it('reads the width query once at mount, registers no listener, and starts collapsed when narrow', async () => {
    const spy = spyMatchMedia(false);
    renderApp('/explore');
    await waitFor(() => expect(screen.getAllByTestId('intent-list-name-link')).toHaveLength(6));
    const widthCalls = spy.media.mock.calls.filter(([query]) => query === WIDTH_QUERY);
    expect(widthCalls).toHaveLength(1);
    // The judged media list itself got no change listener (the value follows the person only).
    expect(spy.listeners.mock.calls.filter(([query]) => query === WIDTH_QUERY)).toEqual([]);
    expect(menuLinkCount()).toBe(0);
  });

  it('starts open at 1600px and wider', async () => {
    spyMatchMedia(true);
    renderApp('/explore');
    await waitFor(() => expect(menuLinkCount()).toBe(1));
  });

  it('falls back to open without matchMedia and when matchMedia throws (NFR6.212)', () => {
    // The judgement itself, directly: Cloudscape's own hooks also query matchMedia in a full
    // render, so the missing-function case is exercised on the exported initializer (a real
    // browser always has matchMedia; the guard keeps the shell render from ever failing on it).
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    expect(initialNavigationOpen()).toBe(true);
    window.matchMedia = (() => {
      throw new Error('no media');
    }) as unknown as typeof window.matchMedia;
    expect(initialNavigationOpen()).toBe(true);
  });

  it('renders the app open when the width query throws, other queries untouched (NFR6.212)', async () => {
    const spy = spyMatchMedia(false);
    window.matchMedia = ((query: string) => {
      if (query === WIDTH_QUERY) throw new Error('no media');
      return spy.media(query);
    }) as unknown as typeof window.matchMedia;
    renderApp('/explore');
    await waitFor(() => expect(menuLinkCount()).toBe(1));
  });
});
