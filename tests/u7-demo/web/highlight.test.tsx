// U7 scene highlight (BR56.2, NFR1.60, NFR7.16): found at once, found when it appears later
// (MutationObserver), given up after 3 s (observer stopped), the inline outline put back when
// the scene changes, and the screen reader line '강조됨: <이름>' on the real dashboard.
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  HIGHLIGHT_OUTLINE,
  HIGHLIGHT_TIMEOUT_MS,
  startHighlight,
} from '../../../src/web/u7-demo/highlight.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeU7Fake, u7Handlers } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const FAKE = {
  toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] as const,
};

function target(testId: string, outline = ''): HTMLElement {
  const el = document.createElement('div');
  el.dataset.testid = testId;
  el.style.outline = outline;
  return el;
}

const callbacks = () => ({ onFound: vi.fn(), onMissing: vi.fn() });

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('U7 highlight', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE.toFake] });
  });

  it('outlines an element that is already there after one frame', async () => {
    const el = target('dashboard-summary-line');
    document.body.appendChild(el);
    const cb = callbacks();
    startHighlight('[data-testid="dashboard-summary-line"]', cb);
    expect(cb.onFound).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20);
    expect(cb.onFound).toHaveBeenCalledWith(el);
    expect(el.style.outline).toBe(HIGHLIGHT_OUTLINE);
    await vi.advanceTimersByTimeAsync(HIGHLIGHT_TIMEOUT_MS);
    expect(cb.onMissing).not.toHaveBeenCalled();
  });

  it('waits for an element that appears later (MutationObserver, one look per frame)', async () => {
    const cb = callbacks();
    const query = vi.spyOn(document, 'querySelector');
    startHighlight('[data-testid="u4-timeline"]', cb);
    await vi.advanceTimersByTimeAsync(20);
    expect(cb.onFound).not.toHaveBeenCalled();
    const looksBefore = query.mock.calls.length;
    // Many mutations within one frame lead to one lookup.
    for (let i = 0; i < 5; i += 1) document.body.appendChild(document.createElement('span'));
    await vi.advanceTimersByTimeAsync(0);
    const el = target('u4-timeline');
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(20);
    expect(cb.onFound).toHaveBeenCalledWith(el);
    expect(query.mock.calls.length - looksBefore).toBeLessThanOrEqual(2);
    query.mockRestore();
  });

  it('gives up after 3 seconds and stops watching', async () => {
    const cb = callbacks();
    startHighlight('[data-testid="u6-status-table"]', cb);
    await vi.advanceTimersByTimeAsync(HIGHLIGHT_TIMEOUT_MS + 20);
    expect(cb.onMissing).toHaveBeenCalledTimes(1);
    const late = target('u6-status-table');
    document.body.appendChild(late);
    await vi.advanceTimersByTimeAsync(50);
    expect(cb.onFound).not.toHaveBeenCalled();
    expect(late.style.outline).toBe('');
  });

  it('puts the previous inline outline back when the scene changes', async () => {
    const el = target('u5-share-model', '1px dotted red');
    document.body.appendChild(el);
    const cb = callbacks();
    const handle = startHighlight('[data-testid="u5-share-model"]', cb);
    await vi.advanceTimersByTimeAsync(20);
    expect(el.style.outline).toBe(HIGHLIGHT_OUTLINE);
    handle.cancel();
    expect(el.style.outline).toBe('1px dotted red');
    // A cancelled search never finds anything later.
    const other = callbacks();
    const pending = startHighlight('[data-testid="u6-documents-table"]', other);
    pending.cancel();
    document.body.appendChild(target('u6-documents-table'));
    await vi.advanceTimersByTimeAsync(HIGHLIGHT_TIMEOUT_MS + 20);
    expect(other.onFound).not.toHaveBeenCalled();
    expect(other.onMissing).not.toHaveBeenCalled();
  });
});

describe('U7 highlight on the app', () => {
  beforeEach(() => {
    const handlers = u7Handlers(makeU7Fake());
    vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
    vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  });

  it('announces "강조됨: 조직 수 카드" for scene 1 on the dashboard', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    // U19 (NFR10.191): the explorer screen is a lazy route now, so the layout mounts async.
    await user.click(await screen.findByTestId('u7-demo-start'));
    // U18 (BR115.4): scene 1 highlights the first-screen summary line (same org counts).
    const card = await screen.findByTestId('dashboard-summary-line');
    expect(card.textContent).toContain('조직');
    await waitFor(() => expect(card.style.outline).toBe(HIGHLIGHT_OUTLINE));
    await waitFor(() =>
      expect(screen.getByTestId('u7-guide-live').textContent).toContain('강조됨: 조직 수 카드'),
    );
    await user.click(screen.getByTestId('u7-guide-close'));
    await waitFor(() => expect(card.style.outline).toBe(''));
  });
});
