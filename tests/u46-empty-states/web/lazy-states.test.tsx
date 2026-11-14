// U46 lazy states of the new places (US12.1 AC12.1.3, AC12.1.4; NFR1.461, NFR6.461; S4): a
// held chunk shows today's sentence (the fallback line) first and the kit once it arrives; a
// failed chunk keeps that line in that place only, the other places and the screen stay, and
// the console gets the U28 name, the place id and the error name only; an unknown wording keeps
// the line; and the intent list's "page past the last one" stays the old box (not a place).
import { act, screen, waitFor, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import EmptyStates from '../../../src/web/app-shell/empty-states/EmptyStates.tsx';
import {
  LazyEmptyState,
  lazyEmptyState,
  type EmptyStatesProps,
} from '../../../src/web/app-shell/empty-states/LazyEmptyState.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';
import { fakeHandlers, makeFake } from '../../u3-hierarchy-people/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

type Module = { default: ComponentType<EmptyStatesProps> };

/** A loader whose promise the test settles by hand (the U28 test's way). */
function controlledLoader() {
  const pending: Array<{ resolve(m: Module): void; reject(e: Error): void }> = [];
  const load = vi.fn(
    () =>
      new Promise<Module>((resolve, reject) => {
        pending.push({ resolve, reject });
      }),
  );
  return { load, pending };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const handlers = fakeHandlers(makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

describe('U46 lazy states (AC12.1.3, NFR1.461, NFR6.461)', () => {
  it("shows today's sentence first and the kit once the held chunk arrives", async () => {
    const { load, pending } = controlledLoader();
    const Place = lazyEmptyState(load);
    renderInShell(
      <Place
        place="reports.quality"
        fallback="이 기간에 리뷰 기록이 없습니다"
        testId="u8-quality-empty"
      />,
    );
    const wrapper = screen.getByTestId('u8-quality-empty');
    expect(within(wrapper).getByTestId('empty-state-fallback').textContent).toBe(
      '이 기간에 리뷰 기록이 없습니다',
    );
    expect(within(wrapper).queryByTestId('empty-state')).toBeNull();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await act(async () => pending[0]!.resolve({ default: EmptyStates }));
    expect(within(wrapper).getByTestId('empty-state-title').textContent).toBe(
      '이 기간에 리뷰 기록이 없습니다',
    );
    expect(within(wrapper).getByTestId('empty-state-description').textContent).toBe(
      '리뷰가 기록되면 판정과 지적 수가 보입니다',
    );
    expect(within(wrapper).queryByTestId('empty-state-fallback')).toBeNull();
  });

  it('keeps the line in the failed place only, with the place id and error name on the console', async () => {
    const Failing = lazyEmptyState(() => Promise.reject(new TypeError('chunk failed')));
    renderInShell(
      <div>
        <p data-testid="sibling">bottleneck header</p>
        <Failing
          place="reports.bottleneck"
          fallback="이 기간에 승인 대기 기록이 없습니다"
          testId="u8-bottleneck-stage-empty"
        />
        <LazyEmptyState
          place="governance.versions"
          fallback="버전 정보를 가진 프로젝트가 없습니다"
          testId="u6-versions-empty"
        />
      </div>,
    );
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        'u28-empty-state-failed',
        'reports.bottleneck',
        'TypeError',
      ),
    );
    const failed = screen.getByTestId('u8-bottleneck-stage-empty');
    expect(within(failed).getByTestId('empty-state-fallback').textContent).toBe(
      '이 기간에 승인 대기 기록이 없습니다',
    );
    expect(within(failed).queryByTestId('empty-state')).toBeNull();
    expect(
      await within(screen.getByTestId('u6-versions-empty')).findByTestId(
        'empty-state',
        {},
        { timeout: 4000 },
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('sibling').textContent).toBe('bottleneck header');
    // Only the three arguments: no record text, no sentence.
    for (const call of warn.mock.calls) expect(call).toHaveLength(3);
  });

  it('keeps the line for a place whose wording is missing (an unknown id)', async () => {
    renderInShell(<EmptyStates place="reports.nowhere" fallback="old line" />);
    expect(screen.getByTestId('empty-state-fallback').textContent).toBe('old line');
    expect(screen.queryByTestId('empty-state')).toBeNull();
  });
});

describe('U46 untouched place (AC12.1.4, BR461.2)', () => {
  it('keeps the intent list "page past the last one" box as it was, not a kit', async () => {
    renderApp('/intents?status=complete&page=9');
    const beyond = await screen.findByTestId('u3-intent-beyond');
    expect(within(beyond).getByTestId('u3-intent-first-page')).toBeTruthy();
    expect(within(beyond).queryByTestId('empty-state')).toBeNull();
    expect(within(beyond).queryByTestId('empty-state-fallback')).toBeNull();
  });
});
