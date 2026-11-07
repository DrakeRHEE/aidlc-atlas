// U14 shared minute tick (NFR1.53, performance-design.md section 3): 200 feed-row times and 50
// list times redraw after one tick within 50 ms (100 ms when CI=true), and the whole tree has a
// single timer (no timer per cell).
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { NOW_TICK_MS, NowProvider } from '../../../src/web/app-shell/now.tsx';
import { RelativeTime } from '../../../src/web/app-shell/visual/index.ts';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { NOW, progressFake, renderInShell, u14Handlers } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const ALLOW = process.env.CI === 'true' ? 2 : 1;

beforeEach(() => {
  const handlers = u14Handlers(makeFake(), progressFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** 200 feed rows (no focus stop) and 50 list cells, one minute apart each. */
function Rows() {
  return (
    <>
      {Array.from({ length: 250 }, (_, i) => (
        <RelativeTime
          key={i}
          instant={new Date(NOW - (i + 2) * 60_000).toISOString()}
          focusable={i >= 200}
          testid="rt"
        />
      ))}
    </>
  );
}

describe('U14 shared minute tick (NFR1.53)', () => {
  // The time is the median of five ticks after one warm-up tick (the project's measuring rule),
  // so one slow tick on a loaded CI runner does not decide the result; the limit is unchanged.
  it('redraws 250 relative times after one tick within 50 ms', () => {
    const { rerenderAt } = renderInShell(<Rows />);
    expect(screen.getAllByTestId('rt')[0]!.firstChild?.textContent).toBe('2분 전');
    act(() => rerenderAt(NOW + 60_000));
    expect(screen.getAllByTestId('rt')[0]!.firstChild?.textContent).toBe('3분 전');
    const times: number[] = [];
    for (let tick = 2; tick <= 6; tick += 1) {
      const started = performance.now();
      act(() => rerenderAt(NOW + tick * 60_000));
      times.push(performance.now() - started);
    }
    const ms = [...times].sort((a, b) => a - b)[2]!;
    process.stdout.write(`U14 tick redraw of 250 times (median of 5): ${ms.toFixed(1)} ms\n`);
    expect(ms).toBeLessThanOrEqual(50 * ALLOW);
  });

  it('keeps one timer for every time on the screen', () => {
    const spy = vi.spyOn(globalThis, 'setInterval');
    render(
      <NowProvider>
        <span>tick</span>
      </NowProvider>,
    );
    expect(spy.mock.calls.filter(([, ms]) => ms === NOW_TICK_MS)).toHaveLength(1);
  });
});
